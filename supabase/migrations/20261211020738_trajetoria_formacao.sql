-- Trajetória profissional (cargos, empresas, período, o que fez) e formação acadêmica.
-- Tudo autodeclarado; alimenta o currículo vivo e a análise de competências.
-- XP: 25 por experiência (até 5) e 25 por formação (até 3); medalhas "Minha história"
-- (experiência + formação) e "Aprendizado em movimento" (primeira formação concluída).

-- ---------- Experiências profissionais ----------
create table if not exists public.career_experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  company text not null check (char_length(company) between 2 and 120),
  role_title text not null check (char_length(role_title) between 2 and 120),
  employment_type text check (employment_type in ('clt', 'pj', 'estagio', 'temporario', 'freelancer', 'voluntario', 'outro')),
  location text check (char_length(location) <= 120),
  start_date date not null,
  end_date date,
  description text check (char_length(description) <= 2000),
  achievements text[] not null default '{}',
  skills text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  check (cardinality(achievements) <= 8),
  check (cardinality(skills) <= 15)
);
create index if not exists career_experiences_user_idx on public.career_experiences (user_id, start_date desc);
alter table public.career_experiences enable row level security;
drop policy if exists "experiências: dono lê" on public.career_experiences;
create policy "experiências: dono lê" on public.career_experiences for select to authenticated using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.career_experiences from anon, authenticated;

-- ---------- Formação acadêmica ----------
create table if not exists public.education_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  institution text not null check (char_length(institution) between 2 and 120),
  course text not null check (char_length(course) between 2 and 120),
  level text not null check (level in ('ensino_medio', 'tecnico', 'tecnologo', 'graduacao', 'pos_graduacao', 'mba', 'mestrado', 'doutorado', 'curso_livre', 'certificacao')),
  status text not null default 'concluido' check (status in ('concluido', 'cursando', 'trancado')),
  start_date date,
  end_date date,
  description text check (char_length(description) <= 1000),
  skills text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date),
  check (cardinality(skills) <= 15)
);
create index if not exists education_records_user_idx on public.education_records (user_id, coalesce(end_date, start_date) desc);
alter table public.education_records enable row level security;
drop policy if exists "formação: dono lê" on public.education_records;
create policy "formação: dono lê" on public.education_records for select to authenticated using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.education_records from anon, authenticated;

-- ---------- Contato do currículo (opcional, a pessoa escolhe o que mostrar) ----------
alter table public.profiles add column if not exists cv_contact jsonb not null default '{}'::jsonb
  check (jsonb_typeof(cv_contact) = 'object' and pg_column_size(cv_contact) <= 2000);
grant update (cv_contact) on public.profiles to authenticated;

-- ---------- Gamificação ----------
insert into public.xp_rules (code, description, xp) values
  ('trajetoria_experiencia', 'Registrar uma experiência profissional na trajetória', 25),
  ('formacao_academica', 'Registrar uma formação acadêmica', 25)
on conflict (code) do nothing;

insert into public.achievements (code, name, criterion, certificate_category, icon) values
  ('minha_historia', 'Minha história', 'Registrar a trajetória profissional e a formação acadêmica', 'Registro de trajetória', 'timeline-text')
on conflict (code) do nothing;

-- Evidências de competência também podem vir da trajetória e da formação.
alter table if exists public.competency_evidence drop constraint if exists competency_evidence_source_kind_check;
alter table if exists public.competency_evidence add constraint competency_evidence_source_kind_check
  check (source_kind in ('diario', 'portfolio', 'feedback', 'umum', 'leitura', 'swot', 'experiencia', 'formacao'));

-- ---------- RPCs ----------
create or replace function public._clean_list(p text[], p_max integer, p_len integer)
returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(left(btrim(x), p_len)) filter (where btrim(x) <> ''), '{}')
    from (select x from unnest(coalesce(p, '{}')) as x limit p_max) s;
$$;
revoke execute on function public._clean_list(text[], integer, integer) from public, anon, authenticated;

create or replace function public._history_medal(p_user uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ach uuid;
begin
  if exists (select 1 from public.career_experiences where user_id = p_user)
     and exists (select 1 from public.education_records where user_id = p_user) then
    v_ach := public.unlock_achievement(p_user, 'minha_historia');
    if v_ach is not null then return jsonb_build_array(public._unlocked_json(v_ach)); end if;
  end if;
  return '[]'::jsonb;
end;
$$;
revoke execute on function public._history_medal(uuid) from public, anon, authenticated;

-- Cria (p_id nulo) ou atualiza uma experiência.
create or replace function public.save_experience(
  p_id uuid, p_company text, p_role_title text, p_employment_type text, p_location text,
  p_start date, p_end date, p_description text, p_achievements text[], p_skills text[]
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid()); v_id uuid; v_xp integer := 0; v_n integer;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  perform public.ensure_profile();
  if p_id is null then
    insert into public.career_experiences (user_id, company, role_title, employment_type, location, start_date, end_date, description, achievements, skills)
    values (v_user, btrim(p_company), btrim(p_role_title), p_employment_type, nullif(btrim(coalesce(p_location, '')), ''), p_start, p_end,
            nullif(btrim(coalesce(p_description, '')), ''), public._clean_list(p_achievements, 8, 300), public._clean_list(p_skills, 15, 60))
    returning id into v_id;
    select count(*) into v_n from public.career_experiences where user_id = v_user;
    if v_n <= 5 then v_xp := public.award_xp(v_user, 'trajetoria_experiencia', 'experiencia-' || v_id::text); end if;
  else
    update public.career_experiences
       set company = btrim(p_company), role_title = btrim(p_role_title), employment_type = p_employment_type,
           location = nullif(btrim(coalesce(p_location, '')), ''), start_date = p_start, end_date = p_end,
           description = nullif(btrim(coalesce(p_description, '')), ''),
           achievements = public._clean_list(p_achievements, 8, 300), skills = public._clean_list(p_skills, 15, 60), updated_at = now()
     where id = p_id and user_id = v_user
    returning id into v_id;
    if v_id is null then raise exception 'experiência não encontrada'; end if;
    -- Editar muda o texto: a análise de competências lê de novo.
    delete from public.competency_scans where user_id = v_user and source_kind = 'experiencia' and source_id = v_id;
  end if;
  return jsonb_build_object('id', v_id, 'xp', v_xp, 'unlocked', public._history_medal(v_user));
end;
$$;

create or replace function public.delete_experience(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.career_experiences where id = p_id and user_id = (select auth.uid());
$$;

create or replace function public.save_education(
  p_id uuid, p_institution text, p_course text, p_level text, p_status text,
  p_start date, p_end date, p_description text, p_skills text[]
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid()); v_id uuid; v_xp integer := 0; v_n integer; v_unlocked jsonb; v_ach uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  perform public.ensure_profile();
  if p_id is null then
    insert into public.education_records (user_id, institution, course, level, status, start_date, end_date, description, skills)
    values (v_user, btrim(p_institution), btrim(p_course), p_level, coalesce(p_status, 'concluido'), p_start, p_end,
            nullif(btrim(coalesce(p_description, '')), ''), public._clean_list(p_skills, 15, 60))
    returning id into v_id;
    select count(*) into v_n from public.education_records where user_id = v_user;
    if v_n <= 3 then v_xp := public.award_xp(v_user, 'formacao_academica', 'formacao-' || v_id::text); end if;
  else
    update public.education_records
       set institution = btrim(p_institution), course = btrim(p_course), level = p_level, status = coalesce(p_status, 'concluido'),
           start_date = p_start, end_date = p_end, description = nullif(btrim(coalesce(p_description, '')), ''),
           skills = public._clean_list(p_skills, 15, 60), updated_at = now()
     where id = p_id and user_id = v_user
    returning id into v_id;
    if v_id is null then raise exception 'formação não encontrada'; end if;
    delete from public.competency_scans where user_id = v_user and source_kind = 'formacao' and source_id = v_id;
  end if;
  v_unlocked := public._history_medal(v_user);
  if coalesce(p_status, 'concluido') = 'concluido' then
    v_ach := public.unlock_achievement(v_user, 'aprendizado_movimento');
    if v_ach is not null then v_unlocked := v_unlocked || jsonb_build_array(public._unlocked_json(v_ach)); end if;
  end if;
  return jsonb_build_object('id', v_id, 'xp', v_xp, 'unlocked', v_unlocked);
end;
$$;

create or replace function public.delete_education(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.education_records where id = p_id and user_id = (select auth.uid());
$$;

revoke execute on function public.save_experience(uuid, text, text, text, text, date, date, text, text[], text[]) from public, anon;
revoke execute on function public.delete_experience(uuid) from public, anon;
revoke execute on function public.save_education(uuid, text, text, text, text, date, date, text, text[]) from public, anon;
revoke execute on function public.delete_education(uuid) from public, anon;
grant execute on function public.save_experience(uuid, text, text, text, text, date, date, text, text[], text[]) to authenticated;
grant execute on function public.delete_experience(uuid) to authenticated;
grant execute on function public.save_education(uuid, text, text, text, text, date, date, text, text[]) to authenticated;
grant execute on function public.delete_education(uuid) to authenticated;

-- Leitura pelo dono (RLS acima); escrita só pelas RPCs.
grant select on public.career_experiences, public.education_records to authenticated;
grant select on public.role_competency_profiles, public.competency_evidence to authenticated;

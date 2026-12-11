-- Carreira completa: portfólio, feedbacks, 1:1, currículo vivo, Árvore da Vida e certificado oficial.

-- ============================== PORTFÓLIO (F06) ==============================
create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('experiencia', 'projeto', 'resultado', 'formacao', 'reconhecimento')),
  title text not null check (char_length(title) between 3 and 120),
  organization text check (char_length(organization) <= 120),
  start_date date,
  end_date date,
  description text check (char_length(description) <= 2000),
  result text check (char_length(result) <= 500),
  skills text[] not null default '{}',
  evidence_url text check (evidence_url ~ '^https?://' and char_length(evidence_url) <= 500),
  evidence_status text not null default 'autodeclarado',
  created_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date),
  check (cardinality(skills) <= 12)
);
create index if not exists portfolio_items_user_idx on public.portfolio_items (user_id, start_date desc nulls last);
alter table public.portfolio_items enable row level security;
drop policy if exists "portfolio: dono lê" on public.portfolio_items;
create policy "portfolio: dono lê" on public.portfolio_items for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.portfolio_items from anon, authenticated;
grant select on public.portfolio_items to authenticated;

create or replace function public.add_portfolio_item(
  p_kind text, p_title text, p_organization text default null, p_start date default null, p_end date default null,
  p_description text default null, p_result text default null, p_skills text[] default '{}', p_evidence_url text default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_id uuid; v_xp integer; v_unlocked jsonb := '[]'::jsonb; v_ach uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  perform public.ensure_profile();
  insert into public.portfolio_items (user_id, kind, title, organization, start_date, end_date, description, result, skills, evidence_url)
  values (v_user, p_kind, btrim(p_title), nullif(btrim(coalesce(p_organization, '')), ''), p_start, p_end,
          nullif(btrim(coalesce(p_description, '')), ''), nullif(btrim(coalesce(p_result, '')), ''),
          coalesce(p_skills, '{}'), nullif(btrim(coalesce(p_evidence_url, '')), ''))
  returning id into v_id;
  -- Mesma regra e limite diário do diário (registro relevante de diário/portfólio).
  v_xp := public._award_capped(v_user, 'registro_diario_portfolio', 'portfolio-' || v_id::text, 3);
  if p_kind = 'resultado' then
    v_ach := public.unlock_achievement(v_user, 'resultado_que_importa');
    if v_ach is not null then v_unlocked := v_unlocked || jsonb_build_array(public._unlocked_json(v_ach)); end if;
  end if;
  return jsonb_build_object('id', v_id, 'xp', v_xp, 'unlocked', v_unlocked);
end;
$$;

create or replace function public.delete_portfolio_item(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.portfolio_items where id = p_id and user_id = auth.uid();
$$;

-- ============================== FEEDBACKS (F07) ==============================
create table if not exists public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('reconhecimento', 'desenvolvimento')),
  from_name text check (char_length(from_name) <= 80),
  relation text check (relation in ('gestor', 'colega', 'cliente', 'mentor', 'liderado', 'outro')),
  content text not null check (char_length(content) between 5 and 2000),
  action text check (char_length(action) <= 500),
  received_on date not null default current_date,
  origin text not null default 'relato_proprio',
  created_at timestamptz not null default now()
);
create index if not exists feedbacks_user_idx on public.feedbacks (user_id, received_on desc);
alter table public.feedbacks enable row level security;
drop policy if exists "feedbacks: dono lê" on public.feedbacks;
create policy "feedbacks: dono lê" on public.feedbacks for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.feedbacks from anon, authenticated;
grant select on public.feedbacks to authenticated;

create or replace function public.add_feedback(
  p_kind text, p_content text, p_from text default null, p_relation text default null, p_action text default null, p_date date default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_id uuid; v_xp integer; v_unlocked jsonb := '[]'::jsonb; v_ach uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  perform public.ensure_profile();
  insert into public.feedbacks (user_id, kind, content, from_name, relation, action, received_on)
  values (v_user, p_kind, btrim(p_content), nullif(btrim(coalesce(p_from, '')), ''), p_relation,
          nullif(btrim(coalesce(p_action, '')), ''), coalesce(p_date, current_date))
  returning id into v_id;
  v_xp := public._award_capped(v_user, 'registro_diario_portfolio', 'feedback-' || v_id::text, 3);
  -- Registro confirmado pela própria pessoa (relato); o feedback continua marcado como relato próprio.
  v_ach := public.unlock_achievement(v_user, 'feedback_que_transforma');
  if v_ach is not null then v_unlocked := jsonb_build_array(public._unlocked_json(v_ach)); end if;
  return jsonb_build_object('id', v_id, 'xp', v_xp, 'unlocked', v_unlocked);
end;
$$;

create or replace function public.delete_feedback(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.feedbacks where id = p_id and user_id = auth.uid();
$$;

-- ============================== 1:1 (F07) ==============================
-- agreements: [{ "text": "...", "done": false }]
create table if not exists public.one_on_ones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  with_name text check (char_length(with_name) <= 80),
  meeting_date date not null default current_date,
  agenda text check (char_length(agenda) <= 3000),
  summary text check (char_length(summary) <= 3000),
  agreements jsonb not null default '[]',
  status text not null default 'planejada' check (status in ('planejada', 'realizada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists one_on_ones_user_idx on public.one_on_ones (user_id, meeting_date desc);
alter table public.one_on_ones enable row level security;
drop policy if exists "1:1: dono lê" on public.one_on_ones;
create policy "1:1: dono lê" on public.one_on_ones for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.one_on_ones from anon, authenticated;
grant select on public.one_on_ones to authenticated;

create or replace function public._clean_agreements(p jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('text', left(btrim(e->>'text'), 200), 'done', coalesce((e->>'done')::boolean, false))), '[]'::jsonb)
    from jsonb_array_elements(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) e
   where btrim(coalesce(e->>'text', '')) <> '';
$$;
revoke execute on function public._clean_agreements(jsonb) from public, anon, authenticated;

-- Cria (p_id nulo) ou atualiza uma 1:1. Marcar como realizada com combinados desbloqueia "Conversa de evolução".
create or replace function public.save_one_on_one(
  p_id uuid, p_with text, p_date date, p_agenda text, p_summary text, p_agreements jsonb, p_status text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_id uuid := p_id; v_ag jsonb := public._clean_agreements(p_agreements);
        v_xp integer := 0; v_unlocked jsonb := '[]'::jsonb; v_ach uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  if p_status not in ('planejada', 'realizada') then raise exception 'status inválido'; end if;
  perform public.ensure_profile();
  if v_id is null then
    insert into public.one_on_ones (user_id, with_name, meeting_date, agenda, summary, agreements, status)
    values (v_user, nullif(btrim(coalesce(p_with, '')), ''), coalesce(p_date, current_date), nullif(btrim(coalesce(p_agenda, '')), ''),
            nullif(btrim(coalesce(p_summary, '')), ''), v_ag, p_status)
    returning id into v_id;
  else
    update public.one_on_ones set with_name = nullif(btrim(coalesce(p_with, '')), ''), meeting_date = coalesce(p_date, meeting_date),
      agenda = nullif(btrim(coalesce(p_agenda, '')), ''), summary = nullif(btrim(coalesce(p_summary, '')), ''),
      agreements = v_ag, status = p_status, updated_at = now()
    where id = v_id and user_id = v_user;
    if not found then raise exception '1:1 não encontrada'; end if;
  end if;
  if p_status = 'realizada' and jsonb_array_length(v_ag) > 0 then
    v_xp := public._award_capped(v_user, 'registro_diario_portfolio', 'umum-' || v_id::text, 3);
    v_ach := public.unlock_achievement(v_user, 'conversa_evolucao');
    if v_ach is not null then v_unlocked := jsonb_build_array(public._unlocked_json(v_ach)); end if;
  end if;
  return jsonb_build_object('id', v_id, 'xp', v_xp, 'unlocked', v_unlocked);
end;
$$;

create or replace function public.delete_one_on_one(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.one_on_ones where id = p_id and user_id = auth.uid();
$$;

-- ============================== CURRÍCULO VIVO (F14) ==============================
alter table public.profiles add column if not exists cv_summary text check (char_length(cv_summary) <= 1200);
grant update (cv_summary) on public.profiles to authenticated;

-- ============================== ÁRVORE DA VIDA (F04) ==============================
-- Dados de bem-estar: só a própria pessoa lê, grava e apaga. Nunca entram em matching, XP ou certificados.
create table if not exists public.life_tree_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  scores jsonb not null,
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);
create table if not exists public.wellbeing_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  mood smallint not null check (mood between 1 and 5),
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);
alter table public.life_tree_versions enable row level security;
alter table public.wellbeing_checkins enable row level security;
revoke all on public.life_tree_versions, public.wellbeing_checkins from anon, authenticated;
grant select, insert, delete on public.life_tree_versions, public.wellbeing_checkins to authenticated;
drop policy if exists "arvore: dono" on public.life_tree_versions;
create policy "arvore: dono" on public.life_tree_versions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "bem-estar: dono" on public.wellbeing_checkins;
create policy "bem-estar: dono" on public.wellbeing_checkins for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ============================== CERTIFICADO OFICIAL ==============================
-- Emitido pelo servidor com os números calculados no banco e um código de verificação.
-- Não inclui SWOT, bem-estar nem conteúdo privado: só contagens e medalhas.
create table if not exists public.platform_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  verification_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  snapshot jsonb not null,
  issued_at timestamptz not null default now()
);
alter table public.platform_certificates enable row level security;
drop policy if exists "certificados: dono lê" on public.platform_certificates;
create policy "certificados: dono lê" on public.platform_certificates for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.platform_certificates from anon, authenticated;
grant select on public.platform_certificates to authenticated;

create or replace function public.issue_platform_certificate()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_snap jsonb; v_row public.platform_certificates;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  perform public.ensure_profile();
  select jsonb_build_object(
    'name', p.display_name,
    'xp', p.xp_total,
    'area', p.area,
    'job_title', p.job_title,
    'member_since', p.created_at,
    'desafios', (select count(*) from public.journal_entries j where j.user_id = v_user and j.kind = 'desafio'),
    'aprendizados', (select count(*) from public.journal_entries j where j.user_id = v_user and j.kind = 'aprendizado')
                    + (select count(*) from public.portfolio_items i where i.user_id = v_user and i.kind = 'formacao'),
    'eventos', (select count(*) from public.journal_entries j where j.user_id = v_user and j.kind = 'evento'),
    'feedbacks', (select count(*) from public.journal_entries j where j.user_id = v_user and j.kind = 'feedback')
                 + (select count(*) from public.feedbacks f where f.user_id = v_user),
    'conquistas', (select count(*) from public.journal_entries j where j.user_id = v_user and j.kind = 'conquista')
                  + (select count(*) from public.portfolio_items i where i.user_id = v_user and i.kind in ('resultado', 'reconhecimento')),
    'metas', (select count(*) from public.career_milestones m where m.user_id = v_user and m.status = 'concluida'),
    'leituras', (select count(*) from public.radar_interactions r where r.user_id = v_user and r.read_confirmed_at is not null),
    'medalhas', coalesce((select jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name, 'category', a.certificate_category, 'icon', a.icon, 'unlocked_at', ua.unlocked_at) order by ua.unlocked_at)
                   from public.user_achievements ua join public.achievements a on a.code = ua.achievement_code where ua.user_id = v_user), '[]'::jsonb)
  ) into v_snap
  from public.profiles p where p.id = v_user;

  insert into public.platform_certificates (user_id, snapshot) values (v_user, v_snap) returning * into v_row;
  return v_snap || jsonb_build_object('verification_code', v_row.verification_code, 'issued_at', v_row.issued_at);
end;
$$;

-- ============================== PERMISSÕES ==============================
revoke execute on function public.add_portfolio_item(text, text, text, date, date, text, text, text[], text) from public, anon;
revoke execute on function public.delete_portfolio_item(uuid) from public, anon;
revoke execute on function public.add_feedback(text, text, text, text, text, date) from public, anon;
revoke execute on function public.delete_feedback(uuid) from public, anon;
revoke execute on function public.save_one_on_one(uuid, text, date, text, text, jsonb, text) from public, anon;
revoke execute on function public.delete_one_on_one(uuid) from public, anon;
revoke execute on function public.issue_platform_certificate() from public, anon;
grant execute on function public.add_portfolio_item(text, text, text, date, date, text, text, text[], text) to authenticated;
grant execute on function public.delete_portfolio_item(uuid) to authenticated;
grant execute on function public.add_feedback(text, text, text, text, text, date) to authenticated;
grant execute on function public.delete_feedback(uuid) to authenticated;
grant execute on function public.save_one_on_one(uuid, text, date, text, text, jsonb, text) to authenticated;
grant execute on function public.delete_one_on_one(uuid) to authenticated;
grant execute on function public.issue_platform_certificate() to authenticated;

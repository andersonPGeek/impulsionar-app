-- =====================================================================
-- ImpulsionAR Carreira — Home: onboarding (F01), objetivo, diário (F05),
-- Radar (F13), sequência flexível e celebrações (F17 / spec 5.5)
-- Toda concessão de XP/conquista acontece aqui dentro, nunca no app.
-- =====================================================================

-- ---------- Perfil: dados do onboarding ----------
alter table public.profiles
  add column area text,
  add column job_title text,
  add column career_situation text
    check (career_situation in ('empregado', 'transicao', 'buscando', 'estudante', 'autonomo')),
  add column communication_prefs jsonb not null default '{"resumo_semanal": true, "radar": true}'::jsonb,
  add column onboarding_completed_at timestamptz;

grant update (area, job_title, communication_prefs) on public.profiles to authenticated;

-- ---------- Objetivos de carreira ----------
create table public.career_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  target_role text,
  horizon text check (horizon in ('6_meses', '1_ano', '2_anos', '5_anos')),
  motivation text,
  status text not null default 'ativo' check (status in ('ativo', 'concluido', 'arquivado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index career_goals_one_active on public.career_goals (user_id) where status = 'ativo';
alter table public.career_goals enable row level security;
create policy "objetivo: dono lê" on public.career_goals for select to authenticated using ((select auth.uid()) = user_id);
create policy "objetivo: dono atualiza" on public.career_goals for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke update on public.career_goals from authenticated, anon;
grant update (title, target_role, horizon, motivation, updated_at) on public.career_goals to authenticated;

-- ---------- Diário de carreira ----------
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('conquista', 'desafio', 'feedback', 'reflexao', 'evento', 'aprendizado')),
  body text not null check (char_length(body) between 10 and 5000),
  context text,
  action text,
  result text,
  learning text,
  skills text[] not null default '{}',
  entry_date date not null default current_date,
  origin text not null default 'texto' check (origin in ('texto', 'voz')),
  evidence_status text not null default 'autodeclarado',
  created_at timestamptz not null default now()
);
create index journal_entries_user_idx on public.journal_entries (user_id, entry_date desc);
alter table public.journal_entries enable row level security;
create policy "diário: dono lê" on public.journal_entries for select to authenticated using ((select auth.uid()) = user_id);
create policy "diário: dono apaga" on public.journal_entries for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- Radar ----------
-- Itens são publicados pelo pipeline de curadoria (service_role), nunca pelo app.
create table public.radar_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  why_it_matters text,
  source_name text not null,
  url text not null,
  published_at timestamptz not null,
  area text,
  topics text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index radar_items_published_idx on public.radar_items (published_at desc);
alter table public.radar_items enable row level security;
create policy "radar: leitura" on public.radar_items for select to authenticated using (true);

create table public.radar_interactions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id uuid not null references public.radar_items (id) on delete cascade,
  saved boolean not null default false,
  dismissed boolean not null default false,
  read_confirmed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
alter table public.radar_interactions enable row level security;
create policy "radar interações: dono lê" on public.radar_interactions for select to authenticated using ((select auth.uid()) = user_id);

-- ---------- Helpers internos (não expostos) ----------
create function public._unlocked_json(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', ua.id, 'code', a.code, 'name', a.name, 'criterion', a.criterion, 'icon', a.icon)
    from public.user_achievements ua join public.achievements a on a.code = ua.achievement_code
   where ua.id = p_id;
$$;

-- Concede XP com teto diário por regra (evita farm de registros repetidos).
create function public._award_capped(p_user uuid, p_rule text, p_source text, p_daily_cap integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_today integer;
begin
  select count(*) into v_today from public.xp_events
   where user_id = p_user and rule_code = p_rule and created_at >= date_trunc('day', now());
  if v_today >= p_daily_cap then return 0; end if;
  return public.award_xp(p_user, p_rule, p_source);
end;
$$;

revoke execute on function public._unlocked_json(uuid) from public, anon, authenticated;
revoke execute on function public._award_capped(uuid, text, text, integer) from public, anon, authenticated;

-- ---------- RPCs chamadas pelo app ----------
-- Todas usam auth.uid(): ninguém age em nome de outra pessoa.

create function public.complete_onboarding(
  p_display_name text, p_area text, p_job_title text, p_situation text, p_prefs jsonb default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_xp integer;
  v_ach uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  if coalesce(trim(p_display_name), '') = '' or coalesce(trim(p_area), '') = '' then
    raise exception 'nome e área são obrigatórios';
  end if;

  update public.profiles set
    display_name = trim(p_display_name),
    area = trim(p_area),
    job_title = nullif(trim(p_job_title), ''),
    career_situation = p_situation,
    communication_prefs = coalesce(p_prefs, communication_prefs),
    onboarding_completed_at = coalesce(onboarding_completed_at, now()),
    updated_at = now()
  where id = v_user;

  v_xp := public.award_xp(v_user, 'onboarding_essencial', 'onboarding');
  v_ach := public.unlock_achievement(v_user, 'primeiro_passo');
  return jsonb_build_object('xp', v_xp,
    'unlocked', case when v_ach is null then '[]'::jsonb else jsonb_build_array(public._unlocked_json(v_ach)) end);
end;
$$;

create function public.set_career_goal(p_title text, p_target_role text, p_horizon text, p_motivation text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_xp integer;
  v_ach uuid;
  v_id uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  update public.career_goals set status = 'arquivado', updated_at = now() where user_id = v_user and status = 'ativo';
  insert into public.career_goals (user_id, title, target_role, horizon, motivation)
  values (v_user, trim(p_title), nullif(trim(p_target_role), ''), p_horizon, nullif(trim(p_motivation), ''))
  returning id into v_id;

  -- XP só pelo primeiro objetivo definido; trocar de objetivo não gera pontos.
  v_xp := public.award_xp(v_user, 'objetivo_definido', 'primeiro_objetivo');
  v_ach := public.unlock_achievement(v_user, 'norte_definido');
  return jsonb_build_object('id', v_id, 'xp', v_xp,
    'unlocked', case when v_ach is null then '[]'::jsonb else jsonb_build_array(public._unlocked_json(v_ach)) end);
end;
$$;

create function public.add_journal_entry(
  p_kind text, p_body text, p_context text default null, p_action text default null,
  p_result text default null, p_learning text default null, p_skills text[] default '{}', p_origin text default 'texto'
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
  v_xp integer;
  v_unlocked jsonb := '[]'::jsonb;
  v_ach uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  insert into public.journal_entries (user_id, kind, body, context, action, result, learning, skills, origin)
  values (v_user, p_kind, trim(p_body), nullif(trim(p_context), ''), nullif(trim(p_action), ''),
          nullif(trim(p_result), ''), nullif(trim(p_learning), ''), coalesce(p_skills, '{}'), p_origin)
  returning id into v_id;

  v_xp := public._award_capped(v_user, 'registro_diario_portfolio', v_id::text, 3);

  v_ach := public.unlock_achievement(v_user, 'primeiro_capitulo');
  if v_ach is not null then v_unlocked := v_unlocked || jsonb_build_array(public._unlocked_json(v_ach)); end if;
  if p_kind = 'conquista' then
    v_ach := public.unlock_achievement(v_user, 'resultado_que_importa');
    if v_ach is not null then v_unlocked := v_unlocked || jsonb_build_array(public._unlocked_json(v_ach)); end if;
  end if;
  if (select count(*) from public.journal_entries where user_id = v_user and kind = 'conquista') >= 10 then
    v_ach := public.unlock_achievement(v_user, 'construindo_legado');
    if v_ach is not null then v_unlocked := v_unlocked || jsonb_build_array(public._unlocked_json(v_ach)); end if;
  end if;
  return jsonb_build_object('id', v_id, 'xp', v_xp, 'unlocked', v_unlocked);
end;
$$;

create function public.radar_action(p_item uuid, p_action text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_xp integer := 0;
  v_reads integer;
  v_unlocked jsonb := '[]'::jsonb;
  v_ach uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  if p_action not in ('ler', 'salvar', 'remover_salvo', 'descartar') then raise exception 'ação inválida'; end if;
  if not exists (select 1 from public.radar_items where id = p_item) then raise exception 'item não encontrado'; end if;

  insert into public.radar_interactions (user_id, item_id) values (v_user, p_item) on conflict do nothing;
  update public.radar_interactions set
    saved = case p_action when 'salvar' then true when 'remover_salvo' then false else saved end,
    dismissed = case when p_action = 'descartar' then true else dismissed end,
    read_confirmed_at = case when p_action = 'ler' then coalesce(read_confirmed_at, now()) else read_confirmed_at end,
    updated_at = now()
  where user_id = v_user and item_id = p_item;

  if p_action = 'ler' then
    v_xp := public._award_capped(v_user, 'leitura_relevante', p_item::text, 5);
    select count(*) into v_reads from public.radar_interactions where user_id = v_user and read_confirmed_at is not null;
    if v_reads >= 5 then
      v_ach := public.unlock_achievement(v_user, 'mente_curiosa');
      if v_ach is not null then v_unlocked := v_unlocked || jsonb_build_array(public._unlocked_json(v_ach)); end if;
    end if;
    if v_reads >= 25 then
      v_ach := public.unlock_achievement(v_user, 'sempre_atualizado');
      if v_ach is not null then v_unlocked := v_unlocked || jsonb_build_array(public._unlocked_json(v_ach)); end if;
    end if;
  end if;
  return jsonb_build_object('xp', v_xp, 'unlocked', v_unlocked);
end;
$$;

-- Sequência flexível: até 1 dia de descanso não quebra a sequência.
create function public.touch_activity()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_last date;
  v_streak integer;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  select last_active_on, streak_days into v_last, v_streak from public.profiles where id = v_user;
  if v_last = current_date then return v_streak; end if;
  if v_last is not null and current_date - v_last <= 2 then v_streak := v_streak + 1; else v_streak := 1; end if;
  update public.profiles set last_active_on = current_date, streak_days = v_streak where id = v_user;
  return v_streak;
end;
$$;

revoke execute on function public.complete_onboarding(text, text, text, text, jsonb) from public, anon;
revoke execute on function public.set_career_goal(text, text, text, text) from public, anon;
revoke execute on function public.add_journal_entry(text, text, text, text, text, text, text[], text) from public, anon;
revoke execute on function public.radar_action(uuid, text) from public, anon;
revoke execute on function public.touch_activity() from public, anon;
grant execute on function public.complete_onboarding(text, text, text, text, jsonb) to authenticated;
grant execute on function public.set_career_goal(text, text, text, text) to authenticated;
grant execute on function public.add_journal_entry(text, text, text, text, text, text, text[], text) to authenticated;
grant execute on function public.radar_action(uuid, text) to authenticated;
grant execute on function public.touch_activity() to authenticated;

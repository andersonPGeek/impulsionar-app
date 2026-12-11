-- Competências do cargo-meta (habilidades e comportamentos) e evidências do usuário.
-- O perfil do cargo é gerado por IA no servidor (Edge Function "competencias", com a chave
-- só nos secrets) e reaproveitado por todo mundo que tem o mesmo cargo-meta.
-- As evidências sugeridas pela IA só contam depois que a própria pessoa confirma
-- (evidência sugerida ≠ proficiência comprovada). Dados de bem-estar nunca entram aqui.

-- ---------- Perfil de competências por cargo (catálogo compartilhado) ----------
create table if not exists public.role_competency_profiles (
  id uuid primary key default gen_random_uuid(),
  role_key text not null unique check (char_length(role_key) between 2 and 160),
  role_label text not null check (char_length(role_label) between 2 and 160),
  summary text check (char_length(summary) <= 600),
  -- [{key, name, kind: 'habilidade'|'comportamento', description, indicators: text[], importance: 1..3}]
  competencies jsonb not null check (jsonb_typeof(competencies) = 'array'),
  source text not null default 'ia' check (source in ('ia', 'catalogo')),
  model text,
  created_at timestamptz not null default now()
);
alter table public.role_competency_profiles enable row level security;
drop policy if exists "competências do cargo: leitura" on public.role_competency_profiles;
create policy "competências do cargo: leitura" on public.role_competency_profiles for select to authenticated using (true);
revoke insert, update, delete on public.role_competency_profiles from anon, authenticated;
grant select on public.role_competency_profiles to authenticated;

alter table public.career_goals add column if not exists competency_profile_id uuid references public.role_competency_profiles (id) on delete set null;

-- ---------- Evidências ligadas a competências ----------
create table if not exists public.competency_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  profile_id uuid not null references public.role_competency_profiles (id) on delete cascade,
  competency_key text not null check (char_length(competency_key) between 2 and 60),
  source_kind text not null check (source_kind in ('diario', 'portfolio', 'feedback', 'umum', 'leitura', 'swot')),
  source_id uuid not null,
  source_title text check (char_length(source_title) <= 200),
  rationale text check (char_length(rationale) <= 400),
  status text not null default 'sugerida' check (status in ('sugerida', 'confirmada', 'descartada')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (user_id, profile_id, competency_key, source_kind, source_id)
);
create index if not exists competency_evidence_user_idx on public.competency_evidence (user_id, profile_id, status);
alter table public.competency_evidence enable row level security;
drop policy if exists "evidências: dono lê" on public.competency_evidence;
create policy "evidências: dono lê" on public.competency_evidence for select to authenticated using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.competency_evidence from anon, authenticated;
grant select on public.competency_evidence to authenticated;

-- Itens já analisados pela IA (para não reenviar o mesmo texto).
create table if not exists public.competency_scans (
  user_id uuid not null references public.profiles (id) on delete cascade,
  profile_id uuid not null references public.role_competency_profiles (id) on delete cascade,
  source_kind text not null,
  source_id uuid not null,
  scanned_at timestamptz not null default now(),
  primary key (user_id, profile_id, source_kind, source_id)
);
alter table public.competency_scans enable row level security;
revoke all on public.competency_scans from anon, authenticated;

insert into public.xp_rules (code, description, xp) values
  ('competencia_evidenciada', 'Confirmar a primeira evidência de uma competência do cargo-meta', 15)
on conflict (code) do nothing;

-- ---------- RPCs ----------
-- Mapa de competências do cargo-meta atual com as evidências confirmadas da pessoa.
-- Situação por competência (não é nota de proficiência):
--   sem_evidencia: nenhuma confirmada; em_desenvolvimento: 1 ou mais;
--   evidenciada: 3 ou mais confirmadas, de pelo menos 2 tipos de fonte diferentes e com ao
--   menos uma evidência prática (leitura sozinha registra atualização, não prova competência).
create or replace function public.competency_map()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_goal public.career_goals;
  v_prof public.role_competency_profiles;
  v_items jsonb;
  v_pending integer;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  select * into v_goal from public.career_goals where user_id = v_user and status = 'ativo';
  if not found then return jsonb_build_object('goal', null, 'profile', null); end if;
  select * into v_prof from public.role_competency_profiles where id = v_goal.competency_profile_id;
  if not found then
    return jsonb_build_object('goal', jsonb_build_object('title', v_goal.title, 'target_role', v_goal.target_role), 'profile', null);
  end if;

  select coalesce(jsonb_agg(c.comp || jsonb_build_object(
           'confirmed', coalesce(e.n, 0),
           'source_kinds', coalesce(e.kinds, 0),
           'status', case when coalesce(e.n, 0) = 0 then 'sem_evidencia'
                          when e.n >= 3 and e.kinds >= 2 and e.practical > 0 then 'evidenciada'
                          else 'em_desenvolvimento' end,
           'evidence', coalesce(e.list, '[]'::jsonb)
         ) order by c.ord), '[]'::jsonb)
    into v_items
    from jsonb_array_elements(v_prof.competencies) with ordinality as c(comp, ord)
    left join lateral (
      select count(*)::int as n, count(distinct ce.source_kind)::int as kinds,
             count(*) filter (where ce.source_kind not in ('leitura', 'formacao'))::int as practical,
             jsonb_agg(jsonb_build_object('id', ce.id, 'source_kind', ce.source_kind, 'source_id', ce.source_id,
                                          'source_title', ce.source_title, 'rationale', ce.rationale, 'decided_at', ce.decided_at)
                       order by ce.decided_at desc) as list
        from public.competency_evidence ce
       where ce.user_id = v_user and ce.profile_id = v_prof.id
         and ce.competency_key = c.comp->>'key' and ce.status = 'confirmada'
    ) e on true;

  select count(*) into v_pending from public.competency_evidence
   where user_id = v_user and profile_id = v_prof.id and status = 'sugerida';

  return jsonb_build_object(
    'goal', jsonb_build_object('title', v_goal.title, 'target_role', v_goal.target_role),
    'profile', jsonb_build_object('id', v_prof.id, 'role_label', v_prof.role_label, 'summary', v_prof.summary,
                                  'source', v_prof.source, 'created_at', v_prof.created_at),
    'competencies', v_items,
    'pending', v_pending
  );
end;
$$;
revoke execute on function public.competency_map() from public, anon;
grant execute on function public.competency_map() to authenticated;

-- Sugestões pendentes (para a pessoa confirmar ou descartar).
create or replace function public.competency_suggestions()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', ce.id, 'competency_key', ce.competency_key, 'source_kind', ce.source_kind,
           'source_id', ce.source_id, 'source_title', ce.source_title, 'rationale', ce.rationale)
         order by ce.created_at), '[]'::jsonb)
    from public.competency_evidence ce
    join public.career_goals g on g.user_id = ce.user_id and g.status = 'ativo' and g.competency_profile_id = ce.profile_id
   where ce.user_id = (select auth.uid()) and ce.status = 'sugerida';
$$;
revoke execute on function public.competency_suggestions() from public, anon;
grant execute on function public.competency_suggestions() to authenticated;

-- Confirma ou descarta uma sugestão. XP só na primeira evidência confirmada de cada competência.
create or replace function public.decide_competency_evidence(p_id uuid, p_accept boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_ev public.competency_evidence;
  v_xp integer := 0;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  update public.competency_evidence
     set status = case when p_accept then 'confirmada' else 'descartada' end, decided_at = now()
   where id = p_id and user_id = v_user
  returning * into v_ev;
  if not found then raise exception 'evidência não encontrada'; end if;
  if p_accept then
    v_xp := public.award_xp(v_user, 'competencia_evidenciada', v_ev.profile_id::text || ':' || v_ev.competency_key);
  end if;
  return jsonb_build_object('xp', v_xp, 'unlocked', '[]'::jsonb);
end;
$$;
revoke execute on function public.decide_competency_evidence(uuid, boolean) from public, anon;
grant execute on function public.decide_competency_evidence(uuid, boolean) to authenticated;

-- Desfaz uma evidência confirmada (volta a não contar). O XP já ganho não é retirado.
create or replace function public.remove_competency_evidence(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.competency_evidence set status = 'descartada', decided_at = now()
   where id = p_id and user_id = (select auth.uid());
$$;
revoke execute on function public.remove_competency_evidence(uuid) from public, anon;
grant execute on function public.remove_competency_evidence(uuid) to authenticated;

-- Ao trocar o cargo-meta (ou o título, quando não há cargo), o perfil antigo deixa de valer:
-- o app pede um novo à Edge Function na próxima vez que abrir as competências.
create or replace function public._goal_reset_competencies()
returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(new.target_role, '') is distinct from coalesce(old.target_role, '')
     or (coalesce(new.target_role, '') = '' and new.title is distinct from old.title) then
    new.competency_profile_id := null;
  end if;
  return new;
end;
$$;
drop trigger if exists goal_reset_competencies on public.career_goals;
create trigger goal_reset_competencies before update of target_role, title on public.career_goals
  for each row execute function public._goal_reset_competencies();

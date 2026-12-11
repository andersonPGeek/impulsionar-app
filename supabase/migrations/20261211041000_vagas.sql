-- Vagas aderentes ao objetivo. Tudo é gravado pela Edge Function "vagas" (service_role):
-- ela busca nos agregadores (Jooble, Careerjet) com as chaves nos secrets, filtra pelo
-- cargo-meta (títulos equivalentes + nota da IA) e grava só as vagas aderentes.
-- Bem-estar nunca entra no matching.

-- Preferências de busca da pessoa (cidade e se aceita remoto).
alter table public.profiles add column if not exists job_prefs jsonb not null default '{}'::jsonb;
grant update (job_prefs) on public.profiles to authenticated;

-- Perfil de busca por cargo-meta (cache compartilhado, gerado pela IA uma vez por cargo).
create table if not exists public.job_search_profiles (
  id uuid primary key default gen_random_uuid(),
  role_key text not null unique,
  titles text[] not null,
  exclusions text[] not null default '{}',
  seniority text,
  model text,
  created_at timestamptz not null default now()
);
alter table public.job_search_profiles enable row level security;
revoke all on public.job_search_profiles from anon, authenticated;

-- Resultado bruto dos provedores por (provedor, termo, local), 12h, compartilhado.
create table if not exists public.job_search_cache (
  provider text not null,
  query text not null,
  location text not null,
  results jsonb not null default '[]'::jsonb,
  fetched_at timestamptz not null default now(),
  primary key (provider, query, location)
);
alter table public.job_search_cache enable row level security;
revoke all on public.job_search_cache from anon, authenticated;

-- Vagas aderentes de cada pessoa (só as que passaram no filtro).
create table if not exists public.job_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  job_key text not null,
  provider text not null,
  title text not null,
  company text,
  location text,
  snippet text,
  salary text,
  link text not null,
  posted_at timestamptz,
  score int not null check (score between 0 and 100),
  reason text,
  skills_have text[] not null default '{}',
  skills_missing text[] not null default '{}',
  saved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, job_key)
);
create index if not exists job_matches_user_idx on public.job_matches (user_id, score desc);
alter table public.job_matches enable row level security;
drop policy if exists "vagas: dono lê" on public.job_matches;
create policy "vagas: dono lê" on public.job_matches for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.job_matches from anon, authenticated;
grant select on public.job_matches to authenticated;

-- "Não tem a ver": some da lista e não volta; o título vira sinal de exclusão.
create table if not exists public.job_dismissals (
  user_id uuid not null references public.profiles (id) on delete cascade,
  job_key text not null,
  title text,
  created_at timestamptz not null default now(),
  primary key (user_id, job_key)
);
alter table public.job_dismissals enable row level security;
drop policy if exists "vagas descartadas: dono lê" on public.job_dismissals;
create policy "vagas descartadas: dono lê" on public.job_dismissals for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.job_dismissals from anon, authenticated;
grant select on public.job_dismissals to authenticated;

-- Última atualização por pessoa (para respeitar a cota dos provedores).
create table if not exists public.job_refreshes (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  goal_key text,
  prefs jsonb,
  refreshed_at timestamptz not null default now(),
  found int not null default 0,
  kept int not null default 0
);
alter table public.job_refreshes enable row level security;
drop policy if exists "vagas atualização: dono lê" on public.job_refreshes;
create policy "vagas atualização: dono lê" on public.job_refreshes for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.job_refreshes from anon, authenticated;
grant select on public.job_refreshes to authenticated;

create or replace function public.dismiss_job(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v public.job_matches;
begin
  delete from public.job_matches where id = p_id and user_id = (select auth.uid()) returning * into v;
  if v.id is not null then
    insert into public.job_dismissals (user_id, job_key, title) values (v.user_id, v.job_key, v.title)
    on conflict do nothing;
  end if;
end $$;

create or replace function public.save_job(p_id uuid, p_saved boolean)
returns void language sql security definer set search_path = '' as $$
  update public.job_matches set saved = p_saved where id = p_id and user_id = (select auth.uid());
$$;

-- Trocar o objetivo limpa as vagas antigas (as salvas ficam).
create or replace function public.goal_reset_jobs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Novo objetivo (set_career_goal arquiva o antigo e insere outro) ou objetivo editado.
  if tg_op = 'INSERT' or new.target_role is distinct from old.target_role or new.title is distinct from old.title then
    delete from public.job_matches where user_id = new.user_id and not saved;
    delete from public.job_refreshes where user_id = new.user_id;
  end if;
  return new;
end $$;
drop trigger if exists goal_reset_jobs on public.career_goals;
create trigger goal_reset_jobs after insert or update on public.career_goals for each row when (new.status = 'ativo') execute function public.goal_reset_jobs();
revoke execute on function public.goal_reset_jobs() from public, anon, authenticated;

revoke execute on function public.dismiss_job(uuid) from public, anon;
revoke execute on function public.save_job(uuid, boolean) from public, anon;
grant execute on function public.dismiss_job(uuid) to authenticated;
grant execute on function public.save_job(uuid, boolean) to authenticated;

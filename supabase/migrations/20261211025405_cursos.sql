-- Cursos recomendados por competência do gap. Tudo gravado pela Edge Function "cursos"
-- (service_role). O app só recebe as recomendações pela função; as tabelas não são lidas
-- direto pelo cliente.

create table if not exists public.course_catalog (
  provider text not null,
  external_id text not null,
  title text not null,
  summary text,
  topics text[] not null default '{}',
  -- Temas em texto, para a busca (array_to_string não pode entrar na coluna gerada).
  topics_text text,
  duration_min int,
  level text,
  free boolean not null default true,
  certificate boolean not null default false,
  url text not null,
  image_url text,
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    to_tsvector('portuguese', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(topics_text, ''))
  ) stored,
  primary key (provider, external_id)
);
create index if not exists course_catalog_search_idx on public.course_catalog using gin (search);
alter table public.course_catalog enable row level security;
revoke all on public.course_catalog from anon, authenticated;

-- Quando cada fonte foi sincronizada por completo (MS Learn) ou buscada por termo (EV.G, YouTube).
create table if not exists public.course_sources_sync (
  provider text not null,
  query text not null default '',
  synced_at timestamptz not null default now(),
  items int not null default 0,
  primary key (provider, query)
);
alter table public.course_sources_sync enable row level security;
revoke all on public.course_sources_sync from anon, authenticated;

-- Cache compartilhado: para cada competência de um perfil de cargo, os cursos com nota >= 70.
create table if not exists public.course_competency_runs (
  profile_id uuid not null references public.role_competency_profiles (id) on delete cascade,
  competency_key text not null,
  computed_at timestamptz not null default now(),
  candidates int not null default 0,
  primary key (profile_id, competency_key)
);
alter table public.course_competency_runs enable row level security;
revoke all on public.course_competency_runs from anon, authenticated;

create table if not exists public.course_competency_matches (
  profile_id uuid not null references public.role_competency_profiles (id) on delete cascade,
  competency_key text not null,
  provider text not null,
  external_id text not null,
  score int not null check (score between 0 and 100),
  reason text,
  primary key (profile_id, competency_key, provider, external_id),
  foreign key (provider, external_id) references public.course_catalog (provider, external_id) on delete cascade
);
alter table public.course_competency_matches enable row level security;
revoke all on public.course_competency_matches from anon, authenticated;

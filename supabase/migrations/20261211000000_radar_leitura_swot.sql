-- Radar: leitura com prova mínima (abrir a fonte + tempo + confirmação), feedback de relevância
-- e coleta automática de notícias por RSS. SWOT pessoal ("Eu me conheço") com versões.

-- ============================== RADAR ==============================

alter table public.radar_interactions
  add column if not exists opened_at timestamptz,
  add column if not exists relevance smallint check (relevance in (-1, 1));

-- Uma notícia por link: a coleta pode rodar várias vezes sem duplicar.
-- Antes, junta duplicatas existentes (mantém o item mais antigo e leva as interações para ele).
with dup as (
  select id, first_value(id) over (partition by url order by created_at, id) as keep_id from public.radar_items
)
insert into public.radar_interactions (user_id, item_id, saved, dismissed, read_confirmed_at, updated_at)
select ri.user_id, d.keep_id, ri.saved, ri.dismissed, ri.read_confirmed_at, ri.updated_at
  from public.radar_interactions ri join dup d on d.id = ri.item_id and d.id <> d.keep_id
on conflict (user_id, item_id) do nothing;
delete from public.radar_items r using (
  select id, first_value(id) over (partition by url order by created_at, id) as keep_id from public.radar_items
) d where r.id = d.id and d.id <> d.keep_id;
create unique index if not exists radar_items_url_key on public.radar_items (url);

-- Fontes de RSS (editáveis no painel do Supabase; só o servidor lê).
create table if not exists public.radar_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  feed_url text not null unique,
  default_topics text[] not null default '{}',
  active boolean not null default true,
  license_note text,
  last_fetched_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);
alter table public.radar_sources enable row level security;
-- Sem políticas: só service_role (Edge Function de coleta) acessa.

insert into public.radar_sources (name, feed_url, default_topics, license_note) values
  ('Agência Brasil', 'https://agenciabrasil.ebc.com.br/rss/economia/feed.xml', '{economia,trabalho}', 'Conteúdo CC BY 4.0 com atribuição'),
  ('InfoMoney', 'https://www.infomoney.com.br/carreira/feed/', '{carreira}', 'Só título, trecho curto e link para a fonte'),
  ('Exame', 'https://exame.com/carreira/feed/', '{carreira}', 'Só título, trecho curto e link para a fonte'),
  ('Canaltech', 'https://canaltech.com.br/rss/', '{tecnologia}', 'Só título, trecho curto e link para a fonte'),
  ('g1', 'https://g1.globo.com/rss/g1/economia/', '{economia}', 'Só título, trecho curto e link para a fonte')
on conflict (feed_url) do nothing;

-- Abrir a matéria só registra o momento (sem XP): "abrir link sozinho não prova leitura".
create or replace function public.radar_open(p_item uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  if not exists (select 1 from public.radar_items where id = p_item) then raise exception 'item não encontrado'; end if;
  insert into public.radar_interactions (user_id, item_id, opened_at) values (v_user, p_item, now())
  on conflict (user_id, item_id) do update set opened_at = coalesce(public.radar_interactions.opened_at, now()), updated_at = now();
end;
$$;

-- Nova regra de 'ler': precisa ter aberto a fonte há pelo menos 20 segundos.
-- Novas ações: 'relevante' / 'pouco_relevante' (feedback, sem XP).
create or replace function public.radar_action(p_item uuid, p_action text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_xp integer := 0;
  v_reads integer;
  v_unlocked jsonb := '[]'::jsonb;
  v_ach uuid;
  v_opened timestamptz;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  if p_action not in ('ler', 'salvar', 'remover_salvo', 'descartar', 'relevante', 'pouco_relevante') then raise exception 'ação inválida'; end if;
  if not exists (select 1 from public.radar_items where id = p_item) then raise exception 'item não encontrado'; end if;

  insert into public.radar_interactions (user_id, item_id) values (v_user, p_item) on conflict do nothing;

  if p_action = 'ler' then
    select opened_at into v_opened from public.radar_interactions where user_id = v_user and item_id = p_item;
    if v_opened is null or now() - v_opened < interval '20 seconds' then
      raise exception 'leitura não confirmada: abra a matéria completa e leia antes de confirmar';
    end if;
  end if;

  update public.radar_interactions set
    saved = case p_action when 'salvar' then true when 'remover_salvo' then false else saved end,
    dismissed = case when p_action = 'descartar' then true else dismissed end,
    read_confirmed_at = case when p_action = 'ler' then coalesce(read_confirmed_at, now()) else read_confirmed_at end,
    relevance = case p_action when 'relevante' then 1 when 'pouco_relevante' then -1 else relevance end,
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

revoke execute on function public.radar_open(uuid) from public, anon;
grant execute on function public.radar_open(uuid) to authenticated;
revoke execute on function public.radar_action(uuid, text) from public, anon;
grant execute on function public.radar_action(uuid, text) to authenticated;

-- ============================== SWOT ==============================
-- Cada salvamento vira uma nova versão (histórico para comparar evolução).
-- Itens: [{ "text": "...", "priority": 1..3, "link": "evidência / ação / meta" }].
-- Privado: só a própria pessoa lê; nada aqui entra em matching nem em certificados.

create table if not exists public.personal_swot (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  version integer not null,
  strengths jsonb not null default '[]',
  weaknesses jsonb not null default '[]',
  opportunities jsonb not null default '[]',
  threats jsonb not null default '[]',
  reflection text check (char_length(reflection) <= 1000),
  created_at timestamptz not null default now(),
  unique (user_id, version)
);
create index if not exists personal_swot_user_idx on public.personal_swot (user_id, version desc);
alter table public.personal_swot enable row level security;
drop policy if exists "swot: dono lê" on public.personal_swot;
create policy "swot: dono lê" on public.personal_swot for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public._swot_clean(p jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare v jsonb := '[]'::jsonb; e jsonb; t text;
begin
  if p is null or jsonb_typeof(p) <> 'array' then return v; end if;
  for e in select * from jsonb_array_elements(p) loop
    t := btrim(coalesce(e->>'text', ''));
    if t = '' then continue; end if;
    if char_length(t) > 200 then raise exception 'cada item da SWOT pode ter até 200 caracteres'; end if;
    v := v || jsonb_build_array(jsonb_build_object(
      'text', t,
      'priority', least(3, greatest(1, coalesce((e->>'priority')::int, 2))),
      'link', left(btrim(coalesce(e->>'link', '')), 200)
    ));
  end loop;
  if jsonb_array_length(v) > 8 then raise exception 'use no máximo 8 itens por quadrante'; end if;
  return v;
end;
$$;
revoke execute on function public._swot_clean(jsonb) from public, anon, authenticated;

create or replace function public.save_swot(
  p_strengths jsonb, p_weaknesses jsonb, p_opportunities jsonb, p_threats jsonb, p_reflection text default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  s jsonb; w jsonb; o jsonb; t jsonb;
  v_version integer;
  v_xp integer := 0;
  v_unlocked jsonb := '[]'::jsonb;
  v_ach uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  perform public.ensure_profile();
  s := public._swot_clean(p_strengths);
  w := public._swot_clean(p_weaknesses);
  o := public._swot_clean(p_opportunities);
  t := public._swot_clean(p_threats);
  if jsonb_array_length(s) = 0 or jsonb_array_length(w) = 0 or jsonb_array_length(o) = 0 or jsonb_array_length(t) = 0 then
    raise exception 'preencha ao menos um item em cada quadrante';
  end if;

  select coalesce(max(version), 0) + 1 into v_version from public.personal_swot where user_id = v_user;
  insert into public.personal_swot (user_id, version, strengths, weaknesses, opportunities, threats, reflection)
  values (v_user, v_version, s, w, o, t, nullif(btrim(coalesce(p_reflection, '')), ''));

  -- XP só no diagnóstico inicial (idempotente por fonte).
  v_xp := coalesce(public.award_xp(v_user, 'swot_concluido', 'swot-inicial'), 0);
  v_ach := public.unlock_achievement(v_user, 'eu_me_conheco');
  if v_ach is not null then v_unlocked := jsonb_build_array(public._unlocked_json(v_ach)); end if;

  return jsonb_build_object('xp', v_xp, 'unlocked', v_unlocked, 'version', v_version);
end;
$$;
revoke execute on function public.save_swot(jsonb, jsonb, jsonb, jsonb, text) from public, anon;
grant execute on function public.save_swot(jsonb, jsonb, jsonb, jsonb, text) to authenticated;

-- Permissões explícitas: SWOT só leitura pelo dono (escrita via save_swot); fontes só no servidor.
revoke all on public.personal_swot from anon, authenticated;
grant select on public.personal_swot to authenticated;
revoke all on public.radar_sources from anon, authenticated;

-- Plano de evolução (metas com critério de sucesso) e interesses do Radar.

-- ============================== METAS ==============================
create table if not exists public.career_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  goal_id uuid references public.career_goals (id) on delete set null,
  title text not null check (char_length(title) between 3 and 120),
  success_criterion text not null check (char_length(success_criterion) between 5 and 300),
  skill text check (char_length(skill) <= 60),
  due_date date,
  status text not null default 'ativa' check (status in ('ativa', 'pausada', 'concluida')),
  evidence text check (char_length(evidence) <= 500),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists career_milestones_user_idx on public.career_milestones (user_id, status, created_at desc);
alter table public.career_milestones enable row level security;
drop policy if exists "metas: dono lê" on public.career_milestones;
create policy "metas: dono lê" on public.career_milestones for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.career_milestones from anon, authenticated;
grant select on public.career_milestones to authenticated;

create or replace function public.add_milestone(p_title text, p_criterion text, p_skill text default null, p_due date default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_id uuid; v_goal uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  perform public.ensure_profile();
  if (select count(*) from public.career_milestones where user_id = v_user and status <> 'concluida') >= 12 then
    raise exception 'limite de metas abertas atingido: conclua ou pause alguma antes';
  end if;
  select id into v_goal from public.career_goals where user_id = v_user and status = 'ativo' limit 1;
  insert into public.career_milestones (user_id, goal_id, title, success_criterion, skill, due_date)
  values (v_user, v_goal, btrim(p_title), btrim(p_criterion), nullif(btrim(coalesce(p_skill, '')), ''), p_due)
  returning id into v_id;
  return v_id;
end;
$$;

-- Pausar, retomar ou remover (só metas não concluídas podem ser removidas).
create or replace function public.set_milestone_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  if p_status = 'remover' then
    delete from public.career_milestones where id = p_id and user_id = v_user and status <> 'concluida';
  elsif p_status in ('ativa', 'pausada') then
    update public.career_milestones set status = p_status where id = p_id and user_id = v_user and status <> 'concluida';
  else
    raise exception 'status inválido';
  end if;
end;
$$;

-- Concluir exige dizer como o critério de sucesso foi atingido. XP uma vez por meta, até 2 metas por dia.
create or replace function public.complete_milestone(p_id uuid, p_evidence text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_xp integer := 0;
  v_unlocked jsonb := '[]'::jsonb;
  v_ach uuid;
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  if char_length(btrim(coalesce(p_evidence, ''))) < 10 then
    raise exception 'conte em uma frase como você atingiu o critério de sucesso';
  end if;
  update public.career_milestones set status = 'concluida', evidence = left(btrim(p_evidence), 500), completed_at = now()
   where id = p_id and user_id = v_user and status <> 'concluida';
  if not found then raise exception 'meta não encontrada ou já concluída'; end if;

  v_xp := public._award_capped(v_user, 'meta_concluida', p_id::text, 2);
  v_ach := public.unlock_achievement(v_user, 'missao_cumprida');
  if v_ach is not null then v_unlocked := jsonb_build_array(public._unlocked_json(v_ach)); end if;
  return jsonb_build_object('xp', v_xp, 'unlocked', v_unlocked);
end;
$$;

revoke execute on function public.add_milestone(text, text, text, date) from public, anon;
revoke execute on function public.set_milestone_status(uuid, text) from public, anon;
revoke execute on function public.complete_milestone(uuid, text) from public, anon;
grant execute on function public.add_milestone(text, text, text, date) to authenticated;
grant execute on function public.set_milestone_status(uuid, text) to authenticated;
grant execute on function public.complete_milestone(uuid, text) to authenticated;

-- ============================== RADAR: INTERESSES ==============================
alter table public.profiles add column if not exists radar_topics text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_radar_topics_len;
alter table public.profiles add constraint profiles_radar_topics_len check (cardinality(radar_topics) <= 12);
grant update (radar_topics) on public.profiles to authenticated;

-- Fontes por tema (busca do Google Notícias em português, últimos 3 dias). Mostram título, trecho e link do veículo.
insert into public.radar_sources (name, feed_url, default_topics, license_note)
select 'Google Notícias · ' || t.label,
       'https://news.google.com/rss/search?q=' || t.q || '+when:3d&hl=pt-BR&gl=BR&ceid=BR:pt-419',
       array[t.topic],
       'Agregador: título, trecho e link para o veículo original'
  from (values
    ('carreira', 'Carreira', 'carreira+profissional'),
    ('emprego', 'Mercado de trabalho', '%22mercado+de+trabalho%22+OR+vagas+emprego'),
    ('ia', 'IA no trabalho', '%22intelig%C3%AAncia+artificial%22+trabalho+profissionais'),
    ('lideranca', 'Liderança', 'lideran%C3%A7a+gest%C3%A3o+de+equipes'),
    ('tecnologia', 'Tecnologia', 'carreira+tecnologia+programa%C3%A7%C3%A3o'),
    ('dados', 'Dados', '%22ci%C3%AAncia+de+dados%22+OR+%22analista+de+dados%22'),
    ('produto', 'Produto', '%22gest%C3%A3o+de+produto%22+OR+%22product+manager%22'),
    ('design', 'Design', '%22UX+design%22+OR+%22designer%22+carreira'),
    ('marketing', 'Marketing', 'marketing+profissionais+tend%C3%AAncias'),
    ('vendas', 'Vendas', 'vendas+comercial+profissionais'),
    ('rh', 'RH', '%22recursos+humanos%22+OR+recrutamento+RH'),
    ('financas', 'Finanças', 'mercado+financeiro+profissionais+carreira'),
    ('operacoes', 'Operações', 'log%C3%ADstica+ind%C3%BAstria+profissionais'),
    ('saude', 'Saúde', 'profissionais+de+sa%C3%BAde+mercado'),
    ('educacao', 'Cursos', 'cursos+gratuitos+qualifica%C3%A7%C3%A3o+profissional'),
    ('direito', 'Jurídico', 'advocacia+mercado+jur%C3%ADdico'),
    ('empreendedorismo', 'Empreendedorismo', 'empreendedorismo+pequenos+neg%C3%B3cios')
  ) as t(topic, label, q)
on conflict (feed_url) do nothing;

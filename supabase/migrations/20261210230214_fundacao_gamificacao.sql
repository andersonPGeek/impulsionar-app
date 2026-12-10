-- =====================================================================
-- ImpulsionAR Carreira — fundação: perfis + motor de gamificação
-- Regras da spec (seção 5): XP e conquistas só no backend, idempotentes,
-- catálogos configuráveis e versionados, cada usuário só vê os próprios dados.
-- =====================================================================

-- ---------- Perfis ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Você',
  xp_total integer not null default 0 check (xp_total >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_active_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "perfil: dono lê" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "perfil: dono atualiza" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- O app só pode alterar o nome de exibição; XP e sequência são do servidor.
revoke update on public.profiles from authenticated, anon;
grant update (display_name) on public.profiles to authenticated;

-- Cria o perfil automaticamente quando alguém se cadastra.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Você'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Catálogo de regras de XP (spec 5.3) ----------
create table public.xp_rules (
  code text primary key,
  description text not null,
  xp integer not null check (xp >= 0),
  version integer not null default 1,
  active boolean not null default true
);

alter table public.xp_rules enable row level security;
create policy "regras de xp: leitura" on public.xp_rules for select to authenticated using (true);

insert into public.xp_rules (code, description, xp) values
  ('onboarding_essencial', 'Concluir onboarding essencial', 100),
  ('swot_concluido', 'Concluir diagnóstico SWOT', 60),
  ('objetivo_definido', 'Definir objetivo de carreira', 50),
  ('registro_diario_portfolio', 'Confirmar registro relevante de diário/portfólio', 20),
  ('leitura_relevante', 'Confirmar leitura relevante', 5),
  ('microavaliacao_aprovada', 'Concluir microavaliação com critério atingido', 15),
  ('formacao_concluida', 'Concluir formação registrada', 80),
  ('evidencia_pratica', 'Apresentar evidência de aplicação prática', 100),
  ('meta_concluida', 'Concluir meta de carreira', 100),
  ('simulacao_entrevista', 'Concluir simulação de entrevista', 50),
  ('trilha_concluida', 'Concluir trilha com critérios atendidos', 200);

-- ---------- Eventos de XP (livro-razão idempotente) ----------
create table public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  rule_code text not null references public.xp_rules (code),
  rule_version integer not null,
  source_key text not null,           -- id da evidência/ação que gerou o XP
  xp integer not null,
  created_at timestamptz not null default now(),
  unique (user_id, rule_code, source_key)
);

alter table public.xp_events enable row level security;
create policy "xp: dono lê" on public.xp_events for select to authenticated using ((select auth.uid()) = user_id);
create index xp_events_user_idx on public.xp_events (user_id, created_at desc);

-- ---------- Catálogo de conquistas (spec 5.4) ----------
create table public.achievements (
  code text primary key,
  name text not null,
  criterion text not null,
  certificate_category text not null,
  icon text not null default 'trophy',
  bonus_xp integer not null default 0,
  repeatable boolean not null default false,
  version integer not null default 1,
  active boolean not null default true
);

alter table public.achievements enable row level security;
create policy "conquistas: leitura" on public.achievements for select to authenticated using (true);

insert into public.achievements (code, name, criterion, certificate_category, icon) values
  ('primeiro_passo', 'O primeiro passo', 'Concluir onboarding essencial', 'Marco de jornada', 'shoe-print'),
  ('eu_me_conheco', 'Eu me conheço', 'Concluir SWOT inicial', 'Autoconhecimento', 'head-lightbulb'),
  ('norte_definido', 'Norte definido', 'Confirmar primeiro objetivo de carreira', 'Planejamento', 'compass'),
  ('primeiro_capitulo', 'Meu primeiro capítulo', 'Confirmar primeiro registro do diário', 'Registro de trajetória', 'notebook-edit'),
  ('resultado_que_importa', 'Resultado que importa', 'Confirmar primeira conquista profissional no portfólio', 'Realização autodeclarada ou validada', 'star-circle'),
  ('construindo_legado', 'Construindo meu legado', 'Registrar 10 realizações distintas no portfólio', 'Marco de trajetória', 'pillar'),
  ('feedback_que_transforma', 'Feedback que transforma', 'Registrar primeiro feedback confirmado', 'Desenvolvimento', 'message-star'),
  ('conversa_evolucao', 'Conversa de evolução', 'Registrar primeiro 1:1 com próximos passos', 'Desenvolvimento', 'account-voice'),
  ('olhar_futuro', 'Olhar para o futuro', 'Analisar primeira oportunidade com justificativa de matching', 'Exploração de carreira', 'telescope'),
  ('pronto_conversa', 'Pronto para a conversa', 'Concluir primeira simulação de entrevista', 'Prática de entrevista', 'microphone'),
  ('aprendizado_movimento', 'Aprendizado em movimento', 'Registrar primeira formação concluída', 'Formação registrada, com origem', 'school'),
  ('mente_curiosa', 'Mente curiosa', 'Confirmar cinco leituras relevantes e distintas', 'Atualização profissional', 'book-open-variant'),
  ('sempre_atualizado', 'Sempre atualizado', 'Confirmar 25 leituras relevantes e distintas', 'Atualização profissional', 'newspaper-variant'),
  ('conhecimento_comprovado', 'Conhecimento comprovado', 'Atingir critério de uma microavaliação', 'Avaliação realizada pela plataforma', 'head-check'),
  ('teoria_pratica', 'Da teoria à prática', 'Registrar e confirmar aplicação prática de conhecimento', 'Aplicação autodeclarada ou validada', 'hammer-wrench'),
  ('missao_cumprida', 'Missão cumprida', 'Concluir primeira meta com critério de sucesso', 'Marco de desenvolvimento', 'flag-checkered'),
  ('nova_competencia', 'Uma nova competência', 'Obter primeira validação de competência conforme rubrica', 'Competência validada', 'certificate'),
  ('jornada_completa', 'Jornada completa', 'Concluir uma trilha e seus requisitos de validação', 'Conclusão de trilha', 'road-variant'),
  ('proximo_nivel', 'Próximo nível de carreira', 'Registrar promoção ou transição profissional confirmada', 'Marco profissional', 'stairs-up'),
  ('evolucao_compartilhada', 'Evolução compartilhada', 'Receber reconhecimento confirmado de terceiro', 'Reconhecimento', 'hand-heart');

-- ---------- Conquistas do usuário + certificado ----------
create table public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_code text not null references public.achievements (code),
  achievement_version integer not null,
  occurrence_key text not null default 'unica',
  evidence_origin text not null default 'atividade_registrada',
  unlocked_at timestamptz not null default now(),
  celebrated_at timestamptz,          -- evita repetir a animação ao reabrir o app
  certificate_status text not null default 'pendente'
    check (certificate_status in ('pendente', 'emitido', 'publicado', 'revogado')),
  verification_code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  is_public boolean not null default false,
  unique (user_id, achievement_code, occurrence_key)
);

alter table public.user_achievements enable row level security;
create policy "conquistas do usuário: dono lê" on public.user_achievements
  for select to authenticated using ((select auth.uid()) = user_id);

-- ---------- Funções do servidor ----------
-- Concede XP de forma idempotente. NÃO é exposta ao app: chamada por triggers,
-- Edge Functions ou outras funções do banco quando a ação acontece de verdade.
create function public.award_xp(p_user uuid, p_rule text, p_source text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rule public.xp_rules;
  v_inserted integer;
begin
  select * into v_rule from public.xp_rules where code = p_rule and active;
  if not found then
    raise exception 'regra de XP inexistente ou inativa: %', p_rule;
  end if;

  insert into public.xp_events (user_id, rule_code, rule_version, source_key, xp)
  values (p_user, v_rule.code, v_rule.version, p_source, v_rule.xp)
  on conflict (user_id, rule_code, source_key) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    return 0; -- já concedido antes: retry/reprocessamento não duplica
  end if;

  update public.profiles
     set xp_total = xp_total + v_rule.xp, updated_at = now()
   where id = p_user;
  return v_rule.xp;
end;
$$;

-- Desbloqueia uma conquista de forma idempotente (mesma regra de exposição).
create function public.unlock_achievement(p_user uuid, p_code text, p_occurrence text default 'unica')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ach public.achievements;
  v_id uuid;
begin
  select * into v_ach from public.achievements where code = p_code and active;
  if not found then
    raise exception 'conquista inexistente ou inativa: %', p_code;
  end if;

  insert into public.user_achievements (user_id, achievement_code, achievement_version, occurrence_key)
  values (p_user, v_ach.code, v_ach.version, case when v_ach.repeatable then p_occurrence else 'unica' end)
  on conflict (user_id, achievement_code, occurrence_key) do nothing
  returning id into v_id;

  if v_id is not null and v_ach.bonus_xp > 0 then
    update public.profiles set xp_total = xp_total + v_ach.bonus_xp, updated_at = now() where id = p_user;
  end if;
  return v_id; -- null quando já existia
end;
$$;

revoke execute on function public.award_xp(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.unlock_achievement(uuid, text, text) from public, anon, authenticated;

-- O app pode apenas marcar que a celebração já foi exibida.
create function public.mark_achievement_celebrated(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.user_achievements
     set celebrated_at = coalesce(celebrated_at, now())
   where id = p_id and user_id = (select auth.uid());
$$;

revoke execute on function public.mark_achievement_celebrated(uuid) from public, anon;
grant execute on function public.mark_achievement_celebrated(uuid) to authenticated;

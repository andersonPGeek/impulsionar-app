-- Mentor IA: conversas guardadas por pessoa. As mensagens são gravadas só pela Edge Function
-- "mentor" (service_role), que chama o Claude com a chave nos secrets. O app só lê e apaga.
-- Bem-estar (Árvore da Vida, check-ins) nunca entra no contexto do mentor.

create table if not exists public.mentor_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'Nova conversa' check (char_length(title) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mentor_conversations_user_idx on public.mentor_conversations (user_id, updated_at desc);
alter table public.mentor_conversations enable row level security;
drop policy if exists "mentor conversas: dono lê" on public.mentor_conversations;
create policy "mentor conversas: dono lê" on public.mentor_conversations for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.mentor_conversations from anon, authenticated;
grant select on public.mentor_conversations to authenticated;

create table if not exists public.mentor_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.mentor_conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 12000),
  -- Para respostas do mentor: metas sugeridas e próximas perguntas.
  extras jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists mentor_messages_conv_idx on public.mentor_messages (conversation_id, created_at);
create index if not exists mentor_messages_user_day_idx on public.mentor_messages (user_id, created_at) where role = 'user';
alter table public.mentor_messages enable row level security;
drop policy if exists "mentor mensagens: dono lê" on public.mentor_messages;
create policy "mentor mensagens: dono lê" on public.mentor_messages for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.mentor_messages from anon, authenticated;
grant select on public.mentor_messages to authenticated;

create or replace function public.delete_mentor_conversation(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.mentor_conversations where id = p_id and user_id = (select auth.uid());
$$;
revoke execute on function public.delete_mentor_conversation(uuid) from public, anon;
grant execute on function public.delete_mentor_conversation(uuid) to authenticated;

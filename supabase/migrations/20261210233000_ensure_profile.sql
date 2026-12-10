-- Garante que todo usuário tenha perfil.
-- Contas criadas antes do trigger on_auth_user_created existir ficaram sem linha em profiles,
-- o que quebrava a Home ("Cannot coerce the result to a single JSON object") e os RPCs (FK).

-- 1) Backfill: cria o perfil de quem já tem conta e ainda não tem perfil.
insert into public.profiles (id, display_name)
select u.id, coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), 'Você')
  from auth.users u
 where not exists (select 1 from public.profiles p where p.id = u.id);

-- 2) Rede de segurança: o app chama isto ao abrir. Idempotente.
create or replace function public.ensure_profile()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'não autenticado'; end if;
  insert into public.profiles (id, display_name)
  select u.id, coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), 'Você')
    from auth.users u
   where u.id = v_user
  on conflict (id) do nothing;
end;
$$;

revoke execute on function public.ensure_profile() from public, anon;
grant execute on function public.ensure_profile() to authenticated;

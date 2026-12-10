-- Contas criadas antes das tabelas existirem ficaram sem perfil.
insert into public.profiles (id, display_name)
select u.id, coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), 'Você')
  from auth.users u
 where not exists (select 1 from public.profiles p where p.id = u.id);

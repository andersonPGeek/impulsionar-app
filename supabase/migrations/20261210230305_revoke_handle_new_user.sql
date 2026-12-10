-- A função do trigger de cadastro não deve ser chamada diretamente por ninguém.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

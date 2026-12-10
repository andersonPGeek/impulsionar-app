-- Avatar de jogo escolhido pela pessoa (arquétipo + tom de pele), ex.: 'explorador:2'.
alter table public.profiles
  add column avatar text check (avatar is null or avatar ~ '^[a-z]+:[0-9]$');

grant update (avatar) on public.profiles to authenticated;

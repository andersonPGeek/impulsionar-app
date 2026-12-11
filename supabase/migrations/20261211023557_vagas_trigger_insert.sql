-- Também limpa as vagas quando entra um objetivo novo (set_career_goal arquiva o antigo e insere outro).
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

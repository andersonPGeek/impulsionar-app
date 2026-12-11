-- Agendamento da coleta do Radar. O segredo é gerado e guardado só no Vault;
-- a Edge Function confere o cabeçalho por esta função (só service_role executa).
create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'radar_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'radar_cron_secret');
  end if;
end $$;

create or replace function public.radar_cron_secret_ok(p_secret text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(p_secret, '') <> '' and exists (
    select 1 from vault.decrypted_secrets where name = 'radar_cron_secret' and decrypted_secret = p_secret
  );
$$;
revoke execute on function public.radar_cron_secret_ok(text) from public, anon, authenticated;
grant execute on function public.radar_cron_secret_ok(text) to service_role;

select cron.unschedule('radar-ingest') where exists (select 1 from cron.job where jobname = 'radar-ingest');
select cron.schedule('radar-ingest', '0 */3 * * *', $cron$
  select net.http_post(
    url := 'https://psulnvytbarkgswtvmft.supabase.co/functions/v1/radar-ingest',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'radar_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
$cron$);

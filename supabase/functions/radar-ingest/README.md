# radar-ingest

Coleta as notícias do Radar a partir dos feeds ativos em `public.radar_sources`.
Grava só título, trecho curto (até 280 caracteres), link e "por que importa"; a matéria completa fica no site da fonte.

## Implantar

1. Deploy da função `radar-ingest` com `verify_jwt = false` (a proteção é o segredo abaixo).
2. O segredo fica no Vault (`radar_cron_secret`), criado pela migration `20261211000928_radar_cron.sql`, que também agenda a coleta a cada 3h. `RADAR_CRON_SECRET` na função é opcional.
3. Guardar o mesmo valor no Vault e agendar a cada 3 horas:

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;
select vault.create_secret('<mesmo valor>', 'radar_cron_secret');

select cron.schedule('radar-ingest', '0 */3 * * *', $$
  select net.http_post(
    url := 'https://psulnvytbarkgswtvmft.supabase.co/functions/v1/radar-ingest',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'radar_cron_secret')
    ),
    body := '{}'::jsonb
  );
$$);
```

Para ligar/desligar uma fonte: `update public.radar_sources set active = false where name = '...'`.

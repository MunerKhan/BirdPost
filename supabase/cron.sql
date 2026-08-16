-- Run AFTER deploying deliver-due-notifications.
-- Replace the placeholders, then run this once in Supabase SQL Editor.
-- Hosted Supabase includes Vault; pg_cron + pg_net are enabled by the migration.

select vault.create_secret('https://YOUR_PROJECT_REF.supabase.co', 'birdpost_project_url');
select vault.create_secret('REPLACE_WITH_A_LONG_RANDOM_CRON_SECRET', 'birdpost_cron_secret');

select cron.schedule(
  'birdpost-deliver-due-notifications',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name='birdpost_project_url') || '/functions/v1/deliver-due-notifications',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'x-cron-secret',(select decrypted_secret from vault.decrypted_secrets where name='birdpost_cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);

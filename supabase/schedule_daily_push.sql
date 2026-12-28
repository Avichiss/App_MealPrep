-- Before running this file:
-- 1. Add a Vault secret named "mealprep_project_url" with the Supabase project URL.
-- 2. Add a Vault secret named "mealprep_push_cron_secret" with the same value as
--    the Edge Function secret PUSH_CRON_SECRET.
-- 3. Deploy send-daily-reminders and create those secrets first.

create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if not exists (
    select 1
    from vault.decrypted_secrets
    where name = 'mealprep_project_url'
  ) then
    raise exception 'Create the mealprep_project_url secret in Supabase Vault first.';
  end if;

  if not exists (
    select 1
    from vault.decrypted_secrets
    where name = 'mealprep_push_cron_secret'
  ) then
    raise exception 'Create the mealprep_push_cron_secret secret in Supabase Vault first.';
  end if;
end;
$$;

select cron.unschedule(jobid)
from cron.job
where jobname = 'mealprep-daily-push';

select cron.schedule(
  'mealprep-daily-push',
  '* * * * *',
  $cron$
    select net.http_post(
      url := (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'mealprep_project_url'
      ) || '/functions/v1/send-daily-reminders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'mealprep_push_cron_secret'
        )
      ),
      body := '{}'::jsonb
    );
  $cron$
);

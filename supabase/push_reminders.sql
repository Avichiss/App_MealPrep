-- Run in Supabase Dashboard -> SQL Editor before enabling remote reminders.

create table if not exists public.push_reminder_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  reminder_time time not null default '19:00',
  time_zone text not null default 'Asia/Jakarta',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.push_reminder_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null,
  updated_at timestamptz not null default now(),
  constraint push_reminder_devices_user_token_key
    unique (user_id, expo_push_token)
);

create table if not exists public.push_reminder_delivery_log (
  user_id uuid not null references auth.users(id) on delete cascade,
  sent_on date not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, sent_on)
);

create index if not exists push_reminder_settings_enabled_idx
  on public.push_reminder_settings (enabled)
  where enabled;

create index if not exists push_reminder_devices_user_id_idx
  on public.push_reminder_devices (user_id);

create or replace function public.set_push_reminder_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_push_reminder_settings_updated_at
  on public.push_reminder_settings;
create trigger set_push_reminder_settings_updated_at
  before update on public.push_reminder_settings
  for each row
  execute function public.set_push_reminder_updated_at();

drop trigger if exists set_push_reminder_devices_updated_at
  on public.push_reminder_devices;
create trigger set_push_reminder_devices_updated_at
  before update on public.push_reminder_devices
  for each row
  execute function public.set_push_reminder_updated_at();

alter table public.push_reminder_settings enable row level security;
alter table public.push_reminder_devices enable row level security;
alter table public.push_reminder_delivery_log enable row level security;

drop policy if exists "Users can view own push reminder settings"
  on public.push_reminder_settings;
drop policy if exists "Users can insert own push reminder settings"
  on public.push_reminder_settings;
drop policy if exists "Users can update own push reminder settings"
  on public.push_reminder_settings;
drop policy if exists "Users can delete own push reminder settings"
  on public.push_reminder_settings;

create policy "Users can view own push reminder settings"
  on public.push_reminder_settings
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own push reminder settings"
  on public.push_reminder_settings
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update own push reminder settings"
  on public.push_reminder_settings
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own push reminder settings"
  on public.push_reminder_settings
  for delete
  using (auth.uid() = user_id);

drop policy if exists "Users can view own push reminder devices"
  on public.push_reminder_devices;
drop policy if exists "Users can insert own push reminder devices"
  on public.push_reminder_devices;
drop policy if exists "Users can update own push reminder devices"
  on public.push_reminder_devices;
drop policy if exists "Users can delete own push reminder devices"
  on public.push_reminder_devices;

create policy "Users can view own push reminder devices"
  on public.push_reminder_devices
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own push reminder devices"
  on public.push_reminder_devices
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update own push reminder devices"
  on public.push_reminder_devices
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own push reminder devices"
  on public.push_reminder_devices
  for delete
  using (auth.uid() = user_id);

-- Delivery records are private to the Edge Function's service-role client.

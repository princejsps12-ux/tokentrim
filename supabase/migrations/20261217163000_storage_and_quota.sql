create table public.saved_results (
  id uuid primary key default gen_random_uuid(),
  fingerprint text unique not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  workload jsonb not null check (jsonb_typeof(workload) = 'object'),
  estimate jsonb not null check (jsonb_typeof(estimate) = 'object'),
  created_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null references public.saved_results(id),
  email text not null check (length(email) between 3 and 254 and email = lower(email)),
  resend_message_id text,
  created_at timestamptz not null default now(),
  unique (result_id, email)
);

create table public.tokentrim_rate_windows (
  action text not null check (action in ('intake', 'lead')),
  ip_hash text not null,
  window_start timestamptz not null,
  hits integer not null check (hits > 0),
  primary key (action, ip_hash, window_start)
);

create table public.tokentrim_daily_spend (
  day date primary key,
  reserved_microusd integer not null check (reserved_microusd between 0 and 4750000),
  email_attempts integer not null check (email_attempts between 0 and 100)
);

alter table public.saved_results enable row level security;
alter table public.leads enable row level security;
alter table public.tokentrim_rate_windows enable row level security;
alter table public.tokentrim_daily_spend enable row level security;

revoke all on public.saved_results, public.leads, public.tokentrim_rate_windows,
  public.tokentrim_daily_spend from public, anon, authenticated;
grant select, insert, update on public.saved_results, public.leads, public.tokentrim_rate_windows,
  public.tokentrim_daily_spend to service_role;

create function public.tokentrim_consume_quota(p_action text, p_ip_hash text)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  request_time timestamptz := statement_timestamp();
  utc_day date := (request_time at time zone 'UTC')::date;
  bucket timestamptz := date_bin(interval '10 minutes', request_time, timestamptz '2000-01-01 UTC');
  hit_limit integer;
  reserved integer;
  email_increment integer := 0;
begin
  if p_action is null or p_action not in ('intake', 'lead', 'email')
    or p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid quota request';
  end if;

  if p_action in ('intake', 'lead') then
    hit_limit := case p_action when 'intake' then 10 else 5 end;
    insert into public.tokentrim_rate_windows as windows (action, ip_hash, window_start, hits)
    values (p_action, p_ip_hash, bucket, 1)
    on conflict (action, ip_hash, window_start) do update
      set hits = windows.hits + 1
      where windows.hits < hit_limit;
    if not found then return 'rate_limit'; end if;
  end if;

  if p_action = 'lead' then return 'allowed'; end if;

  -- Each Groq reservation covers a full model context plus the output limit.
  -- Each email reserves rounded-up transactional overage usage and a Free-plan slot.
  reserved := case p_action when 'intake' then 23000 else 1000 end;
  email_increment := case when p_action = 'email' then 1 else 0 end;

  insert into public.tokentrim_daily_spend as spend (day, reserved_microusd, email_attempts)
  values (utc_day, reserved, email_increment)
  on conflict (day) do update
    set reserved_microusd = spend.reserved_microusd + excluded.reserved_microusd,
        email_attempts = spend.email_attempts + excluded.email_attempts
    where spend.reserved_microusd + excluded.reserved_microusd <= 4750000
      and spend.email_attempts + excluded.email_attempts <= 100;

  if not found then return 'daily_limit'; end if;
  return 'allowed';
end;
$$;

create function public.tokentrim_capture_lead(
  p_email text, p_fingerprint text, p_workload jsonb, p_estimate jsonb
)
returns table (lead_id uuid, message_id text)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved_id uuid;
begin
  insert into public.saved_results (fingerprint, workload, estimate)
  values (p_fingerprint, p_workload, p_estimate)
  on conflict (fingerprint) do nothing;
  select id into strict saved_id from public.saved_results where fingerprint = p_fingerprint;

  insert into public.leads (result_id, email) values (saved_id, p_email)
  on conflict (result_id, email) do nothing;
  return query select id, resend_message_id
    from public.leads where result_id = saved_id and email = p_email;
end;
$$;

revoke all on function public.tokentrim_consume_quota(text, text),
  public.tokentrim_capture_lead(text, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.tokentrim_consume_quota(text, text),
  public.tokentrim_capture_lead(text, text, jsonb, jsonb) to service_role;

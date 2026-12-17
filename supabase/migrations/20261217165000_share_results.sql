alter table public.saved_results add column shared_at timestamptz;

alter table public.tokentrim_rate_windows drop constraint tokentrim_rate_windows_action_check;
alter table public.tokentrim_rate_windows add check (action in ('intake', 'lead', 'share'));

create function public.tokentrim_share_result(
  p_ip_hash text, p_fingerprint text, p_workload jsonb, p_estimate jsonb
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  request_time timestamptz := statement_timestamp();
  bucket timestamptz := date_bin(interval '10 minutes', request_time, timestamptz '2000-01-01 UTC');
  saved_id uuid;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid share request';
  end if;

  insert into public.tokentrim_rate_windows as windows (action, ip_hash, window_start, hits)
  values ('share', p_ip_hash, bucket, 1)
  on conflict (action, ip_hash, window_start) do update
    set hits = windows.hits + 1 where windows.hits < 10;
  if not found then return 'rate_limit'; end if;

  insert into public.saved_results as results (fingerprint, workload, estimate, shared_at)
  values (p_fingerprint, p_workload, p_estimate, request_time)
  on conflict (fingerprint) do update
    set shared_at = coalesce(results.shared_at, excluded.shared_at)
  returning id into saved_id;

  return saved_id::text;
end;
$$;

revoke all on function public.tokentrim_share_result(text, text, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.tokentrim_share_result(text, text, jsonb, jsonb)
  to service_role;

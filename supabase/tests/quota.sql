-- Run against a disposable database with the TokenTrim migration applied.
begin;
set local role service_role;

do $$
declare
  ip text := repeat('1', 64);
  today date := (now() at time zone 'UTC')::date;
  first_lead uuid;
  second_lead uuid;
  result_before uuid;
  shared_id text;
begin
  for i in 1..5 loop
    if public.tokentrim_consume_quota('lead', ip) <> 'allowed' then
      raise exception 'Lead rate limit rejected request % too early', i;
    end if;
  end loop;
  if public.tokentrim_consume_quota('lead', ip) <> 'rate_limit'
    or public.tokentrim_consume_quota('lead', repeat('2', 64)) <> 'allowed' then
    raise exception 'Lead counters must block the sixth request for the same IP only';
  end if;

  insert into public.tokentrim_daily_spend values (today, 4726000, 0);
  if public.tokentrim_consume_quota('intake', ip) <> 'allowed'
    or public.tokentrim_consume_quota('email', ip) <> 'allowed'
    or public.tokentrim_consume_quota('intake', repeat('2', 64)) <> 'daily_limit'
    or public.tokentrim_consume_quota('email', ip) <> 'daily_limit' then
    raise exception 'Intake and email must share the daily spend row';
  end if;
  if (select reserved_microusd from public.tokentrim_daily_spend where day = today) <> 4750000 then
    raise exception 'Daily reservations must never exceed $4.75';
  end if;

  update public.tokentrim_daily_spend set reserved_microusd = 99000, email_attempts = 99 where day = today;
  if public.tokentrim_consume_quota('email', ip) <> 'allowed'
    or public.tokentrim_consume_quota('email', ip) <> 'daily_limit'
    or public.tokentrim_consume_quota('intake', ip) <> 'allowed' then
    raise exception 'The email-only ceiling must allow 100 attempts and leave intake available';
  end if;

  select lead_id into first_lead
    from public.tokentrim_capture_lead('test@example.com', repeat('a', 64), '{}', '{}');
  select lead_id into second_lead
    from public.tokentrim_capture_lead('test@example.com', repeat('a', 64), '{}', '{}');
  if first_lead is null or first_lead is distinct from second_lead then
    raise exception 'Retried submissions must reuse the same lead';
  end if;

  select id into result_before from public.saved_results where fingerprint = repeat('a', 64) and shared_at is null;
  if result_before is null then
    raise exception 'Capture must initially save a private result';
  end if;

  shared_id := public.tokentrim_share_result(ip, repeat('a', 64), '{}', '{}');
  if shared_id is distinct from result_before::text
    or (select shared_at from public.saved_results where id = result_before) is null then
    raise exception 'Sharing an existing snapshot must preserve its ID and mark it public';
  end if;

  for i in 1..9 loop
    if public.tokentrim_share_result(ip, repeat('a', 64), '{}', '{}') is distinct from shared_id then
      raise exception 'Repeat share requests must keep the stable result ID';
    end if;
  end loop;
  if public.tokentrim_share_result(ip, repeat('a', 64), '{}', '{}') <> 'rate_limit' then
    raise exception 'The 11th share request must hit the per-IP share limit';
  end if;

  if has_table_privilege('anon', 'public.leads', 'select')
    or has_table_privilege('authenticated', 'public.saved_results', 'select')
    or has_function_privilege('anon', 'public.tokentrim_consume_quota(text,text)', 'execute')
    or has_function_privilege('anon', 'public.tokentrim_share_result(text,text,jsonb,jsonb)', 'execute') then
    raise exception 'Tables and quota functions must be private';
  end if;
end;
$$;

rollback;

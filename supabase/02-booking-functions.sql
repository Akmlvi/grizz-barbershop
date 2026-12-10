-- ===== Занятые интервалы мастера (без персональных данных) =====
create or replace function public.get_busy_intervals(
  p_barber_id bigint,
  p_from timestamptz,
  p_to timestamptz
)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.starts_at, a.ends_at
  from public.appointments a
  where a.barber_id = p_barber_id
    and a.status = 'confirmed'
    and a.starts_at < p_to
    and a.ends_at > p_from
    and p_to - p_from <= interval '8 days';
$$;

-- ===== Создание записи с полной проверкой =====
create or replace function public.create_appointment(
  p_barber_id bigint,
  p_service_id bigint,
  p_starts_at timestamptz,
  p_client_name text,
  p_client_phone text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_service public.services%rowtype;
  v_barber public.barbers%rowtype;
  v_schedule public.barber_schedules%rowtype;
  v_local timestamp;
  v_ends timestamptz;
  v_name text := btrim(coalesce(p_client_name, ''));
  v_phone text := regexp_replace(coalesce(p_client_phone, ''), '[\s\-\(\)]', '', 'g');
  v_uid uuid := (select auth.uid());
  v_id uuid;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 60 then
    raise exception 'invalid_name';
  end if;

  if v_phone !~ '^\+?[0-9]{10,15}$' then
    raise exception 'invalid_phone';
  end if;

  select * into v_service from public.services
    where id = p_service_id and is_active;
  if not found then raise exception 'service_unavailable'; end if;

  select * into v_barber from public.barbers
    where id = p_barber_id and is_active;
  if not found then raise exception 'barber_unavailable'; end if;

  if p_starts_at < now() + interval '30 minutes' then
    raise exception 'too_soon';
  end if;
  if p_starts_at > now() + interval '60 days' then
    raise exception 'too_far';
  end if;

  v_local := p_starts_at at time zone 'Asia/Almaty';

  if (extract(minute from v_local)::int % 30) <> 0
     or extract(second from v_local) <> 0 then
    raise exception 'bad_slot';
  end if;

  select * into v_schedule from public.barber_schedules
    where barber_id = p_barber_id
      and weekday = extract(isodow from v_local)::int;
  if not found then raise exception 'day_off'; end if;

  if v_local::time < v_schedule.start_time
     or (extract(hour from v_local) * 60 + extract(minute from v_local)
         + v_service.duration_min) > (extract(epoch from v_schedule.end_time) / 60) then
    raise exception 'outside_hours';
  end if;

  if (select count(*) from public.appointments
        where client_phone = v_phone
          and status = 'confirmed'
          and ends_at > now()) >= 3 then
    raise exception 'too_many';
  end if;

  v_ends := p_starts_at + make_interval(mins => v_service.duration_min);

  begin
    insert into public.appointments
      (barber_id, service_id, client_id, client_name, client_phone,
       starts_at, ends_at, price_kzt)
    values
      (p_barber_id, p_service_id, v_uid, v_name, v_phone,
       p_starts_at, v_ends, v_service.price_kzt)
    returning id into v_id;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;

  return v_id;
end;
$$;

-- ===== Права: вызывать могут гости и вошедшие пользователи =====
revoke all on function public.get_busy_intervals(bigint, timestamptz, timestamptz) from public;
revoke all on function public.create_appointment(bigint, bigint, timestamptz, text, text) from public;
grant execute on function public.get_busy_intervals(bigint, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.create_appointment(bigint, bigint, timestamptz, text, text) to anon, authenticated;
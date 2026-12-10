-- Cancel an appointment: only the owner, only confirmed, at least 2 hours before.
create or replace function public.cancel_appointment(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row public.appointments%rowtype;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select * into v_row from public.appointments
    where id = p_id and client_id = v_uid
    for update;
  if not found then raise exception 'not_found'; end if;

  if v_row.status <> 'confirmed' then raise exception 'not_cancellable'; end if;
  if v_row.starts_at < now() + interval '2 hours' then raise exception 'too_late'; end if;

  update public.appointments set status = 'cancelled' where id = p_id;
end;
$$;

revoke all on function public.cancel_appointment(uuid) from public;
grant execute on function public.cancel_appointment(uuid) to authenticated;

-- Profile created on sign-up: role is always 'client', text is length-limited.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    left(new.raw_user_meta_data ->> 'full_name', 60),
    left(new.raw_user_meta_data ->> 'phone', 20)
  );
  return new;
end;
$$;
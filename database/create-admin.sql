-- Smart Agri Assistant - create/update the application (JWT/bcrypt) administrator
-- Run this in Supabase Dashboard -> SQL Editor after database/schema.sql.
-- Set DATABASE_URL to this Supabase database for the Node backend.

create extension if not exists pgcrypto;

do $$
declare
  admin_email text := 'admin@smartagri.app';
  admin_password text := 'CHANGE_ME_TO_A_STRONG_PASSWORD';
  admin_name text := 'Administrator';
  existing_id integer;
begin
  if admin_email = 'admin@smartagri.app' or admin_password = 'CHANGE_ME_TO_A_STRONG_PASSWORD' then
    raise exception 'Replace admin_email and admin_password before running this script.';
  end if;

  if char_length(admin_password) < 8 then
    raise exception 'Admin password must be at least 8 characters.';
  end if;

  select user_id into existing_id
  from public.users
  where lower(email) = lower(trim(admin_email))
  limit 1;

  if existing_id is null then
    insert into public.users (name, email, password_hash, role, preferred_language, is_active)
    values (
      admin_name,
      lower(trim(admin_email)),
      crypt(admin_password, gen_salt('bf', 10)),
      'admin',
      'en',
      true
    );
  else
    update public.users
    set name = admin_name,
        email = lower(trim(admin_email)),
        password_hash = crypt(admin_password, gen_salt('bf', 10)),
        role = 'admin',
        is_active = true
    where user_id = existing_id;
  end if;

  raise notice 'Administrator % is ready. Sign in through /admin/login.', lower(trim(admin_email));
end
$$;

-- Smart Agri Assistant — create or update an email/password administrator
-- Run this AFTER supabase/schema.sql, in: Supabase Dashboard → SQL Editor → New query → Run.
--
-- 1. Replace the email and password below.
-- 2. Run the whole file.
-- 3. Sign in at the app → Admin login with those credentials.
--
-- This works without the service-role key because the SQL editor runs as the
-- project owner. It creates a confirmed email/password auth user and promotes
-- the matching row in public.profiles.

do $$
declare
  admin_email text := 'admin@smartagri.app';
  admin_password text := 'CHANGE_ME_TO_A_STRONG_PASSWORD';
  admin_id uuid;
begin
  select id into admin_id
  from auth.users
  where lower(email) = lower(admin_email)
  limit 1;

  if admin_id is null then
    admin_id := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000',
      admin_id,
      'authenticated',
      'authenticated',
      admin_email,
      crypt(admin_password, gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', 'Administrator', 'email', admin_email),
      now(), now(),
      '', '', '', ''
    );

    insert into auth.identities (
      id, user_id, identity_data, provider, provider_id,
      last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(),
      admin_id,
      jsonb_build_object('sub', admin_id::text, 'email', admin_email, 'email_verified', true),
      'email',
      admin_id::text,
      now(), now(), now()
    )
    on conflict do nothing;

    raise notice 'Created administrator %', admin_email;
  else
    update auth.users
      set encrypted_password = crypt(admin_password, gen_salt('bf')),
          email_confirmed_at = coalesce(email_confirmed_at, now()),
          updated_at = now()
      where id = admin_id;

    raise notice 'Updated administrator %', admin_email;
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (admin_id, admin_email, 'Administrator', 'admin')
  on conflict (id) do update
    set role = 'admin',
        email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name);
end
$$;

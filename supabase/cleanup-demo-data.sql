-- Optional cleanup: remove leftover demo/seed accounts.
-- Run this in the Supabase SQL editor only if you created test accounts named "Rahim".
-- Deleting the auth user also deletes its profile, conversations and messages
-- because every foreign key uses ON DELETE CASCADE.

delete from auth.users
where lower(coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', '')) = 'rahim'
   or lower(email) like 'rahim%@%';

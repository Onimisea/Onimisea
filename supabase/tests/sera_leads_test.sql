begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

select has_table('public', 'sera_leads');
select hasnt_column('public', 'sera_leads', 'transcript');
select hasnt_column('public', 'sera_leads', 'recording_url');
select hasnt_column('public', 'sera_leads', 'raw_payload');
select ok((select relrowsecurity from pg_class where oid = 'public.sera_leads'::regclass), 'RLS enabled');
select ok(not has_table_privilege('anon', 'public.sera_leads', 'SELECT'), 'No anonymous reads');
select ok(not has_table_privilege('authenticated', 'public.sera_leads', 'SELECT'), 'No authenticated client reads');
select ok(not has_table_privilege('anon', 'public.sera_leads', 'INSERT'), 'No anonymous writes');
select ok(not has_table_privilege('authenticated', 'public.sera_leads', 'INSERT'), 'No authenticated client writes');
set local role service_role;
select lives_ok($$ insert into public.sera_leads
  (retell_call_id, visitor_intent, lead_status, booking_status, follow_up_consent, email)
  values ('test-call', 'managed_website', 'qualified', 'not_requested', true, 'test@example.test') $$);
select throws_ok($$ insert into public.sera_leads
  (retell_call_id, visitor_intent, lead_status, booking_status, follow_up_consent, email)
  values ('test-call', 'managed_website', 'qualified', 'not_requested', true, 'test@example.test') $$, '23505');
select throws_ok($$ insert into public.sera_leads
  (retell_call_id, visitor_intent, lead_status, booking_status, follow_up_consent, email)
  values ('bad-booking', 'managed_website', 'qualified', 'confirmed', true, 'test@example.test') $$, '23514');
select throws_ok($$ insert into public.sera_leads
  (retell_call_id, visitor_intent, lead_status, booking_status, follow_up_consent, email)
  values ('no-consent', 'managed_website', 'qualified', 'not_requested', false, 'test@example.test') $$, '23514');
reset role;
select * from finish();
rollback;

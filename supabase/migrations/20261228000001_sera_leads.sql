-- Sera enquiry records. No raw call content or recording links.
create table public.sera_leads (
  retell_call_id text primary key check (char_length(retell_call_id) between 1 and 160),
  visitor_intent text not null check (visitor_intent in (
    'managed_website', 'custom_website', 'web_application', 'mobile_application',
    'ai_engineering', 'full_time_employment', 'contract_freelance', 'product_enquiry',
    'partnership_collaboration', 'investment', 'general_information', 'other'
  ) and visitor_intent <> 'general_information'),
  lead_status text not null check (lead_status in ('qualified', 'needs_human', 'incomplete', 'not_a_fit')),
  booking_status text not null check (booking_status in ('confirmed', 'requested', 'declined', 'failed', 'not_requested')),
  follow_up_consent boolean not null default false,
  full_name text check (char_length(full_name) <= 160),
  email text check (char_length(email) <= 254),
  phone_number text check (char_length(phone_number) <= 40),
  organisation text check (char_length(organisation) <= 200),
  website text check (char_length(website) <= 253),
  location text check (char_length(location) <= 160),
  timezone text check (char_length(timezone) <= 80),
  requirements text check (char_length(requirements) <= 1200),
  timeline text check (char_length(timeline) <= 160),
  budget text check (char_length(budget) <= 160),
  appointment_time timestamptz,
  booking_uid text unique check (char_length(booking_uid) between 1 and 160),
  next_action text check (char_length(next_action) <= 300),
  lead_summary text check (char_length(lead_summary) <= 1000),
  source_page text check (char_length(source_page) <= 200),
  utm_source text check (char_length(utm_source) <= 100),
  utm_medium text check (char_length(utm_medium) <= 100),
  utm_campaign text check (char_length(utm_campaign) <= 100),
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  notification_status text not null default 'pending' check (notification_status in ('pending', 'sent')),
  notification_sent_at timestamptz,
  check (follow_up_consent or booking_status = 'confirmed'),
  check (email is not null or phone_number is not null or booking_status = 'confirmed'),
  check (
    (booking_status = 'confirmed' and booking_uid is not null and appointment_time is not null)
    or (booking_status <> 'confirmed' and booking_uid is null and appointment_time is null)
  ),
  check ((notification_status = 'sent') = (notification_sent_at is not null))
);

alter table public.sera_leads enable row level security;
revoke all on table public.sera_leads from public, anon, authenticated;
grant select, insert, update on table public.sera_leads to service_role;
create index sera_leads_pending_idx on public.sera_leads (created_at) where notification_status = 'pending';

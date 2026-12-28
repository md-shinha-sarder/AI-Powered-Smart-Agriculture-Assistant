export const POSTGRES_SCHEMA_SQL = `
create table if not exists public.users (
  user_id            serial primary key,
  name               varchar(100) not null check (char_length(trim(name)) >= 2),
  email              varchar(150) not null unique,
  password_hash      varchar(255) not null check (char_length(password_hash) >= 20),
  role               varchar(10)  not null default 'user' check (role in ('user', 'admin')),
  preferred_language varchar(2)   not null default 'en' check (preferred_language in ('bn', 'en')),
  is_active          boolean      not null default true,
  created_at         timestamp    not null default current_timestamp
);

create unique index if not exists users_email_lower_uidx
  on public.users (lower(email));

create table if not exists public.crops (
  crop_id    serial primary key,
  name_en    varchar(80) not null unique check (char_length(trim(name_en)) > 0),
  name_bn    varchar(80) not null check (char_length(trim(name_bn)) > 0),
  is_active  boolean     not null default true,
  created_at timestamp   not null default current_timestamp
);

create table if not exists public.diseases (
  disease_id  serial primary key,
  crop_id     int          not null references public.crops(crop_id) on delete restrict,
  name_en     varchar(120) not null check (char_length(trim(name_en)) > 0),
  name_bn     varchar(120) not null check (char_length(trim(name_bn)) > 0),
  symptoms_en text         not null default '',
  symptoms_bn text         not null default '',
  is_active   boolean      not null default true,
  constraint diseases_crop_name_unique unique (crop_id, name_en)
);

create index if not exists diseases_crop_id_idx on public.diseases (crop_id);

create table if not exists public.diagnoses (
  diagnosis_id    serial primary key,
  user_id         int           not null references public.users(user_id) on delete cascade,
  crop_id         int           not null references public.crops(crop_id) on delete restrict,
  disease_id      int           null references public.diseases(disease_id) on delete restrict,
  image_url       text,
  image_key       varchar(255),
  is_healthy      boolean       not null default false,
  confidence      decimal(5,2)  not null check (confidence >= 0 and confidence <= 100),
  symptom_summary text          not null default '',
  created_at      timestamp     not null default current_timestamp,
  constraint diagnoses_healthy_no_disease_chk check (is_healthy = false or disease_id is null)
);

create index if not exists diagnoses_user_created_idx on public.diagnoses (user_id, created_at desc);
create index if not exists diagnoses_crop_id_idx on public.diagnoses (crop_id);
create index if not exists diagnoses_disease_id_idx on public.diagnoses (disease_id);

create table if not exists public.care_tips (
  tip_id     serial primary key,
  crop_id    int         not null references public.crops(crop_id) on delete cascade,
  disease_id int         null references public.diseases(disease_id) on delete cascade,
  tip_type   varchar(20) not null check (tip_type in ('fertilizer', 'watering', 'cultivation', 'prevention', 'care')),
  content_en text        not null check (char_length(trim(content_en)) > 0),
  content_bn text        not null check (char_length(trim(content_bn)) > 0)
);

create index if not exists care_tips_crop_id_idx on public.care_tips (crop_id);
create index if not exists care_tips_disease_id_idx on public.care_tips (disease_id);

create table if not exists public.analysis_logs (
  log_id      serial primary key,
  user_id     int         null references public.users(user_id) on delete set null,
  crop_id     int         not null references public.crops(crop_id) on delete restrict,
  status      varchar(20) not null check (status in ('success', 'low_confidence', 'ai_error')),
  ai_provider varchar(20),
  created_at  timestamp   not null default current_timestamp
);

create index if not exists analysis_logs_user_id_idx on public.analysis_logs (user_id);
create index if not exists analysis_logs_crop_id_idx on public.analysis_logs (crop_id);
create index if not exists analysis_logs_created_at_idx on public.analysis_logs (created_at desc);

create table if not exists public.site_settings (
  key varchar(50) primary key,
  value text not null
);

insert into public.site_settings (key, value) values
  ('site_name', 'Smart Agri Assistant'),
  ('tagline', 'AI-powered crop care guidance'),
  ('primary_color', '#2447e5'),
  ('maintenance_mode', 'false')
on conflict (key) do nothing;

alter table public.users enable row level security;
alter table public.crops enable row level security;
alter table public.diseases enable row level security;
alter table public.diagnoses enable row level security;
alter table public.care_tips enable row level security;
alter table public.analysis_logs enable row level security;
alter table public.site_settings enable row level security;

revoke all on public.users from anon, authenticated;
revoke all on public.diagnoses from anon, authenticated;
revoke all on public.analysis_logs from anon, authenticated;
revoke all on public.site_settings from anon, authenticated;
`

-- StudentMate database. Run once in Supabase: SQL Editor -> New query -> paste -> Run.

create sequence if not exists task_seq start 1;

create table if not exists tasks (
  task_id text primary key default ('T-' || lpad(nextval('task_seq')::text, 4, '0')),
  title text not null,
  description text default '',
  agent text not null,
  assigned_by text not null default 'Boss',
  priority text not null default 'Medium',
  status text not null default 'Queued',
  deadline timestamptz,
  output text,
  blocked_reason text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz
);

create table if not exists messages (
  id bigint generated always as identity primary key,
  thread text not null,
  role text not null,
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_thread_idx on messages (thread, created_at);

create table if not exists email_log (
  id bigint generated always as identity primary key,
  sent_at timestamptz not null default now(),
  to_address text,
  subject text,
  status text,
  detail text
);

alter table tasks enable row level security;
alter table messages enable row level security;
alter table email_log enable row level security;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

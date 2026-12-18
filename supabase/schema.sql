create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null,
  employee_name text not null,
  month date not null,                       -- first day of the review month
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance     smallint not null check (attendance between 1 and 5),
  teamwork       smallint not null check (teamwork between 1 and 5),
  comment text not null,
  ai_assisted boolean not null default false,
  created_at timestamptz not null default now(),
  unique (employee_id, month)                -- one review per employee per month
);
create index on reviews (employee_id, month desc);

-- Prototype only: open policies because login is hardcoded (no Supabase Auth).
alter table reviews enable row level security;
create policy "prototype read"   on reviews for select using (true);
create policy "prototype insert" on reviews for insert with check (true);
create policy "prototype update" on reviews for update using (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.reviews to anon, authenticated;
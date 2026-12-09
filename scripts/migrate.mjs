// Creates the database tables. Safe to run repeatedly; runs before every build.
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Run `vercel env pull` first.");
  process.exit(1);
}

const sql = neon(url);

const statements = [
  `create table if not exists couple (
    id int primary key default 1 check (id = 1),
    name_a text not null,
    name_b text not null,
    city text not null default '',
    preferences text not null default '',
    passcode_hash text not null,
    next_date_at timestamptz,
    taste_profile text,
    taste_profile_at timestamptz,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists sessions (
    token_hash text primary key,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null
  )`,
  `create table if not exists login_attempts (
    id bigserial primary key,
    ip text not null,
    at timestamptz not null default now()
  )`,
  `create table if not exists places (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    area text not null default '',
    tags text[] not null default '{}',
    status text not null default 'visited' check (status in ('visited', 'wishlist')),
    rating real,
    price smallint,
    notes text not null default '',
    visits int not null default 0,
    last_visited date,
    source text not null default 'manual',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists plans (
    id uuid primary key default gen_random_uuid(),
    date_at timestamptz,
    plan jsonb not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists ai_usage (
    day date primary key,
    calls int not null default 0
  )`,
];

for (const statement of statements) {
  await sql.query(statement);
}

console.log(`Database ready (${statements.length} tables checked).`);

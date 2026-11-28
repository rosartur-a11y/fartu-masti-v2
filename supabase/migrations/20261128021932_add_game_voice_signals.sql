create table if not exists public.game_voice_signals (
  id bigint generated always as identity primary key,
  table_id uuid not null references public.game_tables(id) on delete cascade,
  from_telegram_id bigint not null references public.players(telegram_id) on delete cascade,
  to_telegram_id bigint not null references public.players(telegram_id) on delete cascade,
  signal_type text not null check (signal_type in ('offer','answer','candidate')),
  payload jsonb not null,
  created_at timestamptz not null default now(),
  check (from_telegram_id <> to_telegram_id)
);
create index if not exists game_voice_signals_recipient_idx on public.game_voice_signals(table_id,to_telegram_id,id);
alter table public.game_voice_signals enable row level security;
grant select,insert on public.game_voice_signals to service_role;
revoke all on public.game_voice_signals from anon,authenticated,public;
notify pgrst,'reload schema';

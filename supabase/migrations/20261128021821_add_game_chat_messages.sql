create table if not exists public.game_chat_messages (
  id bigint generated always as identity primary key,
  table_id uuid not null references public.game_tables(id) on delete cascade,
  telegram_id bigint not null references public.players(telegram_id) on delete cascade,
  message text not null check (char_length(message) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists game_chat_messages_table_id_idx on public.game_chat_messages(table_id,id desc);
alter table public.game_chat_messages enable row level security;
grant select,insert on public.game_chat_messages to service_role;
revoke all on public.game_chat_messages from anon,authenticated,public;
notify pgrst,'reload schema';

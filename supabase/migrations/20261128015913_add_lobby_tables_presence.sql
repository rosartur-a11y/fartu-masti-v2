create extension if not exists pgcrypto;

create table if not exists public.player_presence (
  telegram_id bigint primary key references public.players(telegram_id) on delete cascade,
  last_seen_at timestamptz not null default now()
);
create table if not exists public.game_tables (
  id uuid primary key default gen_random_uuid(),
  host_telegram_id bigint not null references public.players(telegram_id),
  stake_rub bigint not null check (stake_rub >= 50),
  game_mode text not null check (game_mode in ('Подкидной','Переводной')),
  deck_size integer not null check (deck_size in (24,36,52)),
  max_players integer not null check (max_players between 2 and 6),
  is_private boolean not null default false,
  invite_code varchar(4),
  status text not null default 'open' check (status in ('open','in_progress','completed','cancelled')),
  created_at timestamptz not null default now(),
  check ((is_private and invite_code ~ '^[0-9]{4}$') or (not is_private and invite_code is null)),
  check ((deck_size = 24 and max_players <= 4) or deck_size in (36,52))
);
create table if not exists public.game_table_players (
  table_id uuid not null references public.game_tables(id) on delete cascade,
  telegram_id bigint not null references public.players(telegram_id) on delete cascade,
  seat integer not null check (seat between 1 and 6),
  joined_at timestamptz not null default now(),
  primary key (table_id, telegram_id),
  unique (table_id, seat)
);
create index if not exists game_tables_open_created_idx on public.game_tables(created_at desc) where status='open' and is_private=false;
create index if not exists game_table_players_player_idx on public.game_table_players(telegram_id);
create index if not exists game_tables_host_idx on public.game_tables(host_telegram_id);
create index if not exists player_presence_seen_idx on public.player_presence(last_seen_at desc);
create unique index if not exists players_nickname_lower_unique on public.players(lower(nickname)) where nickname is not null;

alter table public.player_presence enable row level security;
alter table public.game_tables enable row level security;
alter table public.game_table_players enable row level security;

create or replace function public.fm_create_table(p_host bigint,p_stake bigint,p_mode text,p_deck integer,p_max_players integer,p_private boolean,p_code text)
returns uuid language plpgsql security definer set search_path=public as $function$
declare v_balance bigint; v_id uuid; v_max integer;
begin
 if p_stake < 50 then raise exception 'Минимальная ставка — 50 ₽'; end if;
 if p_mode not in ('Подкидной','Переводной') then raise exception 'Некорректный режим игры'; end if;
 if p_deck not in (24,36,52) then raise exception 'Некорректная колода'; end if;
 v_max := case when p_deck=24 then 4 else 6 end;
 if p_max_players < 2 or p_max_players > v_max then raise exception 'Недопустимое количество игроков для этой колоды'; end if;
 if p_private and (p_code is null or p_code !~ '^[0-9]{4}$') then raise exception 'Для приватного стола нужен код из четырёх цифр'; end if;
 if not p_private then p_code := null; end if;
 select balance_rub into v_balance from public.players where telegram_id=p_host for update;
 if not found then raise exception 'Профиль игрока не найден'; end if;
 if p_stake > v_balance then raise exception 'Недостаточно средств для выбранной ставки'; end if;
 insert into public.game_tables(host_telegram_id,stake_rub,game_mode,deck_size,max_players,is_private,invite_code)
 values(p_host,p_stake,p_mode,p_deck,p_max_players,p_private,p_code) returning id into v_id;
 insert into public.game_table_players(table_id,telegram_id,seat) values(v_id,p_host,1);
 return v_id;
end;
$function$;

create or replace function public.fm_join_table(p_table uuid,p_player bigint,p_code text default null)
returns jsonb language plpgsql security definer set search_path=public as $function$
declare v_table public.game_tables%rowtype; v_count integer; v_seat integer;
begin
 select * into v_table from public.game_tables where id=p_table for update;
 if not found or v_table.status <> 'open' then raise exception 'Стол уже недоступен'; end if;
 if v_table.is_private and v_table.invite_code is distinct from p_code then raise exception 'Неверный код приватного стола'; end if;
 if not exists(select 1 from public.players where telegram_id=p_player) then raise exception 'Профиль игрока не найден'; end if;
 if exists(select 1 from public.game_table_players where table_id=p_table and telegram_id=p_player) then return jsonb_build_object('table_id',p_table,'joined',true); end if;
 select count(*) into v_count from public.game_table_players where table_id=p_table;
 if v_count >= v_table.max_players then raise exception 'За столом уже нет свободных мест'; end if;
 v_seat := v_count + 1;
 insert into public.game_table_players(table_id,telegram_id,seat) values(p_table,p_player,v_seat);
 return jsonb_build_object('table_id',p_table,'joined',true,'seat',v_seat);
end;
$function$;

revoke all on function public.fm_create_table(bigint,bigint,text,integer,integer,boolean,text) from public,anon,authenticated;
revoke all on function public.fm_join_table(uuid,bigint,text) from public,anon,authenticated;
grant execute on function public.fm_create_table(bigint,bigint,text,integer,integer,boolean,text) to service_role;
grant execute on function public.fm_join_table(uuid,bigint,text) to service_role;

grant usage on schema public to service_role;
grant select,insert,update,delete on public.player_presence,public.game_tables,public.game_table_players to service_role;
notify pgrst,'reload schema';

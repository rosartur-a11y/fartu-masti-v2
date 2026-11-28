create table if not exists public.game_sessions (
  table_id uuid primary key references public.game_tables(id) on delete cascade,
  version integer not null default 0,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.game_events (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.game_tables(id) on delete cascade,
  version integer not null,
  actor_telegram_id bigint references public.players(telegram_id),
  action text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(table_id,version)
);
create index if not exists game_events_table_created_idx on public.game_events(table_id,created_at desc);
alter table public.game_sessions enable row level security;
alter table public.game_events enable row level security;
grant select,insert,update,delete on public.game_sessions,public.game_events to service_role;

create or replace function public.fm_start_game(p_table uuid,p_host bigint,p_state jsonb)
returns integer language plpgsql security definer set search_path=public as $function$
declare v_table public.game_tables%rowtype; v_count integer;
begin
 select * into v_table from public.game_tables where id=p_table for update;
 if not found or v_table.status <> 'open' then raise exception 'Стол уже нельзя запустить'; end if;
 if v_table.host_telegram_id <> p_host then raise exception 'Только создатель стола может начать партию'; end if;
 select count(*) into v_count from public.game_table_players where table_id=p_table;
 if v_count < 2 then raise exception 'Для начала партии нужны минимум два игрока'; end if;
 if jsonb_typeof(p_state) <> 'object' then raise exception 'Некорректное состояние игры'; end if;
 insert into public.game_sessions(table_id,version,state) values(p_table,0,p_state);
 update public.game_tables set status='in_progress' where id=p_table;
 insert into public.game_events(table_id,version,actor_telegram_id,action,payload)
 values(p_table,0,p_host,'start',jsonb_build_object('players',v_count));
 return 0;
end;
$function$;

create or replace function public.fm_save_game_state(p_table uuid,p_player bigint,p_expected_version integer,p_state jsonb,p_action text,p_payload jsonb default '{}'::jsonb)
returns integer language plpgsql security definer set search_path=public as $function$
declare v_version integer; v_next integer;
begin
 if not exists(select 1 from public.game_table_players where table_id=p_table and telegram_id=p_player) then
   raise exception 'Игрок не состоит за этим столом';
 end if;
 select version into v_version from public.game_sessions where table_id=p_table for update;
 if not found then raise exception 'Игровая партия не найдена'; end if;
 if v_version <> p_expected_version then raise exception 'STALE_GAME_STATE'; end if;
 v_next := v_version + 1;
 update public.game_sessions set version=v_next,state=p_state,updated_at=now() where table_id=p_table;
 insert into public.game_events(table_id,version,actor_telegram_id,action,payload)
 values(p_table,v_next,p_player,p_action,coalesce(p_payload,'{}'::jsonb));
 if p_state->>'status'='completed' then update public.game_tables set status='completed' where id=p_table; end if;
 return v_next;
end;
$function$;

revoke all on function public.fm_start_game(uuid,bigint,jsonb) from public,anon,authenticated;
revoke all on function public.fm_save_game_state(uuid,bigint,integer,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.fm_start_game(uuid,bigint,jsonb) to service_role;
grant execute on function public.fm_save_game_state(uuid,bigint,integer,jsonb,text,jsonb) to service_role;

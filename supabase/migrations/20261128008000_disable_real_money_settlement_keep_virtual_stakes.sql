alter table public.players drop constraint if exists players_reserved_rub_nonnegative;
alter table public.players drop column if exists reserved_rub;

create or replace function public.fm_create_table(p_host bigint,p_stake bigint,p_mode text,p_deck integer,p_max_players integer,p_private boolean,p_code text)
returns uuid language plpgsql security definer set search_path=public as $function$
declare v_balance bigint; v_id uuid; v_max integer;
begin
 if p_stake < 50 then raise exception 'Минимальная ставка — 50 ₽'; end if;
 if p_mode not in ('Подкидной','Переводной') then raise exception 'Некорректный режим игры'; end if;
 if p_deck not in (24,36,52) then raise exception 'Некорректная колода'; end if;
 v_max := case when p_deck=24 then 3 when p_deck=36 then 5 else 6 end;
 if p_max_players < 2 or p_max_players > v_max then raise exception 'Для выбранной колоды нужно оставить карты для козыря и добора'; end if;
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
revoke all on function public.fm_create_table(bigint,bigint,text,integer,integer,boolean,text) from public,anon,authenticated;
grant execute on function public.fm_create_table(bigint,bigint,text,integer,integer,boolean,text) to service_role;

create or replace function public.fm_join_table(p_table uuid,p_player bigint,p_code text default null)
returns jsonb language plpgsql security definer set search_path=public as $function$
declare v_table public.game_tables%rowtype; v_count integer; v_seat integer; v_balance bigint;
begin
 select * into v_table from public.game_tables where id=p_table for update;
 if not found or v_table.status <> 'open' then raise exception 'Стол уже недоступен'; end if;
 if v_table.is_private and v_table.invite_code is distinct from p_code then raise exception 'Неверный код приватного стола'; end if;
 if exists(select 1 from public.game_table_players where table_id=p_table and telegram_id=p_player) then return jsonb_build_object('table_id',p_table,'joined',true); end if;
 select balance_rub into v_balance from public.players where telegram_id=p_player for update;
 if not found then raise exception 'Профиль игрока не найден'; end if;
 if v_balance < v_table.stake_rub then raise exception 'Недостаточно средств для ставки за этим столом'; end if;
 select count(*) into v_count from public.game_table_players where table_id=p_table;
 if v_count >= v_table.max_players then raise exception 'За столом уже нет свободных мест'; end if;
 for v_seat in 1..v_table.max_players loop
   exit when not exists(select 1 from public.game_table_players where table_id=p_table and seat=v_seat);
 end loop;
 if v_seat > v_table.max_players then raise exception 'За столом уже нет свободных мест'; end if;
 insert into public.game_table_players(table_id,telegram_id,seat) values(p_table,p_player,v_seat);
 return jsonb_build_object('table_id',p_table,'joined',true,'seat',v_seat);
end;
$function$;
revoke all on function public.fm_join_table(uuid,bigint,text) from public,anon,authenticated;
grant execute on function public.fm_join_table(uuid,bigint,text) to service_role;

create or replace function public.fm_leave_table(p_table uuid,p_player bigint)
returns boolean language plpgsql security definer set search_path=public as $function$
declare v_table public.game_tables%rowtype;
begin
 select * into v_table from public.game_tables where id=p_table for update;
 if not found then return false; end if;
 if v_table.status <> 'open' then raise exception 'Из игровой партии нельзя выйти этим способом'; end if;
 if v_table.host_telegram_id=p_player then
   update public.game_tables set status='cancelled' where id=p_table;
   delete from public.game_table_players where table_id=p_table;
 else
   delete from public.game_table_players where table_id=p_table and telegram_id=p_player;
 end if;
 return true;
end;
$function$;
revoke all on function public.fm_leave_table(uuid,bigint) from public,anon,authenticated;
grant execute on function public.fm_leave_table(uuid,bigint) to service_role;

create or replace function public.fm_save_game_state(p_table uuid,p_player bigint,p_expected_version integer,p_state jsonb,p_action text,p_payload jsonb default '{}'::jsonb)
returns integer language plpgsql security definer set search_path=public as $function$
declare v_version integer; v_next integer;
begin
 if not exists(select 1 from public.game_table_players where table_id=p_table and telegram_id=p_player) then raise exception 'Игрок не состоит за этим столом'; end if;
 select version into v_version from public.game_sessions where table_id=p_table for update;
 if not found then raise exception 'Игровая партия не найдена'; end if;
 if v_version <> p_expected_version then raise exception 'STALE_GAME_STATE'; end if;
 v_next := v_version + 1;
 update public.game_sessions set version=v_next,state=p_state,updated_at=now() where table_id=p_table;
 insert into public.game_events(table_id,version,actor_telegram_id,action,payload) values(p_table,v_next,p_player,p_action,coalesce(p_payload,'{}'::jsonb));
 if p_state->>'status'='completed' then update public.game_tables set status='completed' where id=p_table; end if;
 return v_next;
end;
$function$;
revoke all on function public.fm_save_game_state(uuid,bigint,integer,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.fm_save_game_state(uuid,bigint,integer,jsonb,text,jsonb) to service_role;

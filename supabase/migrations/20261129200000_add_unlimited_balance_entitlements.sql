create table if not exists public.player_entitlements (
  telegram_id bigint primary key,
  unlimited_balance boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.player_entitlements enable row level security;
revoke all on public.player_entitlements from public, anon, authenticated;
grant select, insert, update, delete on public.player_entitlements to service_role;
insert into public.player_entitlements (telegram_id, unlimited_balance)
values (674961473, true), (6761628607, true), (7791763603, true)
on conflict (telegram_id) do update set unlimited_balance = excluded.unlimited_balance;

create or replace function public.fm_create_table(p_host bigint,p_stake bigint,p_mode text,p_deck integer,p_max_players integer,p_private boolean,p_code text)
returns uuid language plpgsql security definer set search_path=public as $function$
declare v_balance bigint; v_id uuid; v_max integer; v_unlimited boolean;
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
 select coalesce((select unlimited_balance from public.player_entitlements where telegram_id=p_host),false) into v_unlimited;
 if not v_unlimited and p_stake > v_balance then raise exception 'Недостаточно средств для выбранной ставки'; end if;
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
declare v_table public.game_tables%rowtype; v_count integer; v_seat integer; v_balance bigint; v_unlimited boolean;
begin
 select * into v_table from public.game_tables where id=p_table for update;
 if not found or v_table.status <> 'open' then raise exception 'Стол уже недоступен'; end if;
 if v_table.is_private and v_table.invite_code is distinct from p_code then raise exception 'Неверный код приватного стола'; end if;
 if exists(select 1 from public.game_table_players where table_id=p_table and telegram_id=p_player) then return jsonb_build_object('table_id',p_table,'joined',true); end if;
 select balance_rub into v_balance from public.players where telegram_id=p_player for update;
 if not found then raise exception 'Профиль игрока не найден'; end if;
 select coalesce((select unlimited_balance from public.player_entitlements where telegram_id=p_player),false) into v_unlimited;
 if not v_unlimited and v_balance < v_table.stake_rub then raise exception 'Недостаточно доступных средств для выбранной ставки'; end if;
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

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

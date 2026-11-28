alter table public.game_tables drop constraint if exists game_tables_check1;
alter table public.game_tables add constraint game_tables_player_cap_by_deck
check ((deck_size=24 and max_players<=3) or (deck_size=36 and max_players<=5) or (deck_size=52 and max_players<=6));
create or replace function public.fm_create_table(p_host bigint,p_stake bigint,p_mode text,p_deck integer,p_max_players integer,p_private boolean,p_code text)
returns uuid language plpgsql security definer set search_path=public as $function$
declare v_balance bigint; v_id uuid; v_max integer;
begin
 if p_stake < 50 then raise exception 'Минимальная ставка — 50 ₽'; end if;
 if p_mode not in ('Подкидной','Переводной') then raise exception 'Некорректный режим игры'; end if;
 if p_deck not in (24,36,52) then raise exception 'Некорректная колода'; end if;
 v_max := case when p_deck=24 then 3 when p_deck=36 then 5 else 6 end;
 if p_max_players < 2 or p_max_players > v_max then raise exception 'Для выбранной колоды нельзя посадить столько игроков: нужно оставить карты для козыря и добора'; end if;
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

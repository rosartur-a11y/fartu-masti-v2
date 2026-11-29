create or replace function public.fm_leave_table(p_table uuid,p_player bigint)
returns boolean language plpgsql security definer set search_path=public as $function$
declare
  v_table public.game_tables%rowtype;
  v_member record;
  v_new_seat integer := 0;
begin
  select * into v_table from public.game_tables where id=p_table for update;
  if not found then return false; end if;
  if v_table.status <> 'open' then
    raise exception 'Из игровой партии нельзя выйти этим способом';
  end if;

  if v_table.host_telegram_id=p_player then
    update public.game_tables set status='cancelled' where id=p_table;
    delete from public.game_table_players where table_id=p_table;
  else
    delete from public.game_table_players where table_id=p_table and telegram_id=p_player;
    for v_member in
      select telegram_id,seat from public.game_table_players
      where table_id=p_table order by seat
    loop
      v_new_seat := v_new_seat + 1;
      if v_member.seat <> v_new_seat then
        update public.game_table_players
        set seat=v_new_seat
        where table_id=p_table and telegram_id=v_member.telegram_id;
      end if;
    end loop;
  end if;
  return true;
end;
$function$;
revoke all on function public.fm_leave_table(uuid,bigint) from public,anon,authenticated;
grant execute on function public.fm_leave_table(uuid,bigint) to service_role;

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

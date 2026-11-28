create table if not exists public.game_results (
  id bigserial primary key,
  table_id uuid not null references public.game_tables(id) on delete cascade,
  telegram_id bigint not null references public.players(telegram_id) on delete cascade,
  result text not null check (result in ('win','loss','draw')),
  stake_rub bigint not null,
  game_mode text not null,
  deck_size integer not null,
  players_count integer not null,
  rounds integer not null default 1,
  created_at timestamptz not null default now(),
  unique(table_id,telegram_id)
);
create index if not exists game_results_player_created_idx on public.game_results(telegram_id,created_at desc);
alter table public.game_results enable row level security;
grant select,insert on public.game_results to service_role;
grant usage,select on sequence public.game_results_id_seq to service_role;

create or replace function public.fm_save_game_state(p_table uuid,p_player bigint,p_expected_version integer,p_state jsonb,p_action text,p_payload jsonb default '{}'::jsonb)
returns integer language plpgsql security definer set search_path=public as $function$
declare v_version integer; v_next integer; v_old_state jsonb; v_table public.game_tables%rowtype; v_player jsonb; v_player_id bigint; v_loser text; v_result text;
begin
 if not exists(select 1 from public.game_table_players where table_id=p_table and telegram_id=p_player) then raise exception 'Игрок не состоит за этим столом'; end if;
 select version,state into v_version,v_old_state from public.game_sessions where table_id=p_table for update;
 if not found then raise exception 'Игровая партия не найдена'; end if;
 if v_version <> p_expected_version then raise exception 'STALE_GAME_STATE'; end if;
 v_next := v_version + 1;
 update public.game_sessions set version=v_next,state=p_state,updated_at=now() where table_id=p_table;
 insert into public.game_events(table_id,version,actor_telegram_id,action,payload) values(p_table,v_next,p_player,p_action,coalesce(p_payload,'{}'::jsonb));
 if v_old_state->>'status' <> 'completed' and p_state->>'status'='completed' then
   select * into v_table from public.game_tables where id=p_table;
   v_loser := p_state->>'loserId';
   for v_player in select value from jsonb_array_elements(coalesce(p_state->'players','[]'::jsonb)) loop
     v_player_id := (v_player->>'telegramId')::bigint;
     v_result := case when v_loser is null then 'draw' when v_player_id::text=v_loser then 'loss' else 'win' end;
     insert into public.game_results(table_id,telegram_id,result,stake_rub,game_mode,deck_size,players_count,rounds)
     values(p_table,v_player_id,v_result,v_table.stake_rub,v_table.game_mode,v_table.deck_size,
       jsonb_array_length(coalesce(p_state->'players','[]'::jsonb)),coalesce((p_state->>'round')::integer,1))
     on conflict(table_id,telegram_id) do nothing;
   end loop;
   update public.game_tables set status='completed' where id=p_table;
 end if;
 return v_next;
end;
$function$;
revoke all on function public.fm_save_game_state(uuid,bigint,integer,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.fm_save_game_state(uuid,bigint,integer,jsonb,text,jsonb) to service_role;

create or replace function public.fm_change_nickname(p_telegram_id bigint, p_nickname text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current_nickname text;
  v_balance bigint;
begin
  if p_nickname !~ '^[A-Za-z0-9]{4,8}$' then
    raise exception 'Ник должен содержать 4–8 латинских букв или цифр.';
  end if;

  select p.nickname, p.balance_rub
    into v_current_nickname, v_balance
    from public.players p
    where p.telegram_id = p_telegram_id
    for update;

  if not found then
    raise exception 'Профиль игрока не найден.';
  end if;

  if v_current_nickname is not null and v_current_nickname <> p_nickname then
    if v_balance < 50 then
      raise exception 'Для смены игрового имени нужно 50 ₽. Недостаточно средств.';
    end if;

    update public.players
      set nickname = p_nickname,
          balance_rub = balance_rub - 50,
          updated_at = now()
      where telegram_id = p_telegram_id
      returning balance_rub into v_balance;
  else
    update public.players
      set nickname = p_nickname,
          updated_at = now()
      where telegram_id = p_telegram_id
      returning balance_rub into v_balance;
  end if;

  return v_balance;
exception
  when unique_violation then
    raise exception 'Этот ник уже занят. Выбери другой.' using errcode = '23505';
end;
$$;

revoke all on function public.fm_change_nickname(bigint, text) from public, anon, authenticated;
grant execute on function public.fm_change_nickname(bigint, text) to service_role;

import { useEffect, useState } from 'react';
import { Plus, Wallet, Coins } from 'lucide-react';

export function BalanceCorner({ balanceRub, unlimitedBalance=false, demo=false, onTopUp }) {
  const [open,setOpen]=useState(false);
  const amount=unlimitedBalance?'∞ ₽':balanceRub==null?'—':`${Number(balanceRub).toLocaleString('ru-RU')} ₽`;
  return <div className="balance-corner">
    <div className="balance-corner-actions">
      <div className={`balance-pill ${open?'is-open':''}`}>
        <button type="button" className="balance-value balance-toggle" onClick={()=>setOpen(v=>!v)} aria-expanded={open}>
          <small>{demo?'DEMO · БАЛАНС':'Баланс'}</small><b>{amount}</b>
        </button>
        <button type="button" className="balance-add" onClick={()=>onTopUp('deposit')} aria-label="Пополнить баланс"><Plus size={17}/></button>
      </div>
    </div>
    {open&&<div className="balance-menu">
      <div className="currency-line"><span>{demo?'Демо-рубли':'Рубли'}</span><b>{amount}</b></div>
      {demo?<p className="demo-lock-note">Демо-баланс нельзя пополнить или вывести. Войди через Telegram, чтобы использовать свой аккаунт.</p>:<>
        <button className="menu-primary" onClick={()=>{setOpen(false);onTopUp('deposit');}}>Пополнить</button>
        <button className="payment-option" onClick={()=>{setOpen(false);onTopUp('deposit');}}><Wallet size={16}/> СБП</button>
        <button className="payment-option" onClick={()=>{setOpen(false);onTopUp('deposit');}}><Coins size={16}/> USDT</button>
      </>}
    </div>}
  </div>;
}

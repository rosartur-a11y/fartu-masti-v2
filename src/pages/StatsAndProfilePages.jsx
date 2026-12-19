import { useEffect, useRef, useState } from 'react';
import { CircleHelp, ChevronRight, Gift, Headphones, History, LoaderCircle, Settings, Trophy, Users, X } from 'lucide-react';

function PageHeading({eyebrow,title}) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div></div>;
}

export function StatsPage({demo=false,apiUrl,initData}) {
  const [data,setData]=useState(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
  useEffect(()=>{if(demo){setLoading(false);return;}let active=true;(async()=>{try{const r=await fetch(apiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'stats',initData})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось загрузить статистику');if(active)setData(d);}catch(e){if(active)setError(e.message||'Ошибка загрузки статистики');}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[]);
  const stats=demo?{wins:12,losses:5,draws:1,matches:18,winRate:67}:(data?.stats||{wins:0,losses:0,draws:0,matches:0,winRate:0});const history=demo?[]:(data?.history||[]);
  const resultLabel=result=>result==='win'?'Победа':result==='loss'?'Поражение':'Ничья';
  return <div className="page"><PageHeading eyebrow="ТВОИ РЕЗУЛЬТАТЫ" title="Статистика"/>
    <section className="stats-overview"><div className="win-ring" style={{'--win-percent':loading?'0%':`${stats.winRate}%`}}><span>{loading?'—':`${stats.winRate}%`}</span><small>Победы</small></div><div className="stats-numbers"><div><b>{loading?'—':stats.wins}</b><span>Побед</span></div><div><b>{loading?'—':stats.losses}</b><span>Поражений</span></div><div><b>{loading?'—':stats.matches}</b><span>Матчей</span></div>{stats.draws>0&&<div><b>{stats.draws}</b><span>Ничьих</span></div>}</div></section>
    <section className="section-block"><div className="section-title"><div><span className="eyebrow">ПОСЛЕДНИЕ ПАРТИИ</span><h2>История матчей</h2></div><History size={18}/></div>
      {loading?<div className="table-empty"><LoaderCircle className="spinner"/><b>Загружаем результаты</b></div>:error?<div className="table-empty"><b>Не удалось загрузить статистику</b><p>{error}</p></div>:history.length===0?<div className="table-empty"><div className="empty-mark"><Trophy size={21}/></div><b>Матчей пока нет</b><p>Здесь появятся результаты завершённых игр.</p></div>:<div className="stats-history">{history.map((item,i)=><article className="history-card" key={item.table_id||i}><div className={`history-result ${item.result}`}>{resultLabel(item.result)}</div><b>{Number(item.stake_rub).toLocaleString('ru-RU')} ₽</b><span>{item.game_mode} · {item.deck_size} карт</span><small>{new Date(item.created_at).toLocaleDateString('ru-RU')} · {item.players_count} игроков</small></article>)}</div>}
    </section>
  </div>;
}


export function ProfilePage({user,balance,unlimitedBalance=false,onSaveNickname,saving,onTopUp,demo=false}) {
  const [nickname,setNickname]=useState(user?.nickname||'');
  const [editing,setEditing]=useState(!user?.nickname);
  const [infoOpen,setInfoOpen]=useState(false);const sheetTouch=useRef(null);
  useEffect(()=>setNickname(user?.nickname||''),[user?.nickname]);
  return <div className="page"><PageHeading eyebrow="ТВОЙ АККАУНТ" title="Профиль"/>
    <section className="profile-identity"><div className="profile-avatar">{user?.photoUrl?<img src={user.photoUrl} alt=""/>:(user?.firstName||'FM').slice(0,1).toUpperCase()}</div><div><span className="eyebrow">{demo?'ГОСТЕВОЙ РЕЖИМ':'TELEGRAM'}</span><h2>{user?.nickname||user?.firstName||'Игрок'}</h2><p>{demo?'Демо-профиль · прогресс не сохраняется':'Профиль привязан к Telegram'}</p></div></section>
    <section className="profile-balance"><div><span className="eyebrow">{demo?'ДЕМО-БАЛАНС':'БАЛАНС'}</span><strong>{unlimitedBalance?'∞ ₽':balance==null?'—':`${Number(balance).toLocaleString('ru-RU')} ₽`}</strong></div><div><button className="primary-button" disabled={demo} onClick={()=>onTopUp()}>Пополнить</button><button className="secondary-button" disabled={demo} onClick={()=>onTopUp('withdraw')}>Вывести</button></div></section>{demo&&<div className="demo-banner">Ты смотришь демоверсию. Финансовые операции и игровые действия доступны после входа через Telegram.</div>}
    <section className="profile-panel"><span className="eyebrow">ИГРОВОЕ ИМЯ</span>{demo?<div className="nickname-line"><b>Гость</b><span className="muted-note">Доступно после входа</span></div>:editing?<form onSubmit={async e=>{e.preventDefault();if(await onSaveNickname(nickname))setEditing(false);}}><input value={nickname} onChange={e=>setNickname(e.target.value.replace(/[^a-zA-Z0-9]/g,'').slice(0,8))} minLength={4} maxLength={8} placeholder="4–8 латинских символов" required/><button className="primary-button" disabled={saving}>{saving?'Сохраняю…':'Сохранить'}</button></form>:<div className="nickname-line"><b>{user?.nickname}</b><button className="text-button" onClick={()=>setEditing(true)}>Изменить</button></div>}</section>
    <section className="profile-panel"><span className="eyebrow">ПРОМОКОД</span><form onSubmit={e=>{e.preventDefault();}}><input placeholder="Введи промокод" disabled={demo}/><button className="secondary-button" type="submit" disabled={demo}>Активировать</button></form></section>
    <section className="profile-panel inventory-panel"><div className="section-title"><div><span className="eyebrow">ТВОИ ПРЕДМЕТЫ</span><h2>Инвентарь</h2></div><span className="inventory-count">0 предметов</span></div><div className="inventory-empty"><Gift size={20}/><b>Пока пусто</b><p>Предметы появятся здесь после включения кейсов.</p></div></section>
    <div className="profile-links"><button onClick={()=>{}}><Users/> Приглашать друзей <ChevronRight/></button><button onClick={()=>setInfoOpen(true)}><CircleHelp/> Правила игры <ChevronRight/></button><button onClick={()=>setInfoOpen(true)}><Headphones/> Поддержка <ChevronRight/></button><button onClick={()=>setInfoOpen(true)}><Settings/> Документы и информация <ChevronRight/></button></div>
    {infoOpen&&<div className="sheet-backdrop" onClick={()=>setInfoOpen(false)}><div className="info-sheet" onClick={e=>e.stopPropagation()} onTouchStart={e=>{sheetTouch.current=e.touches[0].clientY;}} onTouchEnd={e=>{if(sheetTouch.current!==null&&e.changedTouches[0].clientY-sheetTouch.current>60)setInfoOpen(false);sheetTouch.current=null;}}><div className="sheet-handle"/><button className="sheet-close" onClick={()=>setInfoOpen(false)}><X/></button><h2>Информация</h2><p>Пользовательское соглашение</p><p>Политика конфиденциальности</p><p>Контакты и поддержка</p></div></div>}
  </div>;
}




import { useEffect, useState } from 'react';
import { Activity, ArrowDown, ArrowRight, BarChart3, ChevronRight, CircleHelp, Coins, Gift, Gamepad2, History, LockKeyhole, Plus, Settings, ShieldCheck, ShoppingBag, Spade, Trophy, Users, X, LogIn, LoaderCircle, Wallet, UserRound, Copy, Headphones } from 'lucide-react';

const API_URL = 'https://irhaiqclqemogghhylrf.supabase.co/functions/v1/telegram-api';
let telegramInitData = '';

const navItems = [
  { id: 'games', label: 'Игра', icon: Gamepad2 },
  { id: 'cases', label: 'Магазин', icon: ShoppingBag },
  { id: 'earnings', label: 'Статистика', icon: BarChart3 },
  { id: 'profile', label: 'Профиль', icon: UserRound },
];

function Brand() {
  return <div className="brand" aria-label="FARTU MASTI"><span>FARTU</span><b>MASTI</b></div>;
}

function Header({ user, balance, online, section, onProfile, onTopUp }) {
  const [balanceOpen, setBalanceOpen] = useState(false);
  useEffect(()=>setBalanceOpen(false),[section]);
  return <header className="topbar">
    <div className="brand-area"><Brand/><span className="online-count"><i/> {online == null ? "— онлайн" : `${online} онлайн`}</span></div>
    <div className="top-actions">
      <button className={`balance-pill ${balanceOpen ? 'is-open' : ''}`} onClick={()=>setBalanceOpen(v=>!v)} aria-expanded={balanceOpen}>
        <span className="balance-value"><small>Баланс</small><b>{balance == null ? '—' : `${Number(balance).toLocaleString('ru-RU')} ₽`}</b></span><ArrowDown size={14}/>
      </button>
      <button className="avatar-button" onClick={onProfile} aria-label="Открыть профиль">
        {user?.photoUrl ? <img src={user.photoUrl} alt=""/> : <span>{(user?.nickname || user?.firstName || 'FM').slice(0,1).toUpperCase()}</span>}
      </button>
    </div>
    {balanceOpen && <div className="balance-menu">
      <div className="currency-line"><span>Рубли</span><b>{balance == null ? '—' : `${Number(balance).toLocaleString('ru-RU')} ₽`}</b></div>
      <div className="currency-line"><span>Доллары</span><b>— $</b></div>
      <button className="menu-primary" onClick={()=>{setBalanceOpen(false);onTopUp();}}>Пополнить</button>
      <button className="payment-option" onClick={()=>{setBalanceOpen(false);onTopUp('СБП')}}><Wallet size={16}/> СБП</button>
      <button className="payment-option" onClick={()=>{setBalanceOpen(false);onTopUp('USDT')}}><Coins size={16}/> USDT</button>
    </div>}
  </header>;
}

function PageHeading({eyebrow, title, icon:Icon}) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div>{Icon&&<span className="heading-icon"><Icon size={20}/></span>}</div>;
}

function GamesPage({onCreate,onFind,onJoin,onJoinPrivate,tables,loading}) {
  const [mode,setMode]=useState('Подкидной');
  const [deck,setDeck]=useState(36);
  const [showAll,setShowAll]=useState(false);
  const visibleTables=showAll?tables:tables.slice(0,3);
  return <div className="page games-page">
    <section className="free-case-banner"><div><span className="eyebrow">КАЖДЫЕ 24 ЧАСА</span><h2>Бесплатный кейс</h2><p>Новая награда ждёт тебя каждый день</p></div><span className="soon-tag">СКОРО</span></section>
    <div className="game-actions">
      <button className="primary-button" onClick={()=>onCreate(mode,deck)}><Plus size={18}/> Создать стол</button>
      <button className="secondary-button" onClick={()=>onFind(mode,deck)}><Users size={18}/> Быстрый поиск</button>
    </div>
    <button className="text-button private-join-link" onClick={onJoinPrivate}>Войти по коду приватного стола <ChevronRight size={14}/></button>
    <section className="section-block">
      <div className="section-title"><div><span className="eyebrow">ИГРОВОЕ ЛОББИ</span><h2>Столы</h2></div><button className="text-button" onClick={()=>setShowAll(v=>!v)}>{showAll?'Свернуть':'Все столы'} <ArrowRight size={15}/></button></div>
      {loading?<div className="table-empty"><LoaderCircle className="spinner"/><b>Загружаем столы</b></div>:visibleTables.length===0?<div className="table-empty"><div className="empty-mark"><Spade size={22}/></div><b>Пока нет открытых столов</b><p>Создай свой стол или попробуй быстрый поиск соперника.</p></div>:<div className="tables-carousel">{visibleTables.map((table,index)=><article className="lobby-table-card" key={table.id}><div className="lobby-card-top"><span>СТОЛ #{String(table.id).slice(0,6).toUpperCase()}</span><span className="table-open-dot">ОТКРЫТ</span></div><div className="lobby-stake">{Number(table.stakeRub).toLocaleString('ru-RU')} ₽</div><div className="lobby-details"><span><Users size={13}/> {table.players}/{table.maxPlayers}</span><span>{table.deck} карт</span><span>{table.mode}</span></div><button className="secondary-button" disabled={table.players>=table.maxPlayers} onClick={()=>onJoin(table)}>Войти за стол</button></article>)}</div>}
    </section>
    <section className="section-block settings-block">
      <div className="section-title"><div><span className="eyebrow">ПАРАМЕТРЫ</span><h2>Быстрый старт</h2></div></div>
      <div className="choice-row"><span>Режим</span><div className="choice-group">{['Подкидной','Переводной'].map(v=><button key={v} className={mode===v?'active':''} onClick={()=>setMode(v)}>{v}</button>)}</div></div>
      <div className="choice-row"><span>Колода</span><div className="choice-group">{[24,36,52].map(v=><button key={v} className={deck===v?'active':''} onClick={()=>setDeck(v)}>{v}</button>)}</div></div>
    </section>
  </div>;
}
function RoomPage({table,user,onBack,onCopy,onLeave}) {
  if(!table) return null;
  const isHost=String(table.hostTelegramId)===String(user?.telegramId);
  return <div className="page room-page">
    <button className="text-button room-back" onClick={onBack}><ArrowRight size={14} style={{transform:'rotate(180deg)'}}/> К списку столов</button>
    <PageHeading eyebrow="КОМНАТА ОЖИДАНИЯ" title={`Стол #${String(table.id).slice(0,6).toUpperCase()}`} icon={Spade}/>
    <section className="room-summary">
      <div><span className="eyebrow">СТАВКА</span><strong>{Number(table.stakeRub).toLocaleString('ru-RU')} ₽</strong></div>
      <div><span className="eyebrow">РЕЖИМ</span><b>{table.mode}</b></div>
      <div><span className="eyebrow">КОЛОДА</span><b>{table.deck} карт</b></div>
      <div><span className="eyebrow">ИГРОКИ</span><b>{table.players?.length||0}/{table.maxPlayers}</b></div>
    </section>
    {table.isPrivate&&table.inviteCode&&<section className="private-code-card"><div><span className="eyebrow">КОД ПРИВАТНОГО СТОЛА</span><strong>{table.inviteCode}</strong></div><button className="secondary-button" onClick={()=>onCopy(table.inviteCode)}><Copy size={15}/> Копировать</button></section>}
    <section className="section-block">
      <div className="section-title"><div><span className="eyebrow">УЧАСТНИКИ</span><h2>За столом</h2></div><span className="room-live"><i/> Обновляется</span></div>
      <div className="room-players">{(table.players||[]).map(player=><div className="room-player" key={player.telegramId}><div className="room-player-avatar">{player.photoUrl?<img src={player.photoUrl} alt=""/>:player.nickname.slice(0,1).toUpperCase()}</div><div><b>{player.nickname}</b><small>{String(table.hostTelegramId)===String(player.telegramId)?'Создатель стола':`Место ${player.seat}`}</small></div>{String(table.hostTelegramId)===String(player.telegramId)&&<span className="host-label">ХОСТ</span>}</div>)}
        {Array.from({length:Math.max(0,table.maxPlayers-(table.players?.length||0))},(_,i)=><div className="room-player room-empty" key={`empty-${i}`}><div className="room-player-avatar"><Users size={16}/></div><div><b>Ожидание игрока</b><small>Свободное место</small></div></div>)}
      </div>
    </section>
    <div className="room-waiting"><LoaderCircle size={17} className="spinner"/><div>{(table.players?.length||0)>=table.maxPlayers?<b>Все места заняты</b>:<b>Ожидаем игроков</b>}<p>Комната обновляется автоматически. Игровой движок подключим следующим этапом.</p></div></div>
    <button className="secondary-button room-leave-button" onClick={onLeave}>{isHost?'Отменить стол':'Покинуть стол'}</button>
  </div>;
}

function StorePage() {
  const items=[{title:'Бесплатный кейс',price:'Бесплатно',desc:'Каждые 24 часа',kind:'gift'},{title:'Банковские карты',price:'399 ₽',desc:'Коллекция оформления карт',kind:'cards'},{title:'Оформление стола',price:'270 ₽',desc:'Новые игровые поверхности',kind:'table'}];
  return <div className="page"><PageHeading eyebrow="КОЛЛЕКЦИЯ FARTU MASTI" title="Магазин" icon={ShoppingBag}/><div className="store-grid">{items.map(item=><article className="store-card" key={item.kind}><div className={`store-art ${item.kind}`}>{item.kind==='gift'?<Gift/>:item.kind==='cards'?<span className="card-fan"><i/><i/><i/></span>:<div className="table-preview"/>}</div><div className="store-copy"><h3>{item.title}</h3><p>{item.desc}</p><div className="store-foot"><b>{item.price}</b><span>СКОРО</span></div></div></article>)}</div><p className="muted-note">Кейсы и покупка предметов пока отключены.</p></div>;
}

function StatsPage() {
  return <div className="page"><PageHeading eyebrow="ТВОИ РЕЗУЛЬТАТЫ" title="Статистика" icon={BarChart3}/><section className="stats-overview"><div className="win-ring"><span>—</span><small>Победы</small></div><div className="stats-numbers"><div><b>—</b><span>Побед</span></div><div><b>—</b><span>Поражений</span></div><div><b>—</b><span>Матчей</span></div></div></section><section className="section-block"><div className="section-title"><div><span className="eyebrow">ПОСЛЕДНИЕ ПАРТИИ</span><h2>История матчей</h2></div><History size={18}/></div><div className="table-empty"><div className="empty-mark"><Trophy size={21}/></div><b>Матчей пока нет</b><p>Здесь появятся результаты завершённых игр.</p></div></section></div>;
}

function ProfilePage({user,balance,onSaveNickname,saving,onTopUp}) {
  const [nickname,setNickname]=useState(user?.nickname||'');
  const [editing,setEditing]=useState(!user?.nickname);
  const [infoOpen,setInfoOpen]=useState(false);
  useEffect(()=>setNickname(user?.nickname||''),[user?.nickname]);
  return <div className="page"><PageHeading eyebrow="ТВОЙ АККАУНТ" title="Профиль" icon={UserRound}/>
    <section className="profile-identity"><div className="profile-avatar">{user?.photoUrl?<img src={user.photoUrl} alt=""/>:(user?.firstName||'FM').slice(0,1).toUpperCase()}</div><div><span className="eyebrow">TELEGRAM</span><h2>{user?.nickname||user?.firstName||'Игрок'}</h2><p>Профиль привязан к Telegram</p></div></section>
    <section className="profile-balance"><div><span className="eyebrow">БАЛАНС</span><strong>{balance==null?'—':`${Number(balance).toLocaleString('ru-RU')} ₽`}</strong></div><div><button className="primary-button" onClick={()=>onTopUp()}>Пополнить</button><button className="secondary-button" onClick={()=>onTopUp('Вывод')}>Вывести</button></div></section>
    <section className="profile-panel"><span className="eyebrow">ИГРОВОЕ ИМЯ</span>{editing?<form onSubmit={async e=>{e.preventDefault();if(await onSaveNickname(nickname))setEditing(false);}}><input value={nickname} onChange={e=>setNickname(e.target.value.replace(/[^a-zA-Z0-9]/g,'').slice(0,8))} minLength={4} maxLength={8} placeholder="4–8 латинских символов" required/><button className="primary-button" disabled={saving}>{saving?'Сохраняю…':'Сохранить'}</button></form>:<div className="nickname-line"><b>{user?.nickname}</b><button className="text-button" onClick={()=>setEditing(true)}>Изменить</button></div>}</section>
    <section className="profile-panel"><span className="eyebrow">ПРОМОКОД</span><form onSubmit={e=>{e.preventDefault();}}><input placeholder="Введи промокод"/><button className="secondary-button" type="submit">Активировать</button></form></section>
    <div className="profile-links"><button onClick={()=>{}}><Users/> Приглашать друзей <ChevronRight/></button><button onClick={()=>setInfoOpen(true)}><CircleHelp/> Правила игры <ChevronRight/></button><button onClick={()=>setInfoOpen(true)}><Headphones/> Поддержка <ChevronRight/></button><button onClick={()=>setInfoOpen(true)}><Settings/> Документы и информация <ChevronRight/></button></div>
    {infoOpen&&<div className="sheet-backdrop" onClick={()=>setInfoOpen(false)}><div className="info-sheet" onClick={e=>e.stopPropagation()}><div className="sheet-handle"/><button className="sheet-close" onClick={()=>setInfoOpen(false)}><X/></button><h2>Информация</h2><p>Пользовательское соглашение</p><p>Политика конфиденциальности</p><p>Контакты и поддержка</p></div></div>}
  </div>;
}


function PrivateJoinModal({onClose,onJoin}) {
  const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);
  return <div className="modal-backdrop" onClick={onClose}><div className="modal-card" onClick={e=>e.stopPropagation()}>
    <div className="modal-head"><div><span className="eyebrow">ПРИВАТНАЯ ИГРА</span><h2>Войти по коду</h2></div><button className="close-button" onClick={onClose}><X/></button></div>
    <p className="muted-note">Попроси у создателя стола четырёхзначный код.</p>
    <input className="modal-input private-code-input" inputMode="numeric" maxLength={4} placeholder="0000" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,4))}/>
    <button className="primary-button full" disabled={code.length!==4||busy} onClick={async()=>{setBusy(true);await onJoin(code);setBusy(false);}}>{busy?'Подключаем…':'Войти за стол'}</button>
  </div></div>;
}

function CreateTableModal({onClose,onCreate,balance}) {
  const [stake,setStake]=useState('50');const [mode,setMode]=useState('Подкидной');const [deck,setDeck]=useState(36);const [players,setPlayers]=useState(2);const [privateRoom,setPrivateRoom]=useState(false);const [code,setCode]=useState('');
  const maxPlayers=deck===24?3:deck===36?5:6;
  return <div className="modal-backdrop" onClick={onClose}><div className="modal-card" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">НОВАЯ ПАРТИЯ</span><h2>Создать стол</h2></div><button className="close-button" onClick={onClose}><X/></button></div>
    <label className="field-label">Ставка, ₽</label><input className="modal-input" type="number" min="50" step="1" max={balance??0} value={stake} onChange={e=>setStake(e.target.value)}/>
    <label className="field-label">Режим игры</label><div className="choice-group full-choice">{['Подкидной','Переводной'].map(v=><button key={v} className={mode===v?'active':''} onClick={()=>setMode(v)}>{v}</button>)}</div>
    <label className="field-label">Колода</label><div className="choice-group">{[24,36,52].map(v=><button key={v} className={deck===v?'active':''} onClick={()=>{setDeck(v);setPlayers(p=>Math.min(p,v===24?4:6));}}>{v}</button>)}</div>
    <label className="field-label">Игроков</label><div className="choice-group">{Array.from({length:maxPlayers-1},(_,i)=>i+2).map(v=><button key={v} className={players===v?'active':''} onClick={()=>setPlayers(v)}>{v}</button>)}</div>
    <button className={`private-toggle ${privateRoom?'on':''}`} onClick={()=>setPrivateRoom(v=>!v)}><span><LockKeyhole size={16}/> Приватный стол</span><i/></button>
    {privateRoom&&<input className="modal-input" inputMode="numeric" maxLength={4} placeholder="Код из 4 цифр" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,4))}/>}
    <button className="primary-button full" disabled={Number(stake)<50||Number(stake)>Number(balance??0)||(privateRoom&&code.length!==4)} onClick={()=>onCreate({stake:Number(stake),mode,deck,players,privateRoom,code})}>Создать стол</button>
  </div></div>;
}

function AuthGate({status,error,onRetry}) {
  return <div className="auth-gate"><div className="auth-brand"><Brand/></div>{status==='loading'?<><LoaderCircle className="spinner"/><h1>Входим в игру…</h1><p>Проверяем твой Telegram-аккаунт</p></>:<><h1>Открой FARTU MASTI в Telegram</h1><p>{error||'Открой Mini App кнопкой в боте @Fartumastiibot.'}</p><a className="primary-button auth-link" href="https://t.me/Fartumastiibot">Открыть Telegram <LogIn size={17}/></a><button className="retry-button" onClick={onRetry}>Проверить ещё раз</button></>}</div>;
}

export default function App() {
  const [authStatus,setAuthStatus]=useState('loading');const [authError,setAuthError]=useState('');const [user,setUser]=useState(null);const [balance,setBalance]=useState(null);
  const [active,setActive]=useState('games');const [modal,setModal]=useState(false);const [toast,setToast]=useState('');const [saving,setSaving]=useState(false);const [online,setOnline]=useState(null);const [tables,setTables]=useState([]);const [lobbyLoading,setLobbyLoading]=useState(true);const [currentRoom,setCurrentRoom]=useState(null);const [privateJoinOpen,setPrivateJoinOpen]=useState(false);
  const notify=message=>{setToast(message);window.clearTimeout(window.__fmToast);window.__fmToast=window.setTimeout(()=>setToast(''),3000);};
  const loadLobby=async()=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'lobby',initData:telegramInitData})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось загрузить столы');setOnline(Number(d.online??0));setTables(Array.isArray(d.tables)?d.tables:[]);}catch(e){console.error('Lobby refresh:',e); }finally{setLobbyLoading(false);}};
  const loadRoom=async(tableId)=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'table_details',initData:telegramInitData,tableId})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось загрузить комнату');setCurrentRoom(d.table);return d.table;}catch(e){notify(e.message||'Ошибка загрузки комнаты');return null;}};
  const authenticate=async()=>{setAuthStatus('loading');setAuthError('');try{const tg=window.Telegram?.WebApp;tg?.ready();tg?.expand();const initData=tg?.initData;telegramInitData=initData||'';if(!initData){setAuthStatus('guest');setAuthError('Не получили подписанные данные Telegram. Открой Mini App кнопкой в боте @Fartumastiibot.');return;}const response=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'auth',initData})});const data=await response.json();if(!response.ok)throw new Error(data.error||'Не удалось подтвердить Telegram-аккаунт.');setUser(data.user);setBalance(data.user.balanceRub??null);setOnline(Number(data.online??0));setAuthStatus('ready');}catch(error){setAuthStatus('guest');setAuthError(error.message||'Ошибка подключения. Попробуй ещё раз.');}};
  useEffect(()=>{authenticate();},[]);
  useEffect(()=>{if(authStatus!=='ready')return;loadLobby();const timer=window.setInterval(loadLobby,12000);return()=>window.clearInterval(timer);},[authStatus]);
  useEffect(()=>{if(authStatus!=='ready'||!currentRoom||active!=='games')return;const timer=window.setInterval(()=>loadRoom(currentRoom.id),5000);return()=>window.clearInterval(timer);},[authStatus,currentRoom?.id,active]);
  const saveNickname=async nickname=>{if(!/^[a-zA-Z0-9]{4,8}$/.test(nickname)){notify('Ник должен содержать 4–8 латинских букв или цифр.');return false;}setSaving(true);try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'nickname',initData:telegramInitData,nickname})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось сохранить ник');setUser(d.user);notify('Игровой ник сохранён');return true;}catch(e){notify(e.message);return false;}finally{setSaving(false);}};
  const changeTab=id=>{setActive(id);window.scrollTo({top:0,behavior:'smooth'});};
  const createTable=async settings=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'create_table',initData:telegramInitData,settings})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось создать стол');setModal(false);await loadLobby();await loadRoom(d.tableId);notify('Стол создан. Комната открыта.');}catch(e){notify(e.message||'Ошибка создания стола');}};
  const joinTable=async table=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'join_table',initData:telegramInitData,tableId:table.id})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось войти за стол');await loadRoom(table.id);notify('Ты присоединился к столу.');await loadLobby();}catch(e){notify(e.message||'Ошибка входа за стол');}};
  const leaveTable=async()=>{if(!currentRoom)return;try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'leave_table',initData:telegramInitData,tableId:currentRoom.id})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось покинуть стол');setCurrentRoom(null);await loadLobby();notify('Ты покинул стол.');}catch(e){notify(e.message||'Ошибка выхода со стола');}};
  const joinPrivate=async code=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'join_private',initData:telegramInitData,code})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось найти приватный стол');setPrivateJoinOpen(false);await loadRoom(d.tableId);await loadLobby();notify('Ты вошёл в приватный стол.');}catch(e){notify(e.message||'Ошибка входа по коду');}};
  const findOpponent=async(mode,deck)=>{const table=tables.find(t=>t.players<t.maxPlayers&&t.mode===mode&&Number(t.deck)===Number(deck));if(!table){notify('Подходящего свободного стола нет. Создай новый стол.');return;}await joinTable(table);};
  const topUp=method=>notify(method?method+' пока не подключён.':'Пополнение и вывод подключим после настройки платёжного провайдера.');
  if(authStatus!=='ready')return <AuthGate status={authStatus} error={authError} onRetry={authenticate}/>;
  return <div className="app-shell"><div className="app-content"><Header user={user} balance={balance} online={online} section={active} onProfile={()=>changeTab('profile')} onTopUp={topUp}/><main>
    {active==='games'&&(currentRoom?<RoomPage table={currentRoom} user={user} onLeave={leaveTable} onBack={()=>setCurrentRoom(null)} onCopy={value=>{navigator.clipboard?.writeText(value).then(()=>notify('Код скопирован')).catch(()=>notify('Не удалось скопировать код'));}}/>:<GamesPage onCreate={()=>setModal(true)} onFind={findOpponent} onJoin={joinTable} onJoinPrivate={()=>setPrivateJoinOpen(true)} tables={tables} loading={lobbyLoading}/>)}
    {active==='cases'&&<StorePage/>}{active==='earnings'&&<StatsPage/>}{active==='profile'&&<ProfilePage user={user} balance={balance} onSaveNickname={saveNickname} saving={saving} onTopUp={topUp}/>}
  </main><footer className="bottom-nav">{navItems.map(({id,label,icon:Icon})=><button key={id} onClick={()=>changeTab(id)} className={active===id?'active':''}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></button>)}</footer></div>
    {modal&&<CreateTableModal onClose={()=>setModal(false)} onCreate={createTable} balance={balance}/>} 
    {privateJoinOpen&&<PrivateJoinModal onClose={()=>setPrivateJoinOpen(false)} onJoin={joinPrivate}/>}
    {toast&&<div className="toast"><ShieldCheck size={16}/>{toast}</div>}
  </div>;
}

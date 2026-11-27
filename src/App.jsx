import { useEffect, useState } from 'react';
import {
  Activity, ArrowRight, BarChart3, Bell, Check, ChevronRight, CircleHelp,
  Coins, Crown, Gift, Gamepad2, History, LockKeyhole, Plus, Settings,
  ShieldCheck, ShoppingBag, Spade, Trophy, Users, X, LogIn, LoaderCircle
} from 'lucide-react';

const API_URL = 'https://irhaiqclqemogghhylrf.supabase.co/functions/v1/telegram-api';
let telegramInitData = '';

const navItems = [
  { id: 'games', label: 'Игры', icon: Gamepad2 },
  { id: 'cases', label: 'Кейсы', icon: ShoppingBag },
  { id: 'earnings', label: 'Заработок', icon: BarChart3 },
  { id: 'profile', label: 'Бонусы', icon: Gift },
];

function Brand() {
  return <div className="brand" aria-label="FARTU MASTI"><span className="brand-orbit brand-orbit-one" /><span className="brand-orbit brand-orbit-two" /><span className="brand-name"><b>FARTU</b><strong>MASTI</strong></span></div>;
}

function Header({ user, balance, onProfile }) {
  return <header className="topbar">
    <Brand />
    <div className="top-actions">
      <div className="balance-pill"><span className="coin"><Coins size={15}/></span><span className="balance-value">Баланс <b>{balance == null ? '—' : `${balance} ₽`}</b></span><span className="balance-add"><Plus size={16}/></span></div>
      <button className="avatar-button" onClick={onProfile} aria-label="Открыть профиль">
        {user?.photoUrl ? <img src={user.photoUrl} alt="" /> : <span className="avatar-placeholder">{(user?.nickname || user?.firstName || 'FM').slice(0,2).toUpperCase()}</span>}<i/>
      </button>
    </div>
  </header>;
}

function PlayingCard({ rank, suit, red = false, className = '' }) {
  return <div className={`playing-card ${red ? 'red' : ''} ${className}`}><span className="card-rank">{rank}</span><span className="card-suit">{suit}</span><span className="card-center">{suit}</span></div>;
}

function GameBanner({ onPlay }) {
  return <section className="game-banner"><div className="banner-glow"/><div className="banner-copy">
    <span className="eyebrow"><span className="live-dot"/> КАРТОЧНАЯ ИГРА ОНЛАЙН</span>
    <h1>ТВОЙ ХОД.<br/><em>ТВОЯ МАСТЬ.</em></h1><p>Собирай друзей за столом<br/>и докажи, кто здесь мастер.</p>
    <button className="primary-button" onClick={onPlay}>Играть <ArrowRight size={18}/></button>
  </div><div className="banner-art" aria-hidden="true"><div className="neon-ring ring-a"/><div className="neon-ring ring-b"/><div className="card-stack">
    <PlayingCard rank="A" suit="♠" className="banner-card card-back-left"/><PlayingCard rank="K" suit="♥" red className="banner-card card-back-right"/><PlayingCard rank="A" suit="♦" red className="banner-card card-front"/>
  </div><div className="banner-chip"><Spade size={18} fill="currentColor"/> ДУРАК</div></div><div className="banner-index"><span/><span/><span/></div></section>;
}

function ModeSelector({ mode, setMode, deck, setDeck }) {
  return <section className="setup-panel"><div className="section-heading"><div><span className="eyebrow">БЫСТРЫЙ СТАРТ</span><h2>Как будем играть?</h2></div><span className="online-tag"><span className="live-dot"/> Онлайн —</span></div>
    <div className="mode-switch">
      <button className={mode==='throw'?'selected':''} onClick={()=>setMode('throw')}><span className="mode-symbol">♠</span><span><b>Подкидной</b><small>Классические правила</small></span>{mode==='throw'&&<Check size={17}/>}</button>
      <button className={mode==='transfer'?'selected':''} onClick={()=>setMode('transfer')}><span className="mode-symbol diamond">♦</span><span><b>Переводной</b><small>Переводи атаку дальше</small></span>{mode==='transfer'&&<Check size={17}/>}</button>
    </div><div className="deck-row"><span>Колода</span><div className="deck-options">{[24,36,52].map(n=><button key={n} className={deck===n?'active':''} onClick={()=>setDeck(n)}>{n}</button>)}</div></div>
  </section>;
}

function GamesPage({ onCreate, onFind }) {
  const [mode,setMode]=useState('throw'); const [deck,setDeck]=useState(36);
  return <><GameBanner onPlay={()=>onFind(mode,deck)}/><ModeSelector mode={mode} setMode={setMode} deck={deck} setDeck={setDeck}/>
    <div className="action-grid"><button className="action-card" onClick={()=>onCreate(mode,deck)}><span className="action-icon"><Plus size={22}/></span><span><b>Создать стол</b><small>Настрой свою игру</small></span><ChevronRight size={18}/></button>
    <button className="action-card" onClick={()=>onFind(mode,deck)}><span className="action-icon"><Users size={21}/></span><span><b>Найти соперника</b><small>Быстрый поиск игры</small></span><ChevronRight size={18}/></button></div>
    <section className="status-strip"><div className="status-icon"><Activity size={18}/></div><div><b>Игровое сообщество</b><small>Счётчик онлайна подключим к игровому серверу</small></div><span className="status-arrow"><ArrowRight size={17}/></span></section>
  </>;
}

const cases=[{name:'Стартовый',rarity:'Обычный',price:'Бесплатно',tone:'case-green',symbol:'♠'},{name:'Неоновый',rarity:'Редкий',price:'Цена будет объявлена',tone:'case-violet',symbol:'♦'},{name:'Королевский',rarity:'Эпический',price:'Цена будет объявлена',tone:'case-gold',symbol:'♛'}];
function CasesPage(){const [filter,setFilter]=useState('Все');return <div className="page-section"><div className="page-title"><div><span className="eyebrow">НАГРАДЫ И КАСТОМИЗАЦИЯ</span><h1>Кейсы и магазин</h1></div><span className="title-icon"><ShoppingBag/></span></div>
  <div className="feature-case"><div className="case-orb"/><div className="case-visual"><div className="case-box"><div className="case-lock"><Spade size={24}/></div></div></div><div className="feature-copy"><span className="eyebrow">КОЛЛЕКЦИЯ FARTU MASTI</span><h2>Открой свой стиль</h2><p>Колоды, рубашки карт, игровые столы и аватары.</p></div></div>
  <div className="filter-row">{['Все','Колоды','Столы','Аватары'].map(f=><button key={f} onClick={()=>setFilter(f)} className={filter===f?'active':''}>{f}</button>)}</div>
  <div className="case-grid">{cases.map((item,i)=><article className={`case-tile ${item.tone}`} key={item.name}><div className="case-art"><div className="mini-case"><span>{item.symbol}</span></div></div><div className="case-info"><span>{item.rarity}</span><b>{item.name}</b><small>{item.price}</small></div><span className="case-number">0{i+1}</span></article>)}</div>
  <p className="muted-note">Перед открытием игрок увидит содержимое и вероятности выпадения.</p></div>;}

function EarningsPage(){return <div className="page-section"><div className="page-title"><div><span className="eyebrow">ТВОЙ ПРОГРЕСС</span><h1>Заработок</h1></div><span className="title-icon"><BarChart3/></span></div>
  <div className="earnings-hero"><div className="earnings-emblem"><Trophy size={34}/></div><div><span className="eyebrow">ИГРОВАЯ СТАТИСТИКА</span><h2>Каждая партия — твоя история</h2><p>Сыграй первые матчи, чтобы здесь появилась статистика.</p></div></div>
  <div className="stats-grid">{[['Победы','—','Матчи'],['Процент побед','—','Результат'],['Сыграно партий','—','История'],['Награды','—','Достижения']].map(([label,value,sub],i)=><div className="stat-card" key={label}><span>{label}</span><b>{value}</b><small>{[<Trophy size={14}/>,<Activity size={14}/>,<Spade size={14}/>,<Crown size={14}/>][i]} {sub}</small></div>)}</div>
  <div className="empty-history"><History size={22}/><div><b>История матчей</b><small>Здесь будут твои последние игры и результаты.</small></div><ChevronRight size={18}/></div></div>;}

function ProfilePage({user,onSaveNickname,saving}){const [nickname,setNickname]=useState(user?.nickname||'');const [editing,setEditing]=useState(!user?.nickname);useEffect(()=>setNickname(user?.nickname||''),[user?.nickname]);return <div className="page-section"><div className="page-title"><div><span className="eyebrow">ТВОЙ АККАУНТ</span><h1>Бонусы и профиль</h1></div><span className="title-icon"><Gift/></span></div>
  <div className="profile-card"><div className="profile-avatar">{user?.photoUrl?<img src={user.photoUrl} alt=""/>:(user?.firstName||'FM').slice(0,1).toUpperCase()}</div><div><span className="eyebrow">TELEGRAM ID · {user?.telegramId}</span><h2>{user?.nickname||user?.firstName||'Игрок FARTU MASTI'}</h2><p>Аккаунт автоматически привязан к Telegram.</p></div></div>
  <div className="nickname-card"><div><span className="eyebrow">ИГРОВОЕ ИМЯ</span><h3>{user?.nickname?'Твой ник':'Придумай игровой ник'}</h3></div>{editing?<form onSubmit={async e=>{e.preventDefault();const ok=await onSaveNickname(nickname);if(ok)setEditing(false);}}><input value={nickname} onChange={e=>setNickname(e.target.value)} maxLength={24} minLength={2} placeholder="Например, FartuKing" required/><button className="primary-button" disabled={saving}>{saving?'Сохраняю…':'Сохранить ник'}</button></form>:<div className="nickname-actions"><b>{user?.nickname}</b><button onClick={()=>setEditing(true)}>Изменить</button></div>}</div>
  <div className="daily-bonus"><div className="gift-art"><Gift size={36}/></div><div><span className="eyebrow">ЕЖЕДНЕВНАЯ НАГРАДА</span><h2>Заглядывай каждый день</h2><p>Ежедневные бонусы появятся после подключения игровой экономики.</p></div><span className="bonus-lock"><LockKeyhole size={17}/></span></div>
  <div className="menu-list"><button><span className="menu-icon"><Users/></span><span><b>Пригласить друзей</b><small>Играй вместе и получай награды</small></span><ChevronRight/></button><button><span className="menu-icon"><Bell/></span><span><b>Уведомления</b><small>Настройки игровых событий</small></span><ChevronRight/></button><button><span className="menu-icon"><Settings/></span><span><b>Настройки</b><small>Профиль и безопасность</small></span><ChevronRight/></button><button><span className="menu-icon"><CircleHelp/></span><span><b>Помощь</b><small>Ответы на вопросы и поддержка</small></span><ChevronRight/></button></div>
  </div>;}

function CreateTableModal({onClose,onCreate}){const [privateRoom,setPrivateRoom]=useState(false);const [entry,setEntry]=useState('Без ставки');return <div className="modal-backdrop" onClick={onClose}><div className="modal-card" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">НОВАЯ ПАРТИЯ</span><h2>Создать стол</h2></div><button onClick={onClose} className="close-button"><X/></button></div><label className="field-label">Вход в игру</label><div className="entry-options">{['Без ставки','200','500'].map(v=><button className={entry===v?'active':''} onClick={()=>setEntry(v)} key={v}>{v==='Без ставки'?v:v+' ₽'}</button>)}</div><button className={`private-toggle ${privateRoom?'on':''}`} onClick={()=>setPrivateRoom(!privateRoom)}><span><LockKeyhole size={17}/> Приватный стол</span><i/></button><p className="modal-note">Настройки стола сохранятся при подключении игрового сервера.</p><button className="primary-button full" onClick={()=>onCreate({privateRoom,entry})}>Продолжить <ArrowRight size={17}/></button></div></div>;}

function AuthGate({status,error,onRetry}){return <div className="auth-gate"><div className="auth-brand"><Brand/></div><div className="auth-mark"><Spade size={35}/></div>{status==='loading'?<><LoaderCircle className="spinner" size={24}/><h1>Входим в игру…</h1><p>Проверяем твой Telegram-аккаунт</p></>:<><h1>Открой FARTU MASTI в Telegram</h1><p>{error||'Вход работает автоматически через нашего Telegram-бота. Регистрация и пароль не нужны.'}</p><a className="primary-button auth-link" href="https://t.me/Fartumastiibot">Открыть Telegram <LogIn size={17}/></a><button className="retry-button" onClick={onRetry}>Проверить ещё раз</button></>}</div>;}

export default function App(){
  const [authStatus,setAuthStatus]=useState('loading');const [authError,setAuthError]=useState('');const [user,setUser]=useState(null);const [balance,setBalance]=useState(null);
  const [active,setActive]=useState('games');const [modal,setModal]=useState(false);const [toast,setToast]=useState('');const [saving,setSaving]=useState(false);
  const notify=message=>{setToast(message);window.clearTimeout(window.__fmToast);window.__fmToast=window.setTimeout(()=>setToast(''),3000);};
  const authenticate=async()=>{setAuthStatus('loading');setAuthError('');try{
    const tg=window.Telegram?.WebApp;tg?.ready();tg?.expand();
    const initData=tg?.initData;
    telegramInitData = initData || '';
    if(!initData){setAuthStatus('guest');setAuthError('Не получили подписанные данные Telegram. Открой Mini App кнопкой в боте @Fartumastiibot.');return;}
    const response=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'auth',initData})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||'Не удалось подтвердить Telegram-аккаунт.');
    setUser(data.user);setBalance(data.user.balanceRub??null);setAuthStatus('ready');
  }catch(error){setAuthStatus('guest');setAuthError(error.message||'Ошибка подключения. Попробуй ещё раз.');}};
  useEffect(()=>{authenticate();},[]);
  const saveNickname=async nickname=>{setSaving(true);try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'nickname',initData:telegramInitData,nickname})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось сохранить ник');setUser(d.user);notify('Игровой ник сохранён');return true;}catch(e){notify(e.message);return false;}finally{setSaving(false);}};
  const changeTab=id=>{setActive(id);window.scrollTo({top:0,behavior:'smooth'});};
  const createTable=async settings=>{setModal(false);notify('Создание стола подключим к игровому серверу.');};
  const findOpponent=async(mode,deck)=>{notify('Поиск соперника подключим к игровому серверу.');};
  if(authStatus!=='ready')return <AuthGate status={authStatus} error={authError} onRetry={authenticate}/>;
  return <div className="app-shell"><div className="ambient ambient-one"/><div className="ambient ambient-two"/><div className="app-content">
    <Header user={user} balance={balance} onProfile={()=>changeTab('profile')}/><main>
      {active==='games'&&<GamesPage onCreate={(mode,deck)=>setModal(true)} onFind={findOpponent}/>}
      {active==='cases'&&<CasesPage/>}{active==='earnings'&&<EarningsPage/>}{active==='profile'&&<ProfilePage user={user} onSaveNickname={saveNickname} saving={saving}/>}
    </main><footer className="bottom-nav">{navItems.map(({id,label,icon:Icon})=><button key={id} onClick={()=>changeTab(id)} className={active===id?'active':''}><Icon size={20} strokeWidth={2.1}/><span>{label}</span></button>)}</footer></div>
    {modal&&<CreateTableModal onClose={()=>setModal(false)} onCreate={createTable}/>}
    {toast&&<div className="toast"><ShieldCheck size={17}/>{toast}</div>}
  </div>;
}
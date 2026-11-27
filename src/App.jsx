import { useState } from 'react';
import {
  Activity, ArrowDownLeft, ArrowRight, BadgePercent, BarChart3, Bell,
  Check, ChevronRight, CircleHelp, Coins, Crown, Gift, Gamepad2,
  History, Home, LockKeyhole, Plus, Settings, ShieldCheck, ShoppingBag,
  Spade, Sparkles, Trophy, Users, Wallet, X
} from 'lucide-react';

const navItems = [
  { id: 'games', label: 'Игры', icon: Gamepad2 },
  { id: 'cases', label: 'Кейсы', icon: ShoppingBag },
  { id: 'earnings', label: 'Заработок', icon: BarChart3 },
  { id: 'profile', label: 'Бонусы', icon: Gift },
];

function Brand() {
  return (
    <div className="brand" aria-label="FARTU MASTI">
      <span className="brand-orbit brand-orbit-one" />
      <span className="brand-orbit brand-orbit-two" />
      <span className="brand-name"><b>FARTU</b><strong>MASTI</strong></span>
    </div>
  );
}

function Header({ onProfile }) {
  return (
    <header className="topbar">
      <Brand />
      <div className="top-actions">
        <button className="balance-pill" type="button" aria-label="Баланс">
          <span className="coin"><Coins size={15} /></span>
          <span className="balance-value">Баланс <b>—</b></span>
          <span className="balance-add"><Plus size={16} /></span>
        </button>
        <button className="avatar-button" onClick={onProfile} aria-label="Открыть профиль">
          <span className="avatar-placeholder">FM</span>
          <i />
        </button>
      </div>
    </header>
  );
}

function PlayingCard({ rank, suit, red = false, className = '' }) {
  return (
    <div className={`playing-card ${red ? 'red' : ''} ${className}`}>
      <span className="card-rank">{rank}</span>
      <span className="card-suit">{suit}</span>
      <span className="card-center">{suit}</span>
    </div>
  );
}

function GameBanner({ onPlay }) {
  return (
    <section className="game-banner">
      <div className="banner-glow" />
      <div className="banner-copy">
        <span className="eyebrow"><span className="live-dot" /> КАРТОЧНАЯ ИГРА ОНЛАЙН</span>
        <h1>ТВОЙ ХОД.<br /><em>ТВОЯ МАСТЬ.</em></h1>
        <p>Собирай друзей за столом<br />и докажи, кто здесь мастер.</p>
        <button className="primary-button" onClick={onPlay}>Играть <ArrowRight size={18} /></button>
      </div>
      <div className="banner-art" aria-hidden="true">
        <div className="neon-ring ring-a" />
        <div className="neon-ring ring-b" />
        <div className="card-stack">
          <PlayingCard rank="A" suit="♠" className="banner-card card-back-left" />
          <PlayingCard rank="K" suit="♥" red className="banner-card card-back-right" />
          <PlayingCard rank="A" suit="♦" red className="banner-card card-front" />
        </div>
        <div className="banner-chip"><Spade size={18} fill="currentColor" /> ДУРАК</div>
      </div>
      <div className="banner-index"><span /> <span /> <span /></div>
    </section>
  );
}

function ModeSelector({ mode, setMode, deck, setDeck }) {
  return (
    <section className="setup-panel">
      <div className="section-heading">
        <div><span className="eyebrow">БЫСТРЫЙ СТАРТ</span><h2>Как будем играть?</h2></div>
        <span className="online-tag"><span className="live-dot" /> Онлайн —</span>
      </div>
      <div className="mode-switch">
        <button className={mode === 'throw' ? 'selected' : ''} onClick={() => setMode('throw')}>
          <span className="mode-symbol">♠</span><span><b>Подкидной</b><small>Классические правила</small></span>
          {mode === 'throw' && <Check size={17} />}
        </button>
        <button className={mode === 'transfer' ? 'selected' : ''} onClick={() => setMode('transfer')}>
          <span className="mode-symbol diamond">♦</span><span><b>Переводной</b><small>Переводи атаку дальше</small></span>
          {mode === 'transfer' && <Check size={17} />}
        </button>
      </div>
      <div className="deck-row">
        <span>Колода</span>
        <div className="deck-options">
          {[24, 36, 52].map(n => <button key={n} className={deck === n ? 'active' : ''} onClick={() => setDeck(n)}>{n}</button>)}
        </div>
      </div>
    </section>
  );
}

function GamesPage({ onCreate, onFind }) {
  const [mode, setMode] = useState('throw');
  const [deck, setDeck] = useState(36);
  return (
    <>
      <GameBanner onPlay={onFind} />
      <ModeSelector mode={mode} setMode={setMode} deck={deck} setDeck={setDeck} />
      <div className="action-grid">
        <button className="action-card create-card" onClick={onCreate}>
          <span className="action-icon"><Plus size={22} /></span>
          <span><b>Создать стол</b><small>Настрой свою игру</small></span>
          <ChevronRight size={18} />
        </button>
        <button className="action-card find-card" onClick={onFind}>
          <span className="action-icon"><Users size={21} /></span>
          <span><b>Найти соперника</b><small>Быстрый поиск игры</small></span>
          <ChevronRight size={18} />
        </button>
      </div>
      <section className="status-strip">
        <div className="status-icon"><Activity size={18} /></div>
        <div><b>Игровое сообщество</b><small>Скоро здесь появится актуальный онлайн</small></div>
        <span className="status-arrow"><ArrowRight size={17} /></span>
      </section>
    </>
  );
}

const cases = [
  { name: 'Стартовый', rarity: 'Обычный', price: 'Бесплатно', tone: 'case-green', symbol: '♠' },
  { name: 'Неоновый', rarity: 'Редкий', price: 'Цена скоро', tone: 'case-violet', symbol: '♦' },
  { name: 'Королевский', rarity: 'Эпический', price: 'Цена скоро', tone: 'case-gold', symbol: '♛' },
];

function CasesPage() {
  const [filter, setFilter] = useState('Все');
  return (
    <div className="page-section">
      <div className="page-title"><div><span className="eyebrow">НАГРАДЫ И КАСТОМИЗАЦИЯ</span><h1>Кейсы и магазин</h1></div><span className="title-icon"><ShoppingBag /></span></div>
      <div className="feature-case">
        <div className="case-orb" />
        <div className="case-visual"><div className="case-box"><div className="case-lock"><Spade size={24} /></div></div></div>
        <div className="feature-copy"><span className="eyebrow">СКОРО В ИГРЕ</span><h2>Открой свой стиль</h2><p>Колоды, рубашки карт, игровые столы и аватары.</p></div>
      </div>
      <div className="filter-row">{['Все', 'Колоды', 'Столы', 'Аватары'].map(f => <button key={f} onClick={() => setFilter(f)} className={filter === f ? 'active' : ''}>{f}</button>)}</div>
      <div className="case-grid">{cases.map((item, i) => <article className={`case-tile ${item.tone}`} key={item.name}><div className="case-art"><div className="mini-case"><span>{item.symbol}</span></div></div><div className="case-info"><span>{item.rarity}</span><b>{item.name}</b><small>{item.price}</small></div><span className="case-number">0{i + 1}</span></article>)}</div>
      <p className="muted-note">Содержимое, вероятности и стоимость кейсов будут показаны до открытия.</p>
    </div>
  );
}

function EarningsPage() {
  return (
    <div className="page-section">
      <div className="page-title"><div><span className="eyebrow">ТВОЙ ПРОГРЕСС</span><h1>Заработок</h1></div><span className="title-icon"><BarChart3 /></span></div>
      <div className="earnings-hero"><div className="earnings-emblem"><Trophy size={34} /></div><div><span className="eyebrow">ИГРОВАЯ СТАТИСТИКА</span><h2>Каждая партия — твоя история</h2><p>Сыграй первые матчи, чтобы здесь появилась статистика.</p></div></div>
      <div className="stats-grid">
        <div className="stat-card"><span>Победы</span><b>—</b><small><Trophy size={14} /> Матчи</small></div>
        <div className="stat-card"><span>Процент побед</span><b>—</b><small><Activity size={14} /> Результат</small></div>
        <div className="stat-card"><span>Сыграно партий</span><b>—</b><small><Spade size={14} /> История</small></div>
        <div className="stat-card"><span>Награды</span><b>—</b><small><Crown size={14} /> Достижения</small></div>
      </div>
      <div className="empty-history"><History size={22} /><div><b>История матчей</b><small>Здесь будут твои последние игры и результаты.</small></div><ChevronRight size={18} /></div>
    </div>
  );
}

function ProfilePage() {
  return (
    <div className="page-section">
      <div className="page-title"><div><span className="eyebrow">ТВОЙ АККАУНТ</span><h1>Бонусы и профиль</h1></div><span className="title-icon"><Gift /></span></div>
      <div className="profile-card"><div className="profile-avatar">FM</div><div><span className="eyebrow">ИГРОК FARTU MASTI</span><h2>Твой профиль</h2><p>Авторизация и имя игрока подключаются отдельно.</p></div><button aria-label="Настройки"><Settings size={19} /></button></div>
      <div className="daily-bonus"><div className="gift-art"><Gift size={36} /></div><div><span className="eyebrow">ЕЖЕДНЕВНАЯ НАГРАДА</span><h2>Заглядывай каждый день</h2><p>Бонусы будут доступны после подключения аккаунта.</p></div><span className="bonus-lock"><LockKeyhole size={17} /></span></div>
      <div className="menu-list">
        <button><span className="menu-icon"><Users /></span><span><b>Пригласить друзей</b><small>Играй вместе и получай награды</small></span><ChevronRight /></button>
        <button><span className="menu-icon"><Bell /></span><span><b>Уведомления</b><small>Настройки игровых событий</small></span><ChevronRight /></button>
        <button><span className="menu-icon"><Settings /></span><span><b>Настройки</b><small>Профиль и безопасность</small></span><ChevronRight /></button>
        <button><span className="menu-icon"><CircleHelp /></span><span><b>Помощь</b><small>Ответы на вопросы и поддержка</small></span><ChevronRight /></button>
      </div>
    </div>
  );
}

function CreateTableModal({ onClose }) {
  const [privateRoom, setPrivateRoom] = useState(false);
  const [entry, setEntry] = useState('Без ставки');
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <div className="modal-head"><div><span className="eyebrow">НОВАЯ ПАРТИЯ</span><h2>Создать стол</h2></div><button onClick={onClose} className="close-button"><X /></button></div>
        <label className="field-label">Вход в игру</label>
        <div className="entry-options">{['Без ставки', '200', '500'].map(v => <button className={entry === v ? 'active' : ''} onClick={() => setEntry(v)} key={v}>{v === 'Без ставки' ? v : v + ' ₽'}</button>)}</div>
        <button className={`private-toggle ${privateRoom ? 'on' : ''}`} onClick={() => setPrivateRoom(!privateRoom)}><span><LockKeyhole size={17} /> Приватный стол</span><i /></button>
        <p className="modal-note">Создание реального игрового стола подключим к серверной логике.</p>
        <button className="primary-button full" onClick={onClose}>Понятно <ArrowRight size={17} /></button>
      </div>
    </div>
  );
}

export default function App() {
  const [active, setActive] = useState('games');
  const [modal, setModal] = useState(false);
  const [toast, setToast] = useState('');
  const notify = (message) => { setToast(message); window.clearTimeout(window.__fmToast); window.__fmToast = window.setTimeout(() => setToast(''), 2600); };
  const changeTab = (id) => { setActive(id); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  return (
    <div className="app-shell">
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <div className="app-content">
        <Header onProfile={() => changeTab('profile')} />
        <main>
          {active === 'games' && <GamesPage onCreate={() => setModal(true)} onFind={() => notify('Поиск соперника подключим к игровому серверу.')} />}
          {active === 'cases' && <CasesPage />}
          {active === 'earnings' && <EarningsPage />}
          {active === 'profile' && <ProfilePage />}
        </main>
        <footer className="bottom-nav">
          {navItems.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => changeTab(id)} className={active === id ? 'active' : ''}><Icon size={20} strokeWidth={2.1} /><span>{label}</span></button>)}
        </footer>
      </div>
      {modal && <CreateTableModal onClose={() => setModal(false)} />}
      {toast && <div className="toast"><ShieldCheck size={17} />{toast}</div>}
    </div>
  );
}
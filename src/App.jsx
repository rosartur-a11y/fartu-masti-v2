import { useState } from 'react';
import { Bell, ChevronRight, CircleHelp, Coins, Crown, Gift, Home, Menu, Plus, Search, Settings, ShoppingBag, Sparkles, Swords, Trophy, Users, Wallet } from 'lucide-react';

const modes = [
  { id: 'throw-in', title: 'Подкидной', note: 'Классические правила', icon: '🃏' },
  { id: 'transfer', title: 'Переводной', note: 'Переводи ход сопернику', icon: '⚡' },
];

export default function App() {
  const [mode, setMode] = useState('throw-in');
  const [deck, setDeck] = useState(36);
  const [tab, setTab] = useState('Главная');
  const [notice, setNotice] = useState('');

  const notify = (message) => {
    setNotice(message);
    window.clearTimeout(window.__fmNotice);
    window.__fmNotice = window.setTimeout(() => setNotice(''), 2600);
  };

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); setTab('Главная'); }}>
          <span className="brand-mark">FM</span>
          <span className="brand-copy"><b>FARTU <i>MASTI</i></b><small>ДУРАК ОНЛАЙН</small></span>
        </a>
        <div className="top-actions">
          <button className="icon-button" aria-label="Уведомления" onClick={() => notify('Уведомлений пока нет')}><Bell size={19}/></button>
          <button className="avatar-button" onClick={() => notify('Профиль появится после авторизации')}>👤</button>
        </div>
      </header>

      <main className="main-content">
        <section className="welcome-row">
          <div>
            <div className="eyebrow"><span className="live-dot"/> ИГРА НАЧИНАЕТСЯ ЗДЕСЬ</div>
            <h1>Твоя масть.<br/><span>Твои правила.</span></h1>
            <p className="welcome-sub">Заходи за стол и докажи, кто здесь главный.</p>
          </div>
          <div className="hero-token" aria-hidden="true"><div className="token-glow"/><div className="token-card">♠</div><div className="token-star">✦</div></div>
        </section>

        <section className="stats-strip">
          <div className="balance-stat">
            <div className="stat-icon gold"><Wallet size={18}/></div>
            <div><small>ТВОЙ БАЛАНС</small><strong>0 <em>₽</em></strong></div>
            <button className="add-funds" onClick={() => notify('Пополнение будет доступно после подключения платёжной системы')}><Plus size={16}/></button>
          </div>
          <div className="online-stat">
            <div className="online-avatars"><span>😎</span><span>🦊</span><span>🎭</span></div>
            <div><small>СЕЙЧАС В ИГРЕ</small><strong>— <em>игроков</em></strong></div>
          </div>
        </section>

        <section className="play-section">
          <div className="section-heading"><div><span className="section-kicker">ВЫБИРАЙ СТОЛ</span><h2>Как будем играть?</h2></div><span className="heading-spark">✦</span></div>
          <div className="mode-grid">
            {modes.map((item) => (
              <button key={item.id} className={`mode-card ${mode === item.id ? 'selected' : ''}`} onClick={() => setMode(item.id)}>
                <span className="mode-icon">{item.icon}</span>
                <span className="mode-text"><b>{item.title}</b><small>{item.note}</small></span>
                <span className="mode-check">{mode === item.id ? '✓' : ''}</span>
              </button>
            ))}
          </div>

          <div className="deck-picker">
            <div><b>Количество карт</b><small>Выбери размер колоды</small></div>
            <div className="deck-options">
              {[24, 36, 52].map((n) => <button key={n} className={deck === n ? 'active' : ''} onClick={() => setDeck(n)}>{n}</button>)}
            </div>
          </div>

          <button className="play-button" onClick={() => notify('Поиск соперника подключим на следующем этапе')}>
            <span className="play-symbol"><Swords size={23}/></span>
            <span><b>ИГРАТЬ</b><small>{mode === 'throw-in' ? 'Подкидной' : 'Переводной'} · {deck} карты</small></span>
            <ChevronRight className="play-arrow" size={23}/>
          </button>

          <div className="room-actions">
            <button onClick={() => notify('Создание комнат появится на следующем этапе')}><Plus size={17}/> Создать комнату</button>
            <button onClick={() => notify('Поиск комнат появится на следующем этапе')}><Search size={17}/> Найти комнату</button>
          </div>
        </section>

        <section className="promo-card" onClick={() => setTab('Кейсы')} role="button" tabIndex={0}>
          <div className="promo-art"><div className="gift-box"><Gift size={34}/><Sparkles className="gift-spark" size={17}/></div></div>
          <div className="promo-copy"><span>УДАЧА УЖЕ РЯДОМ</span><b>Открывай кейсы</b><small>Собирай уникальные скины и украшай игру</small></div>
          <ChevronRight size={21}/>
        </section>

        <section className="bottom-info">
          <div className="info-card"><Trophy size={18}/><span><b>Твой рейтинг</b><small>Скоро появится</small></span></div>
          <div className="info-card"><Users size={18}/><span><b>Друзья</b><small>Скоро появится</small></span></div>
        </section>
      </main>

      <nav className="bottom-nav">
        {[
          {name:'Главная', icon:Home},
          {name:'Кейсы', icon:Gift},
          {name:'Магазин', icon:ShoppingBag},
          {name:'Профиль', icon:Menu},
        ].map(({name, icon: Icon}) => <button key={name} className={tab === name ? 'active' : ''} onClick={() => { setTab(name); if(name !== 'Главная') notify(`${name}: раздел будет добавлен следующим этапом`); }}><Icon size={20}/><span>{name}</span></button>)}
      </nav>
      {notice && <div className="toast" role="status">{notice}</div>}
    </div>
  );
}
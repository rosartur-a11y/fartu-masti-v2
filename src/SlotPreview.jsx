import { useState } from 'react';
import { ArrowLeft, RotateCcw, Sparkles, Zap } from 'lucide-react';

const SYMBOLS = [
  { id: 'candy', icon: '🍬', name: 'Конфета' },
  { id: 'lollipop', icon: '🍭', name: 'Леденец' },
  { id: 'grape', icon: '🍇', name: 'Виноград' },
  { id: 'berry', icon: '🍓', name: 'Клубника' },
  { id: 'lemon', icon: '🍋', name: 'Лимон' },
  { id: 'melon', icon: '🍉', name: 'Арбуз' },
];
const MULTIPLIERS = [2, 3, 5, 10];
const BETS = [20, 50, 100, 200];

function createBoard() {
  return Array.from({ length: 30 }, (_, index) => {
    const symbol = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
    const hasMultiplier = Math.random() < 0.075;
    return {
      position: index,
      ...symbol,
      multiplier: hasMultiplier ? MULTIPLIERS[Math.floor(Math.random() * MULTIPLIERS.length)] : 0,
    };
  });
}

function calculateWin(board, bet) {
  const symbolCounts = SYMBOLS.map(symbol => ({
    id: symbol.id,
    count: board.filter(cell => cell.id === symbol.id).length,
  }));
  const bestCluster = Math.max(0, ...symbolCounts.map(item => item.count));
  if (bestCluster < 8) return { win: 0, cluster: bestCluster, multiplier: 1 };
  const baseFactor = bestCluster >= 20 ? 12 : bestCluster >= 16 ? 6 : bestCluster >= 12 ? 3 : bestCluster >= 10 ? 1.5 : 0.8;
  const multiplier = board.reduce((sum, cell) => sum + (cell.multiplier || 0), 0) || 1;
  return { win: Math.floor(bet * baseFactor * multiplier), cluster: bestCluster, multiplier };
}

export default function SlotPreview({ onBack }) {
  const [credits, setCredits] = useState(10000);
  const [bet, setBet] = useState(50);
  const [board, setBoard] = useState(createBoard);
  const [lastWin, setLastWin] = useState(0);
  const [message, setMessage] = useState('Собери 8 и более одинаковых символов');
  const [spinning, setSpinning] = useState(false);

  const spin = () => {
    if (spinning || credits < bet) return;
    setSpinning(true);
    setLastWin(0);
    setMessage('Крутим сладкие барабаны…');
    window.setTimeout(() => {
      const nextBoard = createBoard();
      const result = calculateWin(nextBoard, bet);
      setBoard(nextBoard);
      setCredits(current => current - bet + result.win);
      setLastWin(result.win);
      setMessage(result.win > 0
        ? 'КЛАСТЕР ' + result.cluster + ' · МНОЖИТЕЛЬ x' + result.multiplier
        : 'Пока без выигрыша. Попробуй ещё раз.');
      setSpinning(false);
    }, 560);
  };

  const resetDemo = () => {
    setCredits(10000);
    setLastWin(0);
    setMessage('Демо-баланс восстановлен');
    setBoard(createBoard());
  };

  return (
    <div className="page fm-slot-page">
      <div className="fm-slot-topline">
        <button type="button" className="fm-slot-back" onClick={onBack}><ArrowLeft size={17}/> Назад в игру</button>
        <span className="fm-slot-demo-pill"><i/> ТОЛЬКО ДЕМО</span>
      </div>

      <section className="fm-slot-hero">
        <div className="fm-slot-brand">FARTU MASTI <span>GAMES</span></div>
        <div className="fm-slot-kicker"><Sparkles size={13}/> ORIGINAL SLOT</div>
        <h1>СЛАДКИЙ <em>КУШ</em></h1>
        <p>Лови комбинации. Собирай множители. Забирай виртуальные призы.</p>
        <div className="fm-slot-hero-fruits" aria-hidden="true"><span>🍬</span><span>🍓</span><span>🍭</span><span>🍉</span></div>
      </section>

      <section className="fm-slot-machine" aria-label="Игровое поле демо-слота">
        <div className="fm-slot-machine-head">
          <span>СЛАДКАЯ СЕРИЯ</span>
          <span>6 × 5</span>
        </div>
        <div className={'fm-slot-grid ' + (spinning ? 'is-spinning' : '')} aria-live="polite">
          {board.map(cell => (
            <div className={'fm-slot-cell symbol-' + cell.id} key={cell.position} aria-label={cell.name}>
              <span className="fm-slot-symbol">{cell.icon}</span>
              {cell.multiplier > 0 && <span className="fm-slot-multiplier">x{cell.multiplier}</span>}
            </div>
          ))}
        </div>
        <div className={'fm-slot-result ' + (lastWin > 0 ? 'has-win' : '')} aria-live="polite">
          <span>{message}</span>
          {lastWin > 0 && <strong>+{lastWin.toLocaleString('ru-RU')} DEMO</strong>}
        </div>
      </section>

      <section className="fm-slot-controls">
        <div className="fm-slot-credit-row">
          <div><small>ДЕМО-БАЛАНС</small><strong>{credits.toLocaleString('ru-RU')} <i>DM</i></strong></div>
          <div className="fm-slot-win-total"><small>ПОСЛЕДНИЙ ВЫИГРЫШ</small><strong>{lastWin.toLocaleString('ru-RU')} DM</strong></div>
        </div>
        <div className="fm-slot-bet-row">
          <span>СТАВКА</span>
          <div className="fm-slot-bets">
            {BETS.map(value => <button type="button" key={value} className={bet === value ? 'active' : ''} onClick={() => setBet(value)} disabled={spinning}>{value}</button>)}
          </div>
        </div>
        <button type="button" className="fm-slot-spin" onClick={spin} disabled={spinning || credits < bet}>
          {spinning ? <><span className="fm-slot-spinner"/> КРУТИМ…</> : <><Zap size={18} fill="currentColor"/> КРУТИТЬ</>}
        </button>
        <button type="button" className="fm-slot-reset" onClick={resetDemo} disabled={spinning}><RotateCcw size={13}/> Сбросить демо-баланс</button>
        <p className="fm-slot-disclaimer">Предварительный просмотр. Используются только виртуальные демо-кредиты. Пополнение и вывод отключены.</p>
      </section>
    </div>
  );
}

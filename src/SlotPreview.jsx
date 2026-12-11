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
const CELLS_PER_REEL = 5;
const REEL_COUNT = 6;
const randomSymbol = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];

function createBoard() {
  return Array.from({ length: REEL_COUNT * CELLS_PER_REEL }, (_, position) => {
    const symbol = randomSymbol();
    const hasMultiplier = Math.random() < 0.055;
    return {
      position,
      ...symbol,
      multiplier: hasMultiplier ? MULTIPLIERS[Math.floor(Math.random() * MULTIPLIERS.length)] : 0,
    };
  });
}

function createReelStrips(finalBoard) {
  return Array.from({ length: REEL_COUNT }, (_, reel) => [
    ...Array.from({ length: 15 }, randomSymbol).map((symbol, i) => ({ ...symbol, position: 'blur-' + reel + '-' + i, multiplier: 0 })),
    ...finalBoard.slice(reel * CELLS_PER_REEL, (reel + 1) * CELLS_PER_REEL),
  ]);
}

function calculateWin(board, bet) {
  const counts = SYMBOLS.map(symbol => ({
    ...symbol,
    cells: board.filter(cell => cell.id === symbol.id),
  })).sort((a, b) => b.cells.length - a.cells.length);
  const best = counts[0];
  const count = best?.cells.length || 0;
  if (count < 8) return { win: 0, cluster: count, symbol: best?.icon || '', multiplier: 1, winningIds: [] };

  const payFactor = count >= 24 ? 25 : count >= 20 ? 12 : count >= 16 ? 6 : count >= 12 ? 3 : count >= 10 ? 1.5 : 0.8;
  const bombs = board.reduce((sum, cell) => sum + (cell.multiplier || 0), 0);
  const multiplier = bombs || 1;
  return {
    win: Math.floor(bet * payFactor * multiplier),
    cluster: count,
    symbol: best.icon,
    multiplier,
    winningIds: board.filter(cell => cell.id === best.id).map(cell => cell.position),
  };
}

export default function SlotPreview({ onBack }) {
  const [credits, setCredits] = useState(10000);
  const [bet, setBet] = useState(50);
  const [board, setBoard] = useState(createBoard);
  const [reelStrips, setReelStrips] = useState([]);
  const [lastWin, setLastWin] = useState(0);
  const [message, setMessage] = useState('Собери 8 и более одинаковых символов');
  const [spinning, setSpinning] = useState(false);
  const [winningIds, setWinningIds] = useState([]);
  const [spinId, setSpinId] = useState(0);

  const spin = () => {
    if (spinning || credits < bet) return;
    const nextBoard = createBoard();
    const result = calculateWin(nextBoard, bet);
    setSpinning(true);
    setLastWin(0);
    setWinningIds([]);
    setMessage('БАРАБАНЫ ВРАЩАЮТСЯ');
    setReelStrips(createReelStrips(nextBoard));
    setSpinId(value => value + 1);

    // Six columns stop one after another; the final symbols are already fixed before the spin.
    window.setTimeout(() => {
      setBoard(nextBoard);
      setReelStrips([]);
      setCredits(current => current - bet + result.win);
      setLastWin(result.win);
      setWinningIds(result.winningIds);
      setMessage(result.win > 0
        ? result.symbol + '  КЛАСТЕР ' + result.cluster + '  ·  x' + result.multiplier
        : 'Нет выигрышной комбинации. Попробуй ещё раз.');
      setSpinning(false);
    }, 3150);
  };

  const resetDemo = () => {
    if (spinning) return;
    setCredits(10000);
    setLastWin(0);
    setWinningIds([]);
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
          {spinning && reelStrips.length ? reelStrips.map((strip, reel) => (
            <div className="fm-slot-reel-window" key={'reel-' + spinId + '-' + reel}>
              <div className="fm-slot-reel-track" style={{ animationDelay: (reel * 0.13) + 's', animationDuration: (1.55 + reel * 0.13) + 's' }}>
                {strip.map(cell => (
                  <div className={'fm-slot-cell symbol-' + cell.id} key={cell.position}>
                    <span className="fm-slot-symbol">{cell.icon}</span>
                    {cell.multiplier > 0 && <span className="fm-slot-multiplier">x{cell.multiplier}</span>}
                  </div>
                ))}
              </div>
            </div>
          )) : board.reduce((columns, cell, index) => {
            const reel = Math.floor(index / CELLS_PER_REEL);
            if (!columns[reel]) columns[reel] = [];
            columns[reel].push(cell);
            return columns;
          }, []).map((column, reel) => (
            <div className="fm-slot-reel-window" key={'still-' + reel}>
              <div className="fm-slot-reel-track is-still">
                {column.map(cell => (
                  <div className={'fm-slot-cell symbol-' + cell.id + (winningIds.includes(cell.position) ? ' is-winner' : '')} key={cell.position} aria-label={cell.name}>
                    <span className="fm-slot-symbol">{cell.icon}</span>
                    {cell.multiplier > 0 && <span className="fm-slot-multiplier">x{cell.multiplier}</span>}
                  </div>
                ))}
              </div>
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
          {spinning ? <><span className="fm-slot-spinner"/> ВРАЩЕНИЕ…</> : <><Zap size={18} fill="currentColor"/> КРУТИТЬ</>}
        </button>
        <button type="button" className="fm-slot-reset" onClick={resetDemo} disabled={spinning}><RotateCcw size={13}/> Сбросить демо-баланс</button>
        <p className="fm-slot-disclaimer">Предварительный просмотр. Используются только виртуальные демо-кредиты. Пополнение и вывод отключены.</p>
      </section>
    </div>
  );
}

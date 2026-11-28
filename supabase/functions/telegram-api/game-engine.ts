export type Card = { id: string; suit: string; rank: string; power: number };
export type AttackPair = { attack: Card; defense: Card | null };
export type GamePlayer = { telegramId: string; seat: number; hand: Card[] };
export type GameState = {
  status: "playing" | "completed";
  mode: "Подкидной" | "Переводной";
  deckSize: number;
  trumpSuit: string;
  trumpCard: Card;
  drawPile: Card[];
  players: GamePlayer[];
  attackerId: string;
  defenderId: string;
  attack: AttackPair[];
  attackClosed: boolean;
  discard: Card[];
  loserId: string | null;
  round: number;
};

const SUITS = ["clubs", "diamonds", "hearts", "spades"];
const RANKS_24 = ["9", "10", "J", "Q", "K", "A"];
const RANKS_36 = ["6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const RANKS_52 = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const POWER: Record<string, number> = Object.fromEntries(RANKS_52.map((rank, index) => [rank, index + 2]));

function randomIndex(max: number): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] % max;
}
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function orderedPlayers(state: GameState): GamePlayer[] {
  return [...state.players].sort((a, b) => a.seat - b.seat);
}
function getPlayer(state: GameState, id: string): GamePlayer {
  const player = state.players.find((item) => item.telegramId === id);
  if (!player) throw new Error("Игрок не найден за этим столом.");
  return player;
}
function nextPlayerId(state: GameState, id: string): string {
  const list = orderedPlayers(state);
  const index = list.findIndex((player) => player.telegramId === id);
  for (let step = 1; step <= list.length; step++) {
    const player = list[(index + step) % list.length];
    if (player.hand.length > 0 || state.drawPile.length > 0) return player.telegramId;
  }
  return id;
}
function canBeat(card: Card, target: Card, trumpSuit: string): boolean {
  if (card.suit === target.suit) return card.power > target.power;
  return card.suit === trumpSuit && target.suit !== trumpSuit;
}
function ranksOnTable(state: GameState): Set<string> {
  const ranks = new Set<string>();
  for (const pair of state.attack) {
    ranks.add(pair.attack.rank);
    if (pair.defense) ranks.add(pair.defense.rank);
  }
  return ranks;
}
function finishIfGameOver(state: GameState): void {
  if (state.drawPile.length > 0) return;
  const alive = state.players.filter((player) => player.hand.length > 0);
  if (alive.length <= 1) {
    state.status = "completed";
    state.loserId = alive[0]?.telegramId ?? null;
  }
}
function drawToSix(state: GameState, attackerId: string, defenderId: string): void {
  const ordered = orderedPlayers(state);
  const start = ordered.findIndex((player) => player.telegramId === attackerId);
  const drawOrder: GamePlayer[] = [];
  for (let offset = 0; offset < ordered.length; offset++) {
    const player = ordered[(start + offset) % ordered.length];
    if (player.telegramId !== defenderId) drawOrder.push(player);
  }
  const defender = ordered.find((player) => player.telegramId === defenderId);
  if (defender) drawOrder.push(defender);
  for (const player of drawOrder) {
    while (player.hand.length < 6 && state.drawPile.length > 0) {
      const card = state.drawPile.shift();
      if (card) player.hand.push(card);
    }
  }
}
function completeRound(state: GameState, defenderTook: boolean): void {
  const oldAttacker = state.attackerId;
  const oldDefender = state.defenderId;
  if (defenderTook) {
    const defender = getPlayer(state, oldDefender);
    for (const pair of state.attack) {
      defender.hand.push(pair.attack);
      if (pair.defense) defender.hand.push(pair.defense);
    }
  } else {
    for (const pair of state.attack) {
      state.discard.push(pair.attack);
      if (pair.defense) state.discard.push(pair.defense);
    }
  }
  state.attack = [];
  state.attackClosed = false;
  drawToSix(state, oldAttacker, oldDefender);
  state.round += 1;
  finishIfGameOver(state);
  if (state.status === "completed") return;
  if (defenderTook) {
    state.attackerId = nextPlayerId(state, oldDefender);
    state.defenderId = nextPlayerId(state, state.attackerId);
  } else {
    state.attackerId = oldDefender;
    state.defenderId = nextPlayerId(state, oldDefender);
  }
}
export function createGameState(
  mode: string,
  deckSize: number,
  members: Array<{ telegramId: string; seat: number }>,
): GameState {
  if (!["Подкидной", "Переводной"].includes(mode)) throw new Error("Неизвестный режим игры.");
  const maxPlayers = deckSize === 24 ? 4 : 6;
  if (![24, 36, 52].includes(deckSize) || members.length < 2 || members.length > maxPlayers) {
    throw new Error("Неверное количество игроков или размер колоды.");
  }
  const ranks = deckSize === 24 ? RANKS_24 : deckSize === 36 ? RANKS_36 : RANKS_52;
  const shuffledDeck = shuffle(SUITS.flatMap((suit) => ranks.map((rank) => ({
    id: `${suit}-${rank}`, suit, rank, power: POWER[rank],
  }))));
  const trumpCard = shuffledDeck[shuffledDeck.length - 1];
  const deck = [...shuffledDeck];
  const players: GamePlayer[] = [...members].sort((a, b) => a.seat - b.seat)
    .map((member) => ({ telegramId: String(member.telegramId), seat: member.seat, hand: [] }));
  for (let cardIndex = 0; cardIndex < 6; cardIndex++) {
    for (const player of players) {
      const card = deck.shift();
      if (card) player.hand.push(card);
    }
  }
  if (!trumpCard) throw new Error("Не удалось определить козырь.");
  const trumpHolders = players
    .map((player) => ({ player, lowest: player.hand.filter((card) => card.suit === trumpCard.suit).sort((a,b)=>a.power-b.power)[0] }))
    .filter((entry) => entry.lowest)
    .sort((a,b)=>(a.lowest?.power??999)-(b.lowest?.power??999));
  const firstAttacker = trumpHolders[0]?.player ?? players[0];
  const state: GameState = {
    status: "playing", mode: mode as GameState["mode"], deckSize, trumpSuit: trumpCard.suit,
    trumpCard, drawPile: deck, players, attackerId: firstAttacker.telegramId,
    defenderId: players[(players.findIndex((player) => player.telegramId === firstAttacker.telegramId) + 1) % players.length].telegramId,
    attack: [], attackClosed: false, discard: [], loserId: null, round: 1,
  };
  return state;
}
export function applyGameAction(stateInput: GameState, actorId: string, action: string, cardId?: string): GameState {
  if (stateInput.status !== "playing") throw new Error("Партия уже завершена.");
  const state = structuredClone(stateInput);
  const actor = getPlayer(state, actorId);
  const removeCard = (): Card => {
    const index = actor.hand.findIndex((card) => card.id === cardId);
    if (index < 0) throw new Error("Эта карта не находится у тебя в руке.");
    return actor.hand.splice(index, 1)[0];
  };
  if (action === "attack" || action === "throw_in") {
    if (state.attackClosed) throw new Error("Атака уже завершена.");
    if (actor.telegramId === state.defenderId) throw new Error("Защищающийся не может подкидывать карты.");
    if (state.attack.length === 0 && actor.telegramId !== state.attackerId) throw new Error("Сейчас ход другого игрока.");
    if (state.attack.length > 0 && !ranksOnTable(state).has(actor.hand.find((card) => card.id === cardId)?.rank || "")) {
      throw new Error("Подкинуть можно только карту достоинства, уже лежащего на столе.");
    }
    const defender = getPlayer(state, state.defenderId);
    const limit = Math.min(6, defender.hand.length);
    if (state.attack.length >= limit) throw new Error("Больше карт на стол добавить нельзя.");
    const card = removeCard();
    if (state.attack.length > 0 && !ranksOnTable(state).has(card.rank)) throw new Error("Нельзя подкинуть карту такого достоинства.");
    state.attack.push({ attack: card, defense: null });
    return state;
  }
  if (action === "defend") {
    if (actor.telegramId !== state.defenderId) throw new Error("Только защищающийся может отбивать карты.");
    const target = state.attack.find((pair) => !pair.defense);
    if (!target) throw new Error("Нет карты, которую нужно отбить.");
    const selected = actor.hand.find((card) => card.id === cardId);
    if (!selected || !canBeat(selected, target.attack, state.trumpSuit)) throw new Error("Этой картой нельзя отбить атаку.");
    target.defense = removeCard();
    if (state.attackClosed && state.attack.every((pair) => pair.defense)) completeRound(state, false);
    return state;
  }
  if (action === "transfer") {
    if (state.mode !== "Переводной") throw new Error("Перевод доступен только в переводном дураке.");
    if (actor.telegramId !== state.defenderId) throw new Error("Перевести может только защищающийся.");
    if (state.attack.some((pair) => pair.defense)) throw new Error("После начала отбоя перевод уже невозможен.");
    const selected = actor.hand.find((card) => card.id === cardId);
    if (!selected || !ranksOnTable(state).has(selected.rank)) throw new Error("Для перевода нужна карта того же достоинства.");
    const nextDefenderId = nextPlayerId(state, state.defenderId);
    const nextDefender = getPlayer(state, nextDefenderId);
    if (nextDefenderId === state.defenderId || nextDefender.hand.length < state.attack.length + 1) {
      throw new Error("У следующего игрока недостаточно карт для перевода.");
    }
    state.attack.push({ attack: removeCard(), defense: null });
    state.attackerId = actor.telegramId;
    state.defenderId = nextDefenderId;
    state.attackClosed = false;
    return state;
  }
  if (action === "take") {
    if (actor.telegramId !== state.defenderId) throw new Error("Взять карты может только защищающийся.");
    completeRound(state, true);
    return state;
  }
  if (action === "finish_attack") {
    if (actor.telegramId !== state.attackerId) throw new Error("Завершить атаку может только атакующий.");
    if (state.attack.length === 0) throw new Error("Сначала нужно положить карту.");
    state.attackClosed = true;
    if (state.attack.every((pair) => pair.defense)) completeRound(state, false);
    return state;
  }
  throw new Error("Неизвестное действие игры.");
}
export function publicGameState(state: GameState, viewerId: string) {
  const own = getPlayer(state, viewerId);
  return {
    status: state.status, mode: state.mode, deckSize: state.deckSize, trumpSuit: state.trumpSuit,
    trumpCard: state.trumpCard, drawCount: state.drawPile.length, players: orderedPlayers(state).map((player) => ({
      telegramId: player.telegramId, seat: player.seat, handCount: player.hand.length,
      hand: player.telegramId === viewerId ? player.hand : undefined,
    })),
    attackerId: state.attackerId, defenderId: state.defenderId,
    attack: state.attack, attackClosed: state.attackClosed, round: state.round,
    loserId: state.loserId, yourHand: own.hand,
  };
}

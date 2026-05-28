// Длинные нарды — game logic
// Board: 24 positions indexed 0..23. Both players move in +1 direction along their track.
// White head = 0, moves 0→1→...→23→off. Home: 18..23.
// Black head = 12, moves 12→13→...→23→0→1→...→11→off. Home: 6..11.

export type Color = "w" | "b";
export type Point = { owner: Color | null; count: number };
export type Board = Point[]; // length 24

export type GameState = {
  board: Board;
  borneOff: Record<Color, number>;
  turn: Color;
  dice: number[]; // remaining dice values to use
  rolled: [number, number] | null; // last roll
  headMovedThisTurn: boolean;
  isFirstTurn: boolean;
  winner: Color | null;
};

export function initialBoard(): Board {
  const b: Board = Array.from({ length: 24 }, () => ({ owner: null, count: 0 }));
  b[0] = { owner: "w", count: 15 };
  b[12] = { owner: "b", count: 15 };
  return b;
}

export function newGame(): GameState {
  return {
    board: initialBoard(),
    borneOff: { w: 0, b: 0 },
    turn: "w",
    dice: [],
    rolled: null,
    headMovedThisTurn: false,
    isFirstTurn: true,
    winner: null,
  };
}

export const HEAD: Record<Color, number> = { w: 0, b: 12 };
export const HOME_START: Record<Color, number> = { w: 18, b: 6 };
export const HOME_END: Record<Color, number> = { w: 23, b: 11 };

// Convert "board position" to "distance along this player's track from their head"
export function trackIndex(color: Color, pos: number): number {
  // White: 0..23 directly
  // Black: starts at 12, wraps: 12→0, 13→1, ..., 23→11, 0→12, 1→13, ..., 11→23
  if (color === "w") return pos;
  return (pos - 12 + 24) % 24;
}
export function fromTrack(color: Color, track: number): number {
  if (color === "w") return track;
  return (track + 12) % 24;
}

export function allInHome(board: Board, borneOff: Record<Color, number>, color: Color): boolean {
  const total = borneOff[color];
  let inHome = 0;
  for (let p = HOME_START[color]; p !== (HOME_END[color] + 1) % 24; p = (p + 1) % 24) {
    if (board[p].owner === color) inHome += board[p].count;
    if (p === HOME_END[color]) break;
  }
  return total + inHome === 15;
}

export function destinationFor(color: Color, from: number, die: number): number | "off" | null {
  const t = trackIndex(color, from);
  const newT = t + die;
  if (newT > 23) {
    // can only bear off if all in home AND exact or overshoot from furthest
    return "off";
  }
  return fromTrack(color, newT);
}

// Returns the set of valid die values usable from `from`.
export function validMoves(state: GameState, from: number): { die: number; to: number | "off" }[] {
  const moves: { die: number; to: number | "off" }[] = [];
  const { board, turn, dice, borneOff, headMovedThisTurn, isFirstTurn, rolled } = state;
  const point = board[from];
  if (!point || point.owner !== turn || point.count === 0) return moves;

  // Head rule: only one checker may leave the head per turn,
  // except first turn with doubles 6/4/3 — then two allowed.
  if (from === HEAD[turn] && headMovedThisTurn) {
    const isDoubles = rolled && rolled[0] === rolled[1];
    const v = rolled?.[0];
    const allowsTwo = isFirstTurn && isDoubles && (v === 6 || v === 4 || v === 3);
    if (!allowsTwo) return moves;
  }

  const uniqueDice = Array.from(new Set(dice));
  for (const die of uniqueDice) {
    const dest = destinationFor(turn, from, die);
    if (dest === null) continue;
    if (dest === "off") {
      if (!allInHome(board, borneOff, turn)) continue;
      // exact bear off OR no checkers behind (further from home end)
      const t = trackIndex(turn, from);
      const overshoot = t + die - 24; // positive if overshoot
      if (overshoot < 0) {
        // exact only when t + die === 24
        if (t + die === 24) moves.push({ die, to: "off" });
      } else {
        // overshoot allowed only if no own checker further from bear-off (i.e., at lower track)
        let hasFurther = false;
        for (let p = 0; p < 24; p++) {
          if (board[p].owner === turn && trackIndex(turn, p) < t) { hasFurther = true; break; }
        }
        if (!hasFurther) moves.push({ die, to: "off" });
      }
    } else {
      const target = board[dest];
      if (target.owner && target.owner !== turn) continue; // blocked
      // Prime rule: cannot create a 6-prime that traps all opponent checkers behind it on the head
      if (createsIllegalPrime(state, from, dest)) continue;
      moves.push({ die, to: dest });
    }
  }
  return moves;
}

function createsIllegalPrime(state: GameState, from: number, to: number): boolean {
  // Simplified: simulate move, then check if turn player has 6 consecutive own points
  // AND opponent has at least one checker behind that prime with no own checker ahead.
  const sim = state.board.map(p => ({ ...p }));
  sim[from] = { ...sim[from], count: sim[from].count - 1 };
  if (sim[from].count === 0) sim[from].owner = null;
  sim[to] = sim[to].owner ? { owner: sim[to].owner, count: sim[to].count + 1 } : { owner: state.turn, count: 1 };

  const me = state.turn;
  const opp: Color = me === "w" ? "b" : "w";
  // Find all 6-in-a-row blocks of `me` along opponent's track
  for (let startT = 0; startT <= 18; startT++) {
    let ok = true;
    for (let k = 0; k < 6; k++) {
      const pos = fromTrack(opp, startT + k);
      if (sim[pos].owner !== me) { ok = false; break; }
    }
    if (!ok) continue;
    // Is there any opp checker behind (track < startT) and any opp checker ahead (track >= startT+6)?
    let oppBehind = false, oppAhead = false;
    for (let p = 0; p < 24; p++) {
      if (sim[p].owner !== opp) continue;
      const ot = trackIndex(opp, p);
      if (ot < startT) oppBehind = true;
      if (ot >= startT + 6) oppAhead = true;
    }
    // Illegal if there's no opp checker ahead AND opp has checkers behind — i.e., all trapped
    if (oppBehind && !oppAhead) return true;
  }
  return false;
}

export function rollDice(): [number, number] {
  return [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
}

export function makeMove(state: GameState, from: number, die: number, to: number | "off"): GameState {
  const board = state.board.map(p => ({ ...p }));
  board[from] = { ...board[from], count: board[from].count - 1 };
  if (board[from].count === 0) board[from].owner = null;

  const borneOff = { ...state.borneOff };
  if (to === "off") {
    borneOff[state.turn] += 1;
  } else {
    board[to] = board[to].owner
      ? { owner: board[to].owner, count: board[to].count + 1 }
      : { owner: state.turn, count: 1 };
  }

  const newDice = [...state.dice];
  newDice.splice(newDice.indexOf(die), 1);

  const winner = borneOff[state.turn] === 15 ? state.turn : null;
  const headMoved = from === HEAD[state.turn] ? true : state.headMovedThisTurn;

  return { ...state, board, borneOff, dice: newDice, headMovedThisTurn: headMoved, winner };
}

export function endTurn(state: GameState): GameState {
  return {
    ...state,
    turn: state.turn === "w" ? "b" : "w",
    dice: [],
    rolled: null,
    headMovedThisTurn: false,
    isFirstTurn: false,
  };
}

export function startRoll(state: GameState): GameState {
  const [a, b] = rollDice();
  const dice = a === b ? [a, a, a, a] : [a, b];
  return { ...state, rolled: [a, b], dice, headMovedThisTurn: false };
}

export function hasAnyMoves(state: GameState): boolean {
  for (let p = 0; p < 24; p++) {
    if (state.board[p].owner === state.turn && state.board[p].count > 0) {
      if (validMoves(state, p).length > 0) return true;
    }
  }
  return false;
}

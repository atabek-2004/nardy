import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import {
  newGame, startRoll, makeMove, endTurn, validMoves, hasAnyMoves,
  type GameState, type Color,
} from "@/lib/nardy";

export const Route = createFileRoute("/play")({
  head: () => ({
    meta: [
      { title: "Партия — Nardy" },
      { name: "description", content: "Длинные нарды, хот-сит на двоих. Бросай кубики и играй как у деда на даче." },
    ],
  }),
  component: PlayPage,
});

const COLOR_NAMES: Record<Color, string> = { w: "Белые", b: "Терракот" };

function PlayPage() {
  const [state, setState] = useState<GameState>(() => newGame());
  const [selected, setSelected] = useState<number | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [rolling, setRolling] = useState(false);

  const moves = useMemo(() => selected !== null ? validMoves(state, selected) : [], [selected, state]);
  const moveTargets = useMemo(() => new Set(moves.map(m => m.to === "off" ? "off" : String(m.to))), [moves]);

  useEffect(() => {
    if (state.winner) return;
    if (state.dice.length > 0 && !hasAnyMoves(state)) {
      setHistory(h => [`${COLOR_NAMES[state.turn]}: нет ходов`, ...h].slice(0, 5));
      setTimeout(() => setState(s => endTurn(s)), 800);
    }
  }, [state]);

  function roll() {
    if (state.winner || state.dice.length > 0) return;
    setRolling(true);
    setTimeout(() => {
      setState(s => startRoll(s));
      setRolling(false);
    }, 500);
  }

  function clickPoint(idx: number) {
    if (state.winner || state.dice.length === 0) return;
    const point = state.board[idx];

    if (selected === null) {
      if (point.owner === state.turn && validMoves(state, idx).length > 0) setSelected(idx);
      return;
    }
    if (selected === idx) { setSelected(null); return; }

    const opts = validMoves(state, selected).filter(m => m.to === idx);
    if (opts.length > 0) {
      const move = opts.sort((a, b) => a.die - b.die)[0];
      const ns = makeMove(state, selected, move.die, idx);
      setHistory(h => [`${COLOR_NAMES[state.turn]}: ${selected + 1} → ${idx + 1} (${move.die})`, ...h].slice(0, 5));
      setSelected(null);
      if (ns.winner) { setState(ns); return; }
      if (ns.dice.length === 0) setTimeout(() => setState(endTurn(ns)), 400);
      else setState(ns);
    } else if (point.owner === state.turn && validMoves(state, idx).length > 0) {
      setSelected(idx);
    } else {
      setSelected(null);
    }
  }

  function bearOff() {
    if (selected === null) return;
    const opts = validMoves(state, selected).filter(m => m.to === "off");
    if (opts.length === 0) return;
    const move = opts.sort((a, b) => a.die - b.die)[0];
    const ns = makeMove(state, selected, move.die, "off");
    setHistory(h => [`${COLOR_NAMES[state.turn]}: ${selected + 1} → дом (${move.die})`, ...h].slice(0, 5));
    setSelected(null);
    if (ns.winner) { setState(ns); return; }
    if (ns.dice.length === 0) setTimeout(() => setState(endTurn(ns)), 400);
    else setState(ns);
  }

  function resign() {
    if (!confirm("Сдаться в этой партии?")) return;
    setState({ ...state, winner: state.turn === "w" ? "b" : "w" });
  }
  function reset() { setState(newGame()); setSelected(null); setHistory([]); }

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <SiteHeader />

      <div className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8">
        {/* Turn indicator */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <PlayerBadge color="w" active={state.turn === "w" && !state.winner} borneOff={state.borneOff.w} />
            <span className="text-[color:var(--ink-soft)] text-sm font-semibold">vs</span>
            <PlayerBadge color="b" active={state.turn === "b" && !state.winner} borneOff={state.borneOff.b} />
          </div>
          <div>
            {state.winner ? (
              <div className="px-5 py-2.5 rounded-full text-sm font-bold text-white" style={{ background: "var(--burgundy)" }}>
                Победили {COLOR_NAMES[state.winner]} 🏆
              </div>
            ) : (
              <div className="px-5 py-2.5 rounded-full text-sm font-bold text-white" style={{ background: state.turn === "w" ? "var(--ink)" : "var(--burgundy)" }}>
                Ход: {COLOR_NAMES[state.turn]}
              </div>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_320px] gap-6">
          {/* Board */}
          <div className="rounded-3xl p-3 bg-white border border-[color:var(--line)] shadow-[0_8px_30px_-12px_rgba(0,0,0,0.12)]">
            <div className="rounded-2xl p-3 md:p-4" style={{ background: "var(--board-bg)" }}>
              <Board
                state={state}
                selected={selected}
                targets={moveTargets}
                onClickPoint={clickPoint}
              />
            </div>
          </div>

          {/* Side panel */}
          <aside className="space-y-5">
            <div className="card-warm">
              <h3 className="text-xs font-bold tracking-[0.18em] uppercase text-[color:var(--ink-soft)] mb-4">Кубики</h3>
              <div className="flex gap-4 justify-center min-h-[96px] items-center">
                {state.rolled ? state.rolled.map((d, i) => (
                  <Die key={i} value={d} used={diceUsed(state.dice, d, state.rolled!)} rolling={rolling} />
                )) : (
                  <span className="text-[color:var(--ink-soft)] text-sm">
                    Кубики ещё не брошены
                  </span>
                )}
              </div>
              {state.rolled && state.rolled[0] === state.rolled[1] && (
                <p className="text-center text-xs font-semibold mt-3" style={{ color: "var(--forest)" }}>
                  Дубль — играем 4 хода
                </p>
              )}
              <button
                onClick={roll}
                disabled={!!state.winner || state.dice.length > 0}
                className="btn-primary w-full mt-5 text-base"
              >
                Бросить кубики
              </button>
              {selected !== null && moves.some(m => m.to === "off") && (
                <button onClick={bearOff} className="btn-outline-gold w-full mt-3 text-sm">
                  Снять с доски
                </button>
              )}
            </div>

            <div className="card-warm">
              <h3 className="text-xs font-bold tracking-[0.18em] uppercase text-[color:var(--ink-soft)] mb-4">Последние ходы</h3>
              {history.length === 0 ? (
                <p className="text-sm text-[color:var(--ink-soft)]">Партия только началась.</p>
              ) : (
                <ul className="space-y-2 text-sm text-[color:var(--ink)] font-medium">
                  {history.map((h, i) => <li key={i}>{h}</li>)}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap gap-3 px-1 text-sm">
              <button onClick={resign} className="font-medium text-[color:var(--ink-soft)] hover:text-[color:var(--burgundy)]">Сдаться</button>
              <span className="text-[color:var(--ink-soft)]/40">·</span>
              <button onClick={reset} className="font-medium text-[color:var(--ink-soft)] hover:text-[color:var(--burgundy)]">Новая партия</button>
              <span className="text-[color:var(--ink-soft)]/40">·</span>
              <Link to="/" className="font-medium text-[color:var(--ink-soft)] hover:text-[color:var(--burgundy)]">Главное меню</Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function diceUsed(remaining: number[], value: number, rolled: [number, number]): boolean {
  if (rolled[0] === rolled[1]) {
    // doubles — show all 4 grey out as remaining shrinks, but display single value
    return false;
  }
  return remaining.indexOf(value) === -1;
}

function PlayerBadge({ color, active, borneOff }: { color: Color; active: boolean; borneOff: number }) {
  return (
    <div className={`flex items-center gap-3 pl-2 pr-4 py-2 rounded-full border transition ${active ? "bg-white border-[color:var(--burgundy)] shadow-sm" : "bg-white/60 border-[color:var(--line)]"}`}>
      <Checker color={color} small />
      <div className="leading-tight">
        <div className="text-sm font-bold text-[color:var(--ink)]">{COLOR_NAMES[color]}</div>
        <div className="text-[11px] text-[color:var(--ink-soft)] font-medium">В доме: {borneOff}/15</div>
      </div>
    </div>
  );
}

function Checker({ color, small, selected }: { color: Color; small?: boolean; selected?: boolean }) {
  const size = small ? 22 : 40;
  const isWhite = color === "w";
  return (
    <div
      className={selected ? "checker-selected" : ""}
      style={{
        width: size, height: size, borderRadius: "50%",
        background: isWhite ? "#FFFFFF" : "var(--checker-red)",
        border: isWhite ? "1.5px solid #E5E0D5" : "1.5px solid rgba(0,0,0,0.08)",
        boxShadow: isWhite
          ? "0 2px 4px rgba(0,0,0,0.08), inset 0 -2px 4px rgba(0,0,0,0.04)"
          : "0 2px 4px rgba(232,93,60,0.35), inset 0 -2px 4px rgba(0,0,0,0.12)",
        flexShrink: 0,
      }}
    />
  );
}

const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
};

function Die({ value, used, rolling }: { value: number; used: boolean; rolling: boolean }) {
  const pips = PIPS[value] || [];
  return (
    <div
      className={rolling ? "dice-rolling" : ""}
      style={{
        width: 80, height: 80,
        borderRadius: 16,
        background: "#FFFFFF",
        opacity: used ? 0.35 : 1,
        boxShadow: "0 4px 14px rgba(0,0,0,0.10), inset 0 -2px 0 rgba(0,0,0,0.04)",
        border: "1px solid var(--line)",
        padding: 12,
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gridTemplateRows: "repeat(3, 1fr)",
        gap: 4,
      }}
    >
      {Array.from({ length: 9 }).map((_, i) => {
        const r = Math.floor(i / 3);
        const c = i % 3;
        const filled = pips.some(([pr, pc]) => pr === r && pc === c);
        return (
          <div
            key={i}
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              background: filled ? "var(--ink)" : "transparent",
            }}
          />
        );
      })}
    </div>
  );
}

/* ── Board rendering ───────────────────────────── */

function Board({
  state, selected, targets, onClickPoint,
}: {
  state: GameState;
  selected: number | null;
  targets: Set<string>;
  onClickPoint: (idx: number) => void;
}) {
  const topRow = Array.from({ length: 12 }, (_, i) => 12 + i);
  const bottomRow = Array.from({ length: 12 }, (_, i) => 11 - i);

  return (
    <div className="flex flex-col gap-1 select-none">
      <div className="grid grid-cols-12 gap-1">
        {topRow.map((idx, i) => (
          <PointCell
            key={idx} idx={idx} top
            colorVariant={i % 2 === 0 ? "dark" : "green"}
            point={state.board[idx]}
            selected={selected === idx}
            target={targets.has(String(idx))}
            onClick={() => onClickPoint(idx)}
          />
        ))}
      </div>
      <div className="h-3 mx-1 rounded-full" style={{ background: "rgba(31,41,55,0.08)" }} />
      <div className="grid grid-cols-12 gap-1">
        {bottomRow.map((idx, i) => (
          <PointCell
            key={idx} idx={idx}
            colorVariant={i % 2 === 0 ? "green" : "dark"}
            point={state.board[idx]}
            selected={selected === idx}
            target={targets.has(String(idx))}
            onClick={() => onClickPoint(idx)}
          />
        ))}
      </div>
    </div>
  );
}

function PointCell({
  idx, top, colorVariant, point, selected, target, onClick,
}: {
  idx: number;
  top?: boolean;
  colorVariant: "dark" | "green";
  point: { owner: Color | null; count: number };
  selected: boolean;
  target: boolean;
  onClick: () => void;
}) {
  const baseFill = colorVariant === "dark" ? "#1F2937" : "#2BB673";
  // Target fill = emerald @ 30%; if base already emerald, brighten with yellow tint
  const targetFill = colorVariant === "green" ? "rgba(43,182,115,0.55)" : "rgba(43,182,115,0.45)";

  return (
    <button
      onClick={onClick}
      className="relative aspect-[1/3.6] min-h-[180px] md:min-h-[230px] focus:outline-none transition"
      aria-label={`Пункт ${idx + 1}`}
    >
      {/* Base triangle */}
      <div
        className="absolute inset-x-0"
        style={{
          top: top ? 0 : "auto",
          bottom: top ? "auto" : 0,
          height: "100%",
          background: target ? targetFill : baseFill,
          clipPath: top
            ? "polygon(0 0, 100% 0, 50% 100%)"
            : "polygon(50% 0, 0 100%, 100% 100%)",
          opacity: target ? 1 : 0.92,
          transition: "background 0.18s ease",
        }}
      />
      {/* Target outline */}
      {target && (
        <div
          className="absolute inset-x-0 pointer-events-none"
          style={{
            top: top ? 0 : "auto",
            bottom: top ? "auto" : 0,
            height: "100%",
            background: "rgba(43,182,115,0.25)",
            clipPath: top
              ? "polygon(0 0, 100% 0, 50% 100%)"
              : "polygon(50% 0, 0 100%, 100% 100%)",
          }}
        />
      )}
      {/* Point number */}
      <span
        className="absolute left-1/2 -translate-x-1/2 text-[10px] font-semibold text-white/55"
        style={{ [top ? "bottom" : "top"]: 4 } as React.CSSProperties}
      >
        {idx + 1}
      </span>

      {/* Checker stack */}
      <div
        className="absolute inset-x-0 flex flex-col items-center pointer-events-none"
        style={top ? { top: 8, gap: 3 } : { bottom: 8, gap: 3, flexDirection: "column-reverse" }}
      >
        {point.owner && Array.from({ length: Math.min(point.count, 5) }).map((_, i) => (
          <Checker key={i} color={point.owner!} selected={selected && i === 0} />
        ))}
        {point.count > 5 && (
          <span className="text-[11px] font-bold text-white px-2 py-0.5 rounded-full" style={{ background: "rgba(0,0,0,0.55)" }}>
            ×{point.count}
          </span>
        )}
      </div>
    </button>
  );
}

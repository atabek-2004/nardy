import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Share2, Plus, X, Users, Eye, Trophy, Send } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/family")({
  head: () => ({
    meta: [
      { title: "Семейная комната — Nardy" },
      { name: "description", content: "Создай свою семейную комнату нард. Папа, дед, брат — все за одним столом, даже на расстоянии." },
    ],
  }),
  component: FamilyPage,
});

type Player = { id: string; name: string };
type Match = { id: string; a: string; b: string; winner: string; at: number };
type Family = {
  id: string;
  name: string;
  players: Player[];
  matches: Match[];
};

const STORAGE_KEY = "nardy.family";
const STATUS_KEY = "nardy.family.statuses";

type Status = "online" | "playing" | "offline";

function loadFamily(): Family | null {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch { return null; }
}
function saveFamily(f: Family | null) {
  if (f) localStorage.setItem(STORAGE_KEY, JSON.stringify(f));
  else { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(STATUS_KEY); }
}
function uid() { return Math.random().toString(36).slice(2, 9); }

function hashName(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const AVATAR_COLORS = [
  { bg: "#E85D3C", fg: "#FFFFFF" },  // terracotta
  { bg: "#2BB673", fg: "#FFFFFF" },  // emerald
  { bg: "#FFC857", fg: "#1F2937" },  // yellow
  { bg: "#3B82F6", fg: "#FFFFFF" },  // blue
  { bg: "#8B5CF6", fg: "#FFFFFF" },  // purple
];

function avatarFor(name: string) {
  return AVATAR_COLORS[hashName(name) % AVATAR_COLORS.length];
}
function initials(name: string) {
  return name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();
}
function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-zа-я0-9]+/gi, "-").replace(/^-|-$/g, "") || "family";
}

/** Pick statuses semi-randomly: 1 "playing", 2-3 "online", rest "offline". Persisted per session. */
function assignStatuses(players: Player[]): Record<string, Status> {
  if (typeof window === "undefined") return {};
  try {
    const stored = JSON.parse(localStorage.getItem(STATUS_KEY) || "null");
    if (stored && stored.ts && Date.now() - stored.ts < 1000 * 60 * 30 && stored.ids?.join(",") === players.map(p => p.id).join(",")) {
      return stored.map;
    }
  } catch {}

  const shuffled = [...players].sort(() => Math.random() - 0.5);
  const map: Record<string, Status> = {};
  shuffled.forEach((p, i) => {
    if (i === 0 && players.length > 1) map[p.id] = "playing";
    else if (i < Math.min(4, Math.max(2, Math.ceil(players.length * 0.6)))) map[p.id] = "online";
    else map[p.id] = "offline";
  });
  try {
    localStorage.setItem(STATUS_KEY, JSON.stringify({ ts: Date.now(), ids: players.map(p => p.id), map }));
  } catch {}
  return map;
}

function FamilyPage() {
  const [family, setFamily] = useState<Family | null>(null);
  const [familyName, setFamilyName] = useState("");
  const [playerInput, setPlayerInput] = useState("");
  const [draftPlayers, setDraftPlayers] = useState<string[]>([""]);
  const [statuses, setStatuses] = useState<Record<string, Status>>({});

  useEffect(() => {
    const f = loadFamily();
    setFamily(f);
    if (f) setStatuses(assignStatuses(f.players));
  }, []);

  function createFamily() {
    const clean = draftPlayers.map(p => p.trim()).filter(Boolean);
    if (!familyName.trim() || clean.length < 2) {
      toast.error("Нужно имя семьи и хотя бы 2 игрока");
      return;
    }
    const f: Family = {
      id: uid(),
      name: familyName.trim(),
      players: clean.slice(0, 8).map(n => ({ id: uid(), name: n })),
      matches: [],
    };
    saveFamily(f); setFamily(f); setStatuses(assignStatuses(f.players));
    toast.success("Комната создана 🎉");
  }
  function addPlayer() {
    if (!family || !playerInput.trim() || family.players.length >= 8) return;
    const f = { ...family, players: [...family.players, { id: uid(), name: playerInput.trim() }] };
    saveFamily(f); setFamily(f); setPlayerInput("");
    setStatuses(assignStatuses(f.players));
  }
  function resetFamily() {
    if (!confirm("Удалить семейную комнату?")) return;
    saveFamily(null); setFamily(null); setStatuses({});
    setFamilyName(""); setDraftPlayers([""]);
  }

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <SiteHeader />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 md:py-14">
        {!family && (
          <CreateFamilyForm
            familyName={familyName}
            setFamilyName={setFamilyName}
            draftPlayers={draftPlayers}
            setDraftPlayers={setDraftPlayers}
            onCreate={createFamily}
          />
        )}

        {family && (
          <Lobby
            family={family}
            statuses={statuses}
            playerInput={playerInput}
            setPlayerInput={setPlayerInput}
            addPlayer={addPlayer}
            onReset={resetFamily}
          />
        )}
      </div>
    </div>
  );
}

/* ───────────────────────────── Create form ─────────────────────────── */

function CreateFamilyForm({
  familyName, setFamilyName, draftPlayers, setDraftPlayers, onCreate,
}: {
  familyName: string;
  setFamilyName: (s: string) => void;
  draftPlayers: string[];
  setDraftPlayers: (p: string[]) => void;
  onCreate: () => void;
}) {
  return (
    <>
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-5" style={{ background: "rgba(232,93,60,0.12)", color: "var(--burgundy)" }}>
          <Users size={26} strokeWidth={2.2} />
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-[color:var(--ink)] mb-3">
          Семейная комната
        </h1>
        <p className="text-[color:var(--ink-soft)] max-w-xl mx-auto text-lg">
          Папа, дед, брат, племянник — все за одним столом. Создай комнату и пригласи семью.
        </p>
      </div>

      <div className="card-warm max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold tracking-tight mb-6">Новая комната</h2>

        <label className="block text-sm font-semibold mb-2 text-[color:var(--ink)]">Название семьи</label>
        <input
          value={familyName}
          onChange={e => setFamilyName(e.target.value)}
          placeholder="Семья Ахметовых"
          className="input-modern mb-6"
        />

        <label className="block text-sm font-semibold mb-2 text-[color:var(--ink)]">Имена игроков (от 2 до 8)</label>
        <div className="space-y-2 mb-3">
          {draftPlayers.map((p, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={p}
                onChange={e => setDraftPlayers(draftPlayers.map((x, j) => j === i ? e.target.value : x))}
                placeholder={`Игрок ${i + 1}`}
                className="input-modern flex-1"
              />
              {draftPlayers.length > 1 && (
                <button
                  onClick={() => setDraftPlayers(draftPlayers.filter((_, j) => j !== i))}
                  className="w-12 h-12 rounded-xl border border-[color:var(--line)] text-[color:var(--ink-soft)] hover:text-[color:var(--burgundy)] hover:border-[color:var(--burgundy)] transition flex items-center justify-center"
                  aria-label="Удалить"
                >
                  <X size={18} />
                </button>
              )}
            </div>
          ))}
        </div>
        {draftPlayers.length < 8 && (
          <button
            onClick={() => setDraftPlayers([...draftPlayers, ""])}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[color:var(--burgundy)] hover:text-[color:var(--burgundy-hover)] mb-7"
          >
            <Plus size={16} /> Добавить игрока
          </button>
        )}

        <button onClick={onCreate} className="btn-primary w-full">Создать комнату</button>
      </div>
    </>
  );
}

/* ───────────────────────────── Lobby ─────────────────────────── */

function Lobby({
  family, statuses, playerInput, setPlayerInput, addPlayer, onReset,
}: {
  family: Family;
  statuses: Record<string, Status>;
  playerInput: string;
  setPlayerInput: (s: string) => void;
  addPlayer: () => void;
  onReset: () => void;
}) {
  const onlineCount = Object.values(statuses).filter(s => s === "online" || s === "playing").length;

  function shareRoom() {
    const url = `nardy.app/r/${slugify(family.name)}-${family.id}`;
    try { navigator.clipboard.writeText(url); } catch {}
    toast.success("Ссылка скопирована", { description: url });
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold tracking-[0.18em] uppercase text-[color:var(--ink-soft)]">Лобби семьи</span>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[color:var(--ink)] mt-1.5">
            {family.name}
          </h1>
          <p className="text-[color:var(--ink-soft)] font-medium mt-2 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="relative inline-flex w-2 h-2">
                <span className="absolute inset-0 rounded-full bg-[color:var(--forest)] opacity-60 animate-ping" />
                <span className="relative inline-block w-2 h-2 rounded-full bg-[color:var(--forest)]" />
              </span>
              {family.players.length} игрок{plural(family.players.length, "", "а", "ов")}
            </span>
            <span className="text-[color:var(--ink-soft)]/40">·</span>
            <span>{onlineCount} в сети</span>
          </p>
        </div>
        <button onClick={shareRoom} className="btn-primary !min-h-[44px] !py-2 !px-5 gap-2">
          <Share2 size={16} /> Поделиться комнатой
        </button>
      </div>

      {/* Players grid */}
      <section>
        <SectionTitle>Игроки</SectionTitle>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {family.players.map(p => (
            <PlayerCard key={p.id} player={p} status={statuses[p.id] || "offline"} family={family} />
          ))}
          {family.players.length < 8 && (
            <AddPlayerCard value={playerInput} setValue={setPlayerInput} onAdd={addPlayer} />
          )}
        </div>
      </section>

      <ActiveGames family={family} statuses={statuses} />

      <MatchFeed family={family} />

      <Leaderboard family={family} />

      <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
        <Link to="/play" className="btn-primary">Начать партию</Link>
        <button onClick={onReset} className="text-sm font-medium text-[color:var(--ink-soft)] hover:text-[color:var(--burgundy)] underline underline-offset-4">
          Удалить комнату
        </button>
      </div>
    </div>
  );
}

function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between mb-4">
      <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[color:var(--ink)]">{children}</h2>
      {action}
    </div>
  );
}

function plural(n: number, a: string, b: string, c: string) {
  const mod10 = n % 10, mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return a;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return b;
  return c;
}

/* ───────────────────────────── Player card ─────────────────────────── */

function Avatar({ name, size = 80 }: { name: string; size?: number }) {
  const { bg, fg } = avatarFor(name);
  return (
    <div
      className="rounded-full flex items-center justify-center font-extrabold flex-shrink-0"
      style={{
        width: size, height: size, background: bg, color: fg,
        fontSize: size * 0.36,
        boxShadow: "0 4px 14px rgba(0,0,0,0.10), inset 0 -2px 4px rgba(0,0,0,0.08)",
        letterSpacing: "-0.02em",
      }}
    >
      {initials(name)}
    </div>
  );
}

function StatusPill({ status }: { status: Status }) {
  if (status === "online") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
        style={{ background: "rgba(43,182,115,0.14)", color: "#1A7A4A" }}>
        <span className="relative inline-flex w-1.5 h-1.5">
          <span className="absolute inset-0 rounded-full bg-[color:var(--forest)] opacity-70 animate-ping" />
          <span className="relative inline-block w-1.5 h-1.5 rounded-full bg-[color:var(--forest)]" />
        </span>
        В сети
      </span>
    );
  }
  if (status === "playing") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
        style={{ background: "rgba(255,200,87,0.35)", color: "#7A5A10" }}>
        🎲 Играет
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: "rgba(31,41,55,0.07)", color: "#6B7280" }}>
      💤 Не в сети
    </span>
  );
}

function PlayerCard({ player, status, family }: { player: Player; status: Status; family: Family }) {
  const wins = family.matches.filter(m => m.winner === player.id).length;
  const losses = family.matches.filter(m => (m.a === player.id || m.b === player.id) && m.winner !== player.id).length;

  function invite() {
    toast.success(`Приглашение отправлено ${player.name} 🎲`);
  }

  return (
    <div className="group relative bg-white border border-[color:var(--line)] rounded-2xl p-5 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_30px_-12px_rgba(0,0,0,0.16)]">
      <div className="flex justify-center mb-3">
        <Avatar name={player.name} />
      </div>
      <div className="font-bold text-[17px] tracking-tight text-[color:var(--ink)] truncate">{player.name}</div>
      <div className="mt-2 flex justify-center">
        <StatusPill status={status} />
      </div>
      <div className="mt-3 text-xs font-semibold text-[color:var(--ink-soft)]">
        W: <span className="text-[color:var(--forest)]">{wins}</span>
        <span className="mx-1.5 text-[color:var(--ink-soft)]/40">·</span>
        L: <span className="text-[color:var(--ink)]">{losses}</span>
      </div>
      <div className="mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={invite}
          disabled={status === "offline"}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-white disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: "var(--burgundy)" }}
        >
          <Send size={12} /> Пригласить
        </button>
      </div>
    </div>
  );
}

function AddPlayerCard({ value, setValue, onAdd }: { value: string; setValue: (s: string) => void; onAdd: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border-2 border-dashed border-[color:var(--line)] p-5 flex flex-col items-center justify-center text-center min-h-[230px] hover:border-[color:var(--burgundy)] transition-colors">
      {!open ? (
        <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-3 text-[color:var(--ink-soft)] hover:text-[color:var(--burgundy)] transition">
          <span className="w-16 h-16 rounded-full bg-[color:var(--bg)] border border-[color:var(--line)] flex items-center justify-center">
            <Plus size={28} strokeWidth={2.2} />
          </span>
          <span className="font-bold text-sm">Добавить игрока</span>
        </button>
      ) : (
        <div className="w-full space-y-2">
          <input
            autoFocus
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") { onAdd(); setOpen(false); } if (e.key === "Escape") setOpen(false); }}
            placeholder="Имя"
            className="input-modern !h-11 text-sm"
          />
          <button
            onClick={() => { onAdd(); setOpen(false); }}
            className="btn-primary w-full !min-h-[40px] !py-2 text-sm"
          >
            Добавить
          </button>
          <button onClick={() => setOpen(false)} className="w-full text-xs text-[color:var(--ink-soft)] font-medium py-1">
            Отмена
          </button>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────── Active games ─────────────────────────── */

function ActiveGames({ family, statuses }: { family: Family; statuses: Record<string, Status> }) {
  // Build 1-2 fake active games using random players
  const fake = useMemo(() => {
    const playing = family.players.filter(p => statuses[p.id] === "playing" || statuses[p.id] === "online");
    if (playing.length < 2) return [];
    const seed = hashName(family.id);
    const a = playing[seed % playing.length];
    const b = playing[(seed + 1) % playing.length];
    if (a.id === b.id) return [];
    return [
      { a, b, moves: 12 + (seed % 18), startedMinAgo: 3 + (seed % 9) },
    ];
  }, [family, statuses]);

  return (
    <section>
      <SectionTitle>Активные партии</SectionTitle>
      {fake.length === 0 ? (
        <div className="card-warm text-center py-10">
          <div className="text-4xl mb-3">🎲</div>
          <p className="text-[color:var(--ink-soft)] font-medium">Никто пока не играет. Начни первую партию!</p>
          <Link to="/play" className="btn-primary mt-5 inline-flex">Открыть стол</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {fake.map((g, i) => (
            <div key={i} className="bg-white border border-[color:var(--line)] rounded-2xl p-4 flex items-center gap-4 hover:border-[color:var(--burgundy)]/40 transition">
              <div className="flex items-center -space-x-3">
                <Avatar name={g.a.name} size={44} />
                <Avatar name={g.b.name} size={44} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-[color:var(--ink)] truncate">
                  {g.a.name} <span className="text-[color:var(--ink-soft)] font-medium">vs</span> {g.b.name}
                </div>
                <div className="text-xs text-[color:var(--ink-soft)] font-medium mt-0.5 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[color:var(--forest)] animate-pulse" />
                    в игре
                  </span>
                  <span>·</span>
                  <span>{g.moves} ходов</span>
                  <span>·</span>
                  <span>началась {g.startedMinAgo} мин назад</span>
                </div>
              </div>
              <button
                onClick={() => toast("Наблюдение скоро будет 👀")}
                className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-[color:var(--burgundy)] hover:text-[color:var(--burgundy-hover)]"
              >
                <Eye size={15} /> Наблюдать
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ───────────────────────────── Match feed ─────────────────────────── */

function MatchFeed({ family }: { family: Family }) {
  const items = useMemo(() => {
    if (family.matches.length > 0) {
      return family.matches.slice(0, 5).map(m => {
        const aName = family.players.find(p => p.id === m.a)?.name || "—";
        const bName = family.players.find(p => p.id === m.b)?.name || "—";
        const wName = family.players.find(p => p.id === m.winner)?.name || "—";
        const loserName = wName === aName ? bName : aName;
        return { winner: wName, loser: loserName, at: m.at };
      });
    }
    // Synthesize 4 fake recent matches from real player names
    if (family.players.length < 2) return [];
    const seed = hashName(family.id + "feed");
    const out: { winner: string; loser: string; at: number }[] = [];
    const now = Date.now();
    for (let i = 0; i < 4; i++) {
      const a = family.players[(seed + i * 3) % family.players.length];
      const b = family.players[(seed + i * 5 + 1) % family.players.length];
      if (a.id === b.id) continue;
      const winner = i % 2 === 0 ? a : b;
      const loser = winner.id === a.id ? b : a;
      out.push({
        winner: winner.name,
        loser: loser.name,
        at: now - (i + 1) * 1000 * 60 * 60 * (6 + (seed % 9)),
      });
    }
    return out;
  }, [family]);

  if (items.length === 0) return null;

  return (
    <section>
      <SectionTitle>Лента партий</SectionTitle>
      <div className="bg-white border border-[color:var(--line)] rounded-2xl overflow-hidden">
        <ul className="divide-y divide-[color:var(--line)]">
          {items.map((m, i) => (
            <li key={i} className="flex items-center gap-3 px-4 sm:px-5 py-3.5">
              <Avatar name={m.winner} size={36} />
              <div className="flex-1 min-w-0 text-sm">
                <span className="font-bold text-[color:var(--ink)]">{m.winner}</span>
                <span className="text-[color:var(--ink-soft)] font-medium"> победил{" "}</span>
                <span className="font-bold text-[color:var(--ink)]">{m.loser}</span>
                <span className="text-[color:var(--ink-soft)] font-medium"> · {relativeTime(m.at)} 🏆</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const h = Math.floor(diff / (1000 * 60 * 60));
  if (h < 1) return "только что";
  if (h < 24) return `${h} ч назад`;
  const d = Math.floor(h / 24);
  if (d === 1) return "вчера";
  if (d < 7) return `${d} дн назад`;
  const w = Math.floor(d / 7);
  return `${w} нед назад`;
}

/* ───────────────────────────── Leaderboard ─────────────────────────── */

function Leaderboard({ family }: { family: Family }) {
  const stats = family.players.map(p => {
    const wins = family.matches.filter(m => m.winner === p.id).length;
    const total = family.matches.filter(m => m.a === p.id || m.b === p.id).length;
    return { ...p, wins, losses: total - wins, total };
  }).sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name));

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <section>
      <SectionTitle action={
        <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-[color:var(--ink-soft)]">
          <Trophy size={14} /> Сезон 1
        </span>
      }>
        Чемпионат семьи
      </SectionTitle>
      <div className="bg-white border border-[color:var(--line)] rounded-2xl overflow-hidden">
        <ul className="divide-y divide-[color:var(--line)]">
          {stats.map((s, i) => (
            <li
              key={s.id}
              className="flex items-center gap-3 px-4 sm:px-5 py-3.5"
              style={i < 3 ? { background: ["rgba(255,200,87,0.10)", "rgba(31,41,55,0.04)", "rgba(232,93,60,0.06)"][i] } : undefined}
            >
              <span className="w-8 text-center text-lg">
                {medals[i] || <span className="text-[color:var(--ink-soft)] text-sm font-bold">{i + 1}</span>}
              </span>
              <Avatar name={s.name} size={36} />
              <div className="flex-1 min-w-0 font-bold text-[color:var(--ink)] truncate">{s.name}</div>
              <div className="hidden sm:flex items-center gap-4 text-xs font-semibold text-[color:var(--ink-soft)]">
                <span>Партий <span className="text-[color:var(--ink)]">{s.total}</span></span>
                <span>L <span className="text-[color:var(--ink)]">{s.losses}</span></span>
              </div>
              <div className="px-3 py-1.5 rounded-full text-sm font-extrabold" style={{ background: "rgba(43,182,115,0.14)", color: "#1A7A4A", minWidth: 56, textAlign: "center" }}>
                {s.wins}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

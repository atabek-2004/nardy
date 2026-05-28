import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, Dice5, Heart } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nardy — Сыграй партию. Позвони деду." },
      { name: "description", content: "Цифровые длинные нарды с душой Центральной Азии. Семейные комнаты, хот-сит на двоих, тёплый интерьер вместо казино." },
      { property: "og:title", content: "Nardy — Нарды, которые помнят дом" },
      { property: "og:description", content: "Сыграй партию с другом. Или с дедом. Как раньше, только онлайн." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <SiteHeader />

      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-6 pt-20 pb-24 md:pt-28 md:pb-32 overflow-hidden">
        {/* Decorative geometric shapes — minimal & modern */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute top-12 -left-12 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(255,200,87,0.35), transparent 70%)" }} />
          <div className="absolute -top-8 right-0 w-80 h-80 rounded-full" style={{ background: "radial-gradient(circle, rgba(43,182,115,0.22), transparent 70%)" }} />
          <div className="absolute bottom-0 left-1/3 w-64 h-64 rounded-full" style={{ background: "radial-gradient(circle, rgba(232,93,60,0.16), transparent 70%)" }} />
        </div>

        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[color:var(--line)] text-xs font-semibold text-[color:var(--ink-soft)] tracking-wide">
            <span className="w-1.5 h-1.5 rounded-full bg-[color:var(--burgundy)]" />
            Длинные нарды · хот-сит
          </span>

          <h1 className="mt-7 text-[44px] sm:text-6xl md:text-7xl font-extrabold leading-[1.02] text-[color:var(--ink)] tracking-tight">
            Нарды, которые<br />
            <span className="text-[color:var(--burgundy)]">помнят дом</span>
          </h1>

          <p className="mt-7 text-lg md:text-xl text-[color:var(--ink-soft)] max-w-xl mx-auto leading-relaxed">
            Сыграй партию с другом. Или с дедом.<br />
            Как раньше, только онлайн.
          </p>

          <div className="mt-9 flex flex-wrap gap-3 justify-center">
            <Link to="/play" className="btn-primary text-base">Начать партию</Link>
            <Link to="/family" className="btn-outline-gold text-base">Создать семейную комнату</Link>
          </div>

          <p className="mt-7 text-sm text-[color:var(--ink-soft)]">
            «Сыграй партию. Позвони деду.»
          </p>
        </div>

        {/* Decorative board preview */}
        <div className="mt-16 mx-auto max-w-3xl">
          <div className="rounded-3xl p-3 bg-white border border-[color:var(--line)] shadow-[0_20px_60px_-20px_rgba(0,0,0,0.12)]">
            <div className="rounded-2xl p-6 flex items-center justify-center" style={{ background: "var(--board-bg)" }}>
              <BoardPreview />
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-white border-y border-[color:var(--line)]">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
          <h2 className="text-center text-3xl md:text-4xl font-extrabold tracking-tight text-[color:var(--ink)] mb-3">
            Три вещи, сделанные правильно
          </h2>
          <p className="text-center text-[color:var(--ink-soft)] max-w-xl mx-auto mb-14">
            Тёплый интерфейс, настоящие правила и место для всей семьи.
          </p>

          <div className="grid md:grid-cols-3 gap-5">
            <FeatureCard
              icon={<Users size={22} strokeWidth={2.2} />}
              accent="var(--burgundy)"
              bg="rgba(232,93,60,0.12)"
              title="Семейный режим"
              text="Создай комнату, отправь ссылку папе, бабушке, брату. Играйте по очереди, ведите семейный счёт."
            />
            <FeatureCard
              icon={<Dice5 size={22} strokeWidth={2.2} />}
              accent="var(--forest)"
              bg="rgba(43,182,115,0.14)"
              title="Настоящие нарды"
              text="Длинные нарды по правилам, которые ты знаешь с детства. Без американских упрощений."
            />
            <FeatureCard
              icon={<Heart size={22} strokeWidth={2.2} />}
              accent="#B07A1F"
              bg="rgba(255,200,87,0.28)"
              title="Тёплый интерьер"
              text="Никаких казино-эффектов и крикливых цветов. Только то, что приятно глазу."
            />
          </div>
        </div>
      </section>

      {/* Closing quote */}
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="text-2xl md:text-3xl font-semibold leading-snug tracking-tight text-[color:var(--ink)]">
          «Нарды — это разговоры на даче, чай у деда, шумные семейные вечера.
          <span className="text-[color:var(--ink-soft)]"> Мы сделали цифровые нарды, которые помнят об этом.»</span>
        </p>
      </section>

      <footer className="border-t border-[color:var(--line)] bg-white">
        <div className="mx-auto max-w-6xl px-6 py-8 flex flex-wrap items-center justify-between gap-3 text-sm text-[color:var(--ink-soft)]">
          <span>© {new Date().getFullYear()} Nardy</span>
          <span>Сделано с любовью в Алматы 🇰🇿</span>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, accent, bg, title, text }: { icon: React.ReactNode; accent: string; bg: string; title: string; text: string }) {
  return (
    <article className="card-warm hover:-translate-y-0.5 transition-transform duration-200">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center mb-5"
        style={{ background: bg, color: accent }}
      >
        {icon}
      </div>
      <h3 className="text-xl font-bold tracking-tight mb-2 text-[color:var(--ink)]">{title}</h3>
      <p className="text-[color:var(--ink-soft)] leading-relaxed">{text}</p>
    </article>
  );
}

function BoardPreview() {
  return (
    <svg viewBox="0 0 600 180" className="w-full h-auto">
      {Array.from({ length: 12 }).map((_, i) => {
        const x = 10 + i * 48;
        const fill = i % 2 === 0 ? "#2BB673" : "#1F2937";
        return <polygon key={i} points={`${x},10 ${x + 44},10 ${x + 22},150`} fill={fill} opacity="0.9" />;
      })}
      {[0, 5, 7, 11].map((i) => {
        const cx = 10 + i * 48 + 22;
        return (
          <g key={i}>
            <circle cx={cx} cy={28} r={14} fill="#FFFFFF" stroke="#E5E0D5" strokeWidth="1.5" />
            <circle cx={cx} cy={58} r={14} fill="#FFFFFF" stroke="#E5E0D5" strokeWidth="1.5" />
          </g>
        );
      })}
      {[2, 9].map((i) => {
        const cx = 10 + i * 48 + 22;
        return (
          <g key={`r${i}`}>
            <circle cx={cx} cy={28} r={14} fill="#E85D3C" />
            <circle cx={cx} cy={58} r={14} fill="#E85D3C" />
          </g>
        );
      })}
    </svg>
  );
}

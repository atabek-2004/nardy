import { Link } from "@tanstack/react-router";

export function SiteHeader() {
  return (
    <header className="border-b border-[color:var(--line)] bg-[color:var(--bg)]/85 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-extrabold text-lg"
            style={{ background: "var(--burgundy)" }}
          >
            N
          </span>
          <span className="text-lg font-bold tracking-tight text-[color:var(--ink)]">Nardy</span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-5 text-sm">
          <Link to="/" className="hidden sm:inline px-3 py-2 text-[color:var(--ink-soft)] hover:text-[color:var(--ink)] font-medium transition">Главная</Link>
          <Link to="/family" className="px-3 py-2 text-[color:var(--ink-soft)] hover:text-[color:var(--ink)] font-medium transition">Семья</Link>
          <Link to="/play" className="btn-primary !min-h-[40px] !py-2 !px-5 text-sm">Играть</Link>
        </nav>
      </div>
    </header>
  );
}

// Decorative Kazakh-inspired ram-horn (kosh-kar-muiyz) curl SVG ornament
export function KazakhOrnament({ className = "", size = 48 }: { className?: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {/* Two mirrored ram-horn curls */}
      <path d="M50 50 C50 30, 30 30, 30 45 C30 58, 42 58, 42 48 C42 42, 36 42, 36 48" />
      <path d="M50 50 C50 30, 70 30, 70 45 C70 58, 58 58, 58 48 C58 42, 64 42, 64 48" />
      <path d="M50 50 L50 72" />
      <circle cx="50" cy="76" r="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

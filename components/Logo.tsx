export function Logo({ className = "logo" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.15" />
      <circle cx="16" cy="16" r="13" fill="none" style={{ stroke: "var(--lc)" }} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="40 82" transform="rotate(-90 16 16)" />
      <circle cx="16" cy="16" r="9.2" fill="none" style={{ stroke: "var(--wo)" }} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="30 58" transform="rotate(-90 16 16)" />
      <circle cx="16" cy="16" r="5.4" fill="none" style={{ stroke: "var(--en)" }} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="18 34" transform="rotate(-90 16 16)" />
    </svg>
  );
}

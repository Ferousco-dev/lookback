export function Logo({ size = 108 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 108 108" aria-hidden="true">
      <circle cx="54" cy="54" r="54" fill="currentColor" />
      <path d="M40 36 22 54l18 18M68 36l18 18-18 18M60 30 48 78" fill="none" stroke="var(--logo-ink)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

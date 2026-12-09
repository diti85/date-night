/** Small presentational pieces shared across screens. */

export function Flame({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 40" className={className} aria-hidden="true">
      <g className="flame">
        <path d="M16 2c6 8 10 12 10 18a10 10 0 0 1-20 0c0-6 4-10 10-18z" fill="#f6bd4b" />
        <path d="M16 15c3 4 4.5 6 4.5 8.5a4.5 4.5 0 0 1-9 0C11.500 21 13 19 16 15z" fill="#fbeae5" />
      </g>
      <rect x="12" y="30" width="8" height="9" rx="1.5" fill="#f8e1da" />
    </svg>
  );
}

export function Stars({ value, className = "" }: { value: number | null; className?: string }) {
  if (!value) return null;
  const full = Math.floor(value);
  const half = value - full >= 0.5;
  return (
    <span className={`whitespace-nowrap ${className}`} aria-label={`Rated ${value} out of 5`}>
      <span aria-hidden="true" className="text-candle-deep">
        {"★".repeat(full)}
        {half ? "½" : ""}
      </span>
    </span>
  );
}

export function Thinking({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <span className="thinking" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      {label}
    </span>
  );
}

export function Notice({ tone, children }: { tone: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "rounded-xl border border-candle/60 bg-velvet-deep px-3.5 py-2.5 text-sm text-candle"
          : "rounded-xl border border-pistachio/50 bg-velvet-deep px-3.5 py-2.5 text-sm text-pistachio"
      }
    >
      {children}
    </p>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="GRIZZ"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g fill="currentColor"><path d="M14 6L18.6 27.7L32 58L23.8 25.9Z"/><path d="M27 4L31.8 27.5L47 60L38.2 25.3Z"/><path d="M41 6L45.6 27.7L59 58L50.8 25.9Z"/></g>
    </svg>
  );
}

// Kept under the old name so existing imports keep working.
export const BearMark = BrandMark;

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark className="size-9 text-primary" />
      <span className="font-heading text-xl font-semibold tracking-[0.28em]">
        GRIZZ
      </span>
    </span>
  );
}
import { LOGO_PATH } from "./logoPath";

/** Cactus Real Estate wordmark (from the old site). Colour follows currentColor. */
export function Logo({ className = "", title = "Cactus Real Estate" }: { className?: string; title?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16000 3000" role="img" aria-label={title} className={className} fill="currentColor">
      <path d={LOGO_PATH} />
    </svg>
  );
}

import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function Stroke({ size = 20, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const Heart = (p: P) => <Stroke {...p}><path d="M19.5 12.6 12 20l-7.5-7.4A4.9 4.9 0 0 1 12 6.3a4.9 4.9 0 0 1 7.5 6.3Z" /></Stroke>;
export const ChatIcon = (p: P) => <Stroke {...p}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /></Stroke>;
export const ShareIcon = (p: P) => (
  <Stroke {...p}>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
  </Stroke>
);
export const ChevronLeft = (p: P) => <Stroke {...p}><path d="m15 18-6-6 6-6" /></Stroke>;
export const ChevronRight = (p: P) => <Stroke {...p}><path d="m9 18 6-6-6-6" /></Stroke>;
export const ChevronDown = (p: P) => <Stroke {...p}><path d="m6 9 6 6 6-6" /></Stroke>;
export const XIcon = (p: P) => <Stroke {...p}><path d="M18 6 6 18M6 6l12 12" /></Stroke>;
export const Check = (p: P) => <Stroke {...p}><path d="M20 6 9 17l-5-5" /></Stroke>;
export const MenuIcon = (p: P) => <Stroke {...p}><path d="M4 7h16M4 12h16M10 17h10" /></Stroke>;
export const Expand = (p: P) => (
  <Stroke {...p}>
    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
  </Stroke>
);
export const ZoomIn = (p: P) => (
  <Stroke {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3M11 8v6M8 11h6" />
  </Stroke>
);
export const Sliders = (p: P) => (
  <Stroke {...p}>
    <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
    <circle cx="16" cy="6" r="2" />
    <circle cx="10" cy="12" r="2" />
    <circle cx="18" cy="18" r="2" />
  </Stroke>
);
export const GridIcon = (p: P) => (
  <Stroke {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </Stroke>
);
export const LargeIcon = (p: P) => (
  <Stroke {...p}>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <path d="M4 14h16" />
  </Stroke>
);
export const ListIcon = (p: P) => (
  <Stroke {...p}>
    <rect x="3" y="4" width="7" height="6" rx="1.5" />
    <rect x="3" y="14" width="7" height="6" rx="1.5" />
    <path d="M14 6h7M14 9h4M14 16h7M14 19h4" />
  </Stroke>
);
export const ArrowRight = (p: P) => <Stroke {...p}><path d="M5 12h14M13 6l6 6-6 6" /></Stroke>;
export const ArrowUp = (p: P) => <Stroke {...p}><path d="M12 19V5M5 12l7-7 7 7" /></Stroke>;
export const Sun = (p: P) => (
  <Stroke {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Stroke>
);
export const Moon = (p: P) => <Stroke {...p}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></Stroke>;
export const Phone = (p: P) => (
  <Stroke {...p}>
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
  </Stroke>
);
export const Mail = (p: P) => (
  <Stroke {...p}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 6-10 7L2 6" />
  </Stroke>
);
export const MapPin = (p: P) => (
  <Stroke {...p}>
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </Stroke>
);
export const Camera = (p: P) => (
  <Stroke {...p}>
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
    <circle cx="12" cy="13" r="3" />
  </Stroke>
);
export const Play = (p: P) => <Stroke {...p}><path d="m7 4 13 8-13 8V4Z" fill="currentColor" /></Stroke>;

/* Fact icons from the old cards (area, rooms, bathroom) */
export function AreaIcon({ size = 20, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" {...rest}>
      <path d="M4.7 3.3 3.3 4.7 10.6 12H5v2h9V5h-2v5.6Zm22.6 0L20 10.6V5h-2v9h9v-2h-5.6l7.3-7.3ZM5 18v2h5.6l-7.3 7.3 1.4 1.4 7.3-7.3V27h2v-9Zm13 0v9h2v-5.6l7.3 7.3 1.4-1.4-7.3-7.3H27v-2Z" />
    </svg>
  );
}
export function BedIcon({ size = 20, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...rest}>
      <path d="M20 9.6V3h-2v2H6V3H4v6.6A4 4 0 0 0 2 13v4a1 1 0 0 0 1 1h1v4h2v-4h12v4h2v-4h1a1 1 0 0 0 1-1v-4c0-1.5-.8-2.8-2-3.4ZM18 7v2h-5V7h5ZM6 7h5v2H6V7Zm14 9H4v-3c0-1.1.9-2 2-2h12a2 2 0 0 1 2 2v3Z" />
    </svg>
  );
}
export function BathIcon({ size = 20, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" {...rest}>
      <path d="M26 4a4 4 0 0 0-4 4h-2v2h6V8h-2c0-1.2.8-2 2-2s2 .8 2 2v6H1v2h1.2l1.5 7.6a3 3 0 0 0 2 2.2L5 28h2l.7-2h16.6l.7 2h2l-.7-2.2a3 3 0 0 0 2.1-2.2l1.4-7.6H31v-2h-1V8a4 4 0 0 0-4-4ZM4.2 16h23.6l-1.4 7.2a1 1 0 0 1-1 .8H6.7a1 1 0 0 1-1-.8Z" />
    </svg>
  );
}

/* Brands */
export function TelegramIcon({ size = 20, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...rest}>
      <path d="M21.9 4.6 18.7 19.7c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.4 1.4 11.9c-1-.3-1.1-1 .2-1.5L20.6 3.1c.9-.3 1.6.2 1.3 1.5Z" />
    </svg>
  );
}
export function WhatsAppIcon({ size = 20, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...rest}>
      <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4ZM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.8 9.8 0 1 1 8.3 4.6Zm8.4-18.2A11.8 11.8 0 0 0 1.7 17.8L0 24l6.4-1.7A11.8 11.8 0 0 0 24 12c0-3.2-1.2-6.1-3.6-8.4Z" />
    </svg>
  );
}
export function InstagramIcon({ size = 20, ...rest }: P) {
  return (
    <Stroke size={size} {...rest}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.6" cy="6.4" r="0.9" fill="currentColor" stroke="none" />
    </Stroke>
  );
}
export function FacebookIcon({ size = 20, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...rest}>
      <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V22h3.4Z" />
    </svg>
  );
}
export function TikTokIcon({ size = 20, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...rest}>
      <path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7l-.8-.1a5.7 5.7 0 1 0 5.7 5.7V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5Z" />
    </svg>
  );
}

/** The standard code-site.art tag mark used in the "Created by" credit on every client site. */
export function CodeSiteIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="18" height="17" viewBox="0 0 18 17" fill="none" xmlns="http://www.w3.org/2000/svg" className={`shrink-0 ${className}`.trim()} aria-hidden="true">
      <path d="M6.70215 16.6336L10.2077 3.6084H11.342L7.47546 16.6336H6.70215Z" fill="currentColor" />
      <path d="M12.3976 16.0546V14.6925L16.2396 11.857L12.373 9.02154L12.3976 7.80518L17.0129 11.0695V12.79L12.3976 16.0546Z" fill="currentColor" />
      <path d="M4.61535 15.9823V14.6203L0.773314 11.7848L4.63989 8.94927L4.61535 7.73291L4.14848e-05 10.9972V12.7178L4.61535 15.9823Z" fill="currentColor" />
      <path d="M12.5389 4.6733C11.9997 5.21253 10.0225 5.57201 10.0225 5.57201C10.0225 5.57201 9.12381 3.4151 9.30355 2.69614C9.4833 1.97717 10.0225 1.43794 10.0225 1.43794C10.9444 0.46301 11.6776 0.245598 13.0781 0C13.3398 1.86884 13.0781 4.13407 12.5389 4.6733Z" fill="currentColor" />
    </svg>
  );
}

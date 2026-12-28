/**
 * Decorative globe used in the hero. Abstract meridians, parallels and a few
 * connection arcs. It carries no data and implies no statistics, so it is
 * hidden from assistive technology.
 */
export function GlobeGraphic({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 520 520"
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="globe-fill" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#111827" />
          <stop offset="70%" stopColor="#0A0F18" />
          <stop offset="100%" stopColor="#05070D" />
        </radialGradient>
        <radialGradient id="globe-glow" cx="50%" cy="50%" r="50%">
          <stop offset="60%" stopColor="#7C3AED" stopOpacity="0" />
          <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.16" />
        </radialGradient>
        <clipPath id="globe-clip">
          <circle cx="260" cy="260" r="200" />
        </clipPath>
      </defs>

      <circle cx="260" cy="260" r="246" fill="url(#globe-glow)" />
      <circle cx="260" cy="260" r="200" fill="url(#globe-fill)" stroke="#1E293B" strokeWidth="1.5" />

      <g clipPath="url(#globe-clip)" stroke="#1E293B" strokeWidth="1">
        {/* parallels */}
        <ellipse cx="260" cy="260" rx="200" ry="40" />
        <ellipse cx="260" cy="260" rx="200" ry="95" />
        <ellipse cx="260" cy="260" rx="200" ry="150" />
        <path d="M60 260h400" />
        {/* meridians */}
        <ellipse cx="260" cy="260" rx="40" ry="200" />
        <ellipse cx="260" cy="260" rx="105" ry="200" />
        <ellipse cx="260" cy="260" rx="165" ry="200" />
        <path d="M260 60v400" />
      </g>

      {/* connection arcs */}
      <g stroke="#A78BFA" strokeWidth="1.5" strokeLinecap="round">
        <path d="M148 196C190 120 300 112 356 168" strokeOpacity="0.9" />
        <path d="M356 168C402 214 396 300 332 350" strokeOpacity="0.55" />
        <path d="M148 196C122 262 150 332 220 366" strokeOpacity="0.4" />
        <path d="M220 366C262 388 304 376 332 350" strokeOpacity="0.28" />
      </g>

      {/* nodes */}
      <g fill="#F8FAFC">
        <circle cx="148" cy="196" r="4" />
        <circle cx="356" cy="168" r="4" />
        <circle cx="332" cy="350" r="3.5" fillOpacity="0.8" />
        <circle cx="220" cy="366" r="3" fillOpacity="0.55" />
      </g>
      <g stroke="#A78BFA" strokeOpacity="0.5">
        <circle cx="148" cy="196" r="10" />
        <circle cx="356" cy="168" r="10" />
      </g>

      {/* outer orbit */}
      <ellipse
        cx="260"
        cy="260"
        rx="244"
        ry="96"
        transform="rotate(-24 260 260)"
        stroke="#1E293B"
        strokeWidth="1"
        strokeDasharray="2 7"
      />
    </svg>
  );
}

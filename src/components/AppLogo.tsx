import React from 'react';

interface AppLogoProps {
  className?: string;
  size?: number;
}

export const AppLogo: React.FC<AppLogoProps> = ({ className = 'w-11 h-11', size }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      width={size}
      height={size}
      className={`shrink-0 select-none ${className}`}
      aria-label="GB Timer Logo"
      role="img"
    >
      <defs>
        <linearGradient id="app-logo-bg" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0b1324" />
          <stop offset="50%" stopColor="#03050a" />
          <stop offset="100%" stopColor="#04151f" />
        </linearGradient>
        <radialGradient id="app-logo-glow" cx="50%" cy="52%" r="50%">
          <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.24" />
          <stop offset="65%" stopColor="#10b981" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#03050a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="app-logo-ring" x1="92" y1="108" x2="420" y2="436" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="50%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
        <linearGradient id="app-logo-g" x1="150" y1="215" x2="245" y2="330" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
        <linearGradient id="app-logo-b" x1="265" y1="215" x2="360" y2="330" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#34d399" />
        </linearGradient>
      </defs>

      {/* Container Squircle */}
      <rect width="512" height="512" rx="116" fill="url(#app-logo-bg)" />
      <rect width="512" height="512" rx="116" fill="url(#app-logo-glow)" />
      <rect
        x="8"
        y="8"
        width="496"
        height="496"
        rx="108"
        stroke="url(#app-logo-ring)"
        strokeOpacity="0.35"
        strokeWidth="6"
      />

      {/* Stopwatch Top Crown & Stem */}
      <rect x="242" y="66" width="28" height="28" rx="6" fill="#06b6d4" />
      <rect x="216" y="48" width="80" height="22" rx="11" fill="url(#app-logo-ring)" />

      {/* Stopwatch Side Angled Pusher */}
      <g transform="rotate(42 376 132)">
        <rect x="366" y="122" width="20" height="26" rx="5" fill="#06b6d4" />
        <rect x="354" y="108" width="44" height="16" rx="8" fill="#34d399" />
      </g>

      {/* Stopwatch Ring Track */}
      <circle cx="256" cy="272" r="168" stroke="#1e293b" strokeWidth="26" />
      <circle
        cx="256"
        cy="272"
        r="136"
        stroke="#22d3ee"
        strokeOpacity="0.16"
        strokeWidth="3"
        strokeDasharray="10 12"
      />

      {/* Active Timer Progress Ring */}
      <path
        d="M 256 104 A 168 168 0 1 1 105.6 196.8"
        stroke="url(#app-logo-ring)"
        strokeWidth="26"
        strokeLinecap="round"
      />
      <circle cx="256" cy="104" r="7" fill="#ecfeff" />

      {/* Cardinal Ticks */}
      <line x1="256" y1="130" x2="256" y2="144" stroke="#22d3ee" strokeWidth="7" strokeLinecap="round" />
      <line x1="398" y1="272" x2="384" y2="272" stroke="#10b981" strokeWidth="7" strokeLinecap="round" />
      <line x1="256" y1="414" x2="256" y2="400" stroke="#10b981" strokeWidth="7" strokeLinecap="round" />
      <line x1="114" y1="272" x2="128" y2="272" stroke="#38bdf8" strokeWidth="7" strokeLinecap="round" />

      {/* Geometric Monogram: "G" */}
      <path
        d="M 234 242 C 226 226 212 220 195 220 C 170 220 154 241 154 272 C 154 303 170 324 195 324 C 220 324 236 309 236 284 L 236 272 L 200 272"
        stroke="url(#app-logo-g)"
        strokeWidth="25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Geometric Monogram: "B" */}
      <path
        d="M 274 220 L 314 220 C 333 220 346 231 346 246 C 346 261 333 272 314 272 L 274 272 M 316 272 C 337 272 350 283 350 298 C 350 313 337 324 316 324 L 274 324 L 274 220"
        stroke="url(#app-logo-b)"
        strokeWidth="25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default AppLogo;

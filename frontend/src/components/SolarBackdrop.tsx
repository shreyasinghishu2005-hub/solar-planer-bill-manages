'use client';

import React from 'react';

export default function SolarBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0"
    >
      {/* Subtle architectural PV cell geometric grid */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.22]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="solar-grid" width="96" height="96" patternUnits="userSpaceOnUse">
            <path
              d="M 96 0 L 0 0 0 96"
              fill="none"
              stroke="#f472b6"
              strokeOpacity="0.18"
              strokeWidth="0.75"
            />
            <path
              d="M 0 48 L 96 48 M 48 0 L 48 96"
              fill="none"
              stroke="#a78bfa"
              strokeOpacity="0.14"
              strokeWidth="0.6"
              strokeDasharray="2 4"
            />
            <circle cx="48" cy="48" r="2" fill="#f59e0b" fillOpacity="0.24" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#solar-grid)" />
      </svg>

      {/* Top-right concentric sun halo & gentle rays */}
      <svg
        viewBox="0 0 420 420"
        className="absolute -top-16 -right-16 w-[340px] h-[340px] md:w-[440px] md:h-[440px] opacity-65"
      >
        <circle cx="340" cy="80" r="56" fill="#fef3c7" fillOpacity="0.55" stroke="#f59e0b" strokeOpacity="0.28" strokeWidth="1.2" />
        <circle cx="340" cy="80" r="98" fill="none" stroke="#f472b6" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="4 6" />
        <circle cx="340" cy="80" r="148" fill="none" stroke="#a78bfa" strokeOpacity="0.20" strokeWidth="1" />
        <circle cx="340" cy="80" r="204" fill="none" stroke="#10b981" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="6 8" />
        {[150, 175, 200, 225, 250].map((deg) => (
          <line
            key={deg}
            x1="340"
            y1="80"
            x2={340 + Math.cos((deg * Math.PI) / 180) * 235}
            y2={80 + Math.sin((deg * Math.PI) / 180) * 235}
            stroke="#f59e0b"
            strokeOpacity="0.15"
            strokeWidth="1"
          />
        ))}
      </svg>

      {/* Bottom-left soft clean-energy orbital arcs */}
      <svg
        viewBox="0 0 420 420"
        className="absolute -bottom-16 -left-16 w-[320px] h-[320px] md:w-[420px] md:h-[420px] opacity-60"
      >
        <circle cx="70" cy="350" r="64" fill="#d1fae5" fillOpacity="0.40" stroke="#10b981" strokeOpacity="0.22" strokeWidth="1.2" />
        <circle cx="70" cy="350" r="112" fill="none" stroke="#f472b6" strokeOpacity="0.20" strokeWidth="1" strokeDasharray="5 6" />
        <circle cx="70" cy="350" r="168" fill="none" stroke="#8b5cf6" strokeOpacity="0.16" strokeWidth="1" />
        <circle cx="70" cy="350" r="224" fill="none" stroke="#f59e0b" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="3 7" />
      </svg>
    </div>
  );
}

'use client';

import React from 'react';

function SakuraBlossom({
  cx,
  cy,
  scale = 1,
  rotate = 0,
  petalColor = '#fbcfe8',
  innerColor = '#f472b6',
  opacity = 0.65,
}: {
  cx: number;
  cy: number;
  scale?: number;
  rotate?: number;
  petalColor?: string;
  innerColor?: string;
  opacity?: number;
}) {
  const angles = [0, 72, 144, 216, 288];
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale}) rotate(${rotate})`} opacity={opacity}>
      {angles.map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path
            d="M0,-4 C-10,-16 -12,-34 0,-40 C12,-34 10,-16 0,-4 Z"
            fill={petalColor}
            stroke={innerColor}
            strokeOpacity="0.35"
            strokeWidth="0.9"
          />
          <path
            d="M0,-6 C-3,-16 -3,-24 0,-30"
            fill="none"
            stroke={innerColor}
            strokeOpacity="0.35"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        </g>
      ))}
      <circle cx="0" cy="0" r="6" fill="#fef3c7" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="1" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <line x1="0" y1="0" x2="0" y2="-11" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="0.7" />
          <circle cx="0" cy="-11.5" r="1.2" fill="#f59e0b" fillOpacity="0.55" />
        </g>
      ))}
    </g>
  );
}

function BotanicalLeaf({
  x,
  y,
  scale = 1,
  rotate = 0,
  fill = '#bbf7d0',
  stroke = '#10b981',
  opacity = 0.5,
}: {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  fill?: string;
  stroke?: string;
  opacity?: number;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale}) rotate(${rotate})`} opacity={opacity}>
      <path
        d="M0,0 C14,-14 34,-18 48,0 C34,18 14,14 0,0 Z"
        fill={fill}
        stroke={stroke}
        strokeOpacity="0.35"
        strokeWidth="0.9"
      />
      <path d="M2,0 Q22,-2 44,0" fill="none" stroke={stroke} strokeOpacity="0.4" strokeWidth="0.8" />
    </g>
  );
}

export default function FloralBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0"
    >
      {/* Subtle seamless flower trellis pattern */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.38]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="sakura-trellis" width="180" height="180" patternUnits="userSpaceOnUse">
            <path
              d="M0,90 Q45,65 90,90 T180,90"
              fill="none"
              stroke="#f9a8d4"
              strokeOpacity="0.24"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <path
              d="M90,0 Q65,45 90,90 T90,180"
              fill="none"
              stroke="#a7f3d0"
              strokeOpacity="0.28"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <SakuraBlossom cx={45} cy={45} scale={0.42} rotate={15} petalColor="#fce7f3" innerColor="#f472b6" opacity={0.55} />
            <SakuraBlossom cx={135} cy={135} scale={0.36} rotate={-22} petalColor="#ede9fe" innerColor="#a78bfa" opacity={0.5} />
            <BotanicalLeaf x={60} y={56} scale={0.45} rotate={32} fill="#d1fae5" stroke="#059669" opacity={0.42} />
            <BotanicalLeaf x={118} y={122} scale={0.42} rotate={-140} fill="#d1fae5" stroke="#059669" opacity={0.38} />
            <circle cx={142} cy={42} r="3" fill="#fde68a" fillOpacity="0.55" />
            <circle cx={38} cy={142} r="2.5" fill="#fbcfe8" fillOpacity="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#sakura-trellis)" />
      </svg>

      {/* Top-right Sakura & Lavender Botanical Spray */}
      <svg
        viewBox="0 0 420 420"
        className="absolute -top-10 -right-10 w-[340px] h-[340px] md:w-[440px] md:h-[440px] opacity-80"
      >
        <path
          d="M410,15 C340,60 280,105 210,165 C155,210 115,245 75,270"
          fill="none"
          stroke="#d97706"
          strokeOpacity="0.22"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M285,102 C250,70 215,52 175,45"
          fill="none"
          stroke="#d97706"
          strokeOpacity="0.18"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M230,148 C240,195 255,235 280,275"
          fill="none"
          stroke="#d97706"
          strokeOpacity="0.18"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <BotanicalLeaf x={305} y={84} scale={1.1} rotate={-45} fill="#bbf7d0" stroke="#10b981" opacity={0.55} />
        <BotanicalLeaf x={252} y={132} scale={0.95} rotate={145} fill="#d1fae5" stroke="#059669" opacity={0.5} />
        <BotanicalLeaf x={170} y={208} scale={0.9} rotate={-30} fill="#bbf7d0" stroke="#10b981" opacity={0.48} />
        <BotanicalLeaf x={262} y={235} scale={0.85} rotate={55} fill="#a7f3d0" stroke="#0d9488" opacity={0.46} />

        <SakuraBlossom cx={340} cy={62} scale={1.15} rotate={12} petalColor="#fbcfe8" innerColor="#ec4899" opacity={0.72} />
        <SakuraBlossom cx={255} cy={108} scale={0.95} rotate={-18} petalColor="#fce7f3" innerColor="#f472b6" opacity={0.75} />
        <SakuraBlossom cx={175} cy={52} scale={0.82} rotate={34} petalColor="#ede9fe" innerColor="#a78bfa" opacity={0.68} />
        <SakuraBlossom cx={175} cy={182} scale={0.88} rotate={-8} petalColor="#fed7aa" innerColor="#fb923c" opacity={0.58} />
        <SakuraBlossom cx={278} cy={272} scale={0.72} rotate={40} petalColor="#fbcfe8" innerColor="#f472b6" opacity={0.65} />
        <SakuraBlossom cx={98} cy={258} scale={0.68} rotate={20} petalColor="#e9d5ff" innerColor="#a855f7" opacity={0.6} />

        {/* Floating petals */}
        <path className="animate-petal-slow" d="M125,115 C115,105 112,92 124,86 C135,92 132,106 125,115 Z" fill="#f9a8d4" fillOpacity="0.45" />
        <path className="animate-petal-drift" d="M320,185 C310,175 308,162 320,156 C330,162 328,176 320,185 Z" fill="#ddd6fe" fillOpacity="0.5" />
      </svg>

      {/* Bottom-left Botanical Garden Spray */}
      <svg
        viewBox="0 0 420 420"
        className="absolute -bottom-12 -left-12 w-[320px] h-[320px] md:w-[420px] md:h-[420px] opacity-80"
      >
        <path
          d="M15,405 C78,345 138,295 215,245 C268,210 310,182 350,155"
          fill="none"
          stroke="#0f766e"
          strokeOpacity="0.18"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M130,305 C105,255 95,215 88,168"
          fill="none"
          stroke="#0f766e"
          strokeOpacity="0.15"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M185,265 C225,290 265,305 315,310"
          fill="none"
          stroke="#0f766e"
          strokeOpacity="0.15"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <BotanicalLeaf x={92} y={335} scale={1.1} rotate={-25} fill="#bbf7d0" stroke="#10b981" opacity={0.55} />
        <BotanicalLeaf x={148} y={290} scale={0.95} rotate={-135} fill="#d1fae5" stroke="#059669" opacity={0.52} />
        <BotanicalLeaf x={242} y={230} scale={0.9} rotate={20} fill="#a7f3d0" stroke="#0d9488" opacity={0.48} />
        <BotanicalLeaf x={275} y={302} scale={0.85} rotate={-10} fill="#bbf7d0" stroke="#10b981" opacity={0.45} />

        <SakuraBlossom cx={72} cy={352} scale={1.15} rotate={-14} petalColor="#fbcfe8" innerColor="#ec4899" opacity={0.7} />
        <SakuraBlossom cx={162} cy={278} scale={0.92} rotate={25} petalColor="#ede9fe" innerColor="#8b5cf6" opacity={0.68} />
        <SakuraBlossom cx={90} cy={175} scale={0.76} rotate={-28} petalColor="#fce7f3" innerColor="#f472b6" opacity={0.66} />
        <SakuraBlossom cx={255} cy={218} scale={0.82} rotate={18} petalColor="#fef3c7" innerColor="#f59e0b" opacity={0.58} />
        <SakuraBlossom cx={312} cy={308} scale={0.7} rotate={-35} petalColor="#fbcfe8" innerColor="#f472b6" opacity={0.62} />
        <SakuraBlossom cx={342} cy={162} scale={0.62} rotate={10} petalColor="#e0e7ff" innerColor="#6366f1" opacity={0.55} />

        <path className="animate-petal-drift" d="M210,348 C200,338 198,325 210,319 C220,325 218,339 210,348 Z" fill="#fbcfe8" fillOpacity="0.52" />
        <path className="animate-petal-slow" d="M138,145 C128,135 126,122 138,116 C148,122 146,136 138,145 Z" fill="#bbf7d0" fillOpacity="0.45" />
      </svg>
    </div>
  );
}

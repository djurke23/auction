import { memo, type CSSProperties } from 'react'
import type { Item } from './items'
import { pad, type Tool } from './game'

export function Shape({ path, partial = false }: { path: string; partial?: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ clipPath: partial ? 'inset(0 0 66.67% 0)' : undefined }}
    >
      <path d={path} fillRule="evenodd" fill="currentColor" />
    </svg>
  )
}
function Bolt({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cy="1" r="5" fill="#100c0b" />
      <circle r="4" fill="url(#nut)" />
      <path d="M-2 1L2 -1" stroke="#171313" strokeWidth="1.5" />
    </g>
  )
}
// Thin, irregular ink strokes follow the grain of each board.
function Board({
  x = 0,
  y = 0,
  w = 294,
  h = 32,
  fill = 'oak',
  seed = 0,
}: {
  x?: number
  y?: number
  w?: number
  h?: number
  fill?: string
  seed?: number
}) {
  const rand = (n: number) => Math.abs(Math.sin(n * 85.24 + seed * 57.7) * 729.46) % 1
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx="1.5" fill={'url(#' + fill + ')'} stroke="#221105" strokeWidth="2" />
      <path d={`M1 ${h - 1}V1H${w - 2}l-6 2H3Z`} fill="#ffdc8a" opacity=".55" />
      <path d={`M0 ${h}l10 -3 20 1 ${w - 30} -2v4Z`} opacity=".4" />
      {Array.from({ length: Math.floor(w / 6) }, (_, i) => {
        const a = rand(i) * w * 0.85,
          b = 3 + rand(i + 48) * (h - 6),
          len = (w - a) * rand(i + 67) * 0.87
        return (
          <path
            key={i}
            d={`M${a} ${b}q${len * 0.4} ${rand(i + 3) * 4 - 2} ${len} 0l${-len * 0.8} ${rand(i + 7) * 1.7}Z`}
            fill={i % 3 ? '#341505' : '#ffdf91'}
            opacity={0.12 + rand(i + 123) * 0.42}
          />
        )
      })}
      {w > 150 && (
        <g transform={`translate(${38 + rand(16) * (w - 90)} ${h / 2})`} fill="#381404" opacity=".48">
          <path d="M-45 2Q-22 2 -10 -3T12 -2L33 -1Q18 -1 7 -3T-9 -1Z" />
          <ellipse rx="7" ry="2.5" />
          <path d="M-28 6Q-14 0 -7 4T25 3Q5 8 -5 6T-28 6" />
        </g>
      )}
    </g>
  )
}
const front = 'matrix(1 .09 0 1 22 75)',
  side = 'matrix(1 -.51 0 1 316 101.46)',
  top = 'matrix(1 .09 1 -.51 22 75)'
function Band({ x, y, h }: { x: number; y: number; h: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-2" y="1" width="31" height={h + 1} fill="#1a0c04" />
      <rect width="27" height={h} fill="url(#iron)" stroke="#191512" strokeWidth="2" />
      <path d={`M2 ${h}V1H26M24 0V${h}`} fill="none" stroke="#c3a275" opacity=".65" />
      <Bolt x={13} y={12} />
      {h > 40 && (
        <>
          <Bolt x={13} y={h - 14} />
          <Bolt x={13} y={h / 2} />
        </>
      )}
    </g>
  )
}
const Wood = memo(function Wood({ round }: { round: number }) {
  const gradients = {
    oak: ['#dc8b37', '#905020', '#ac5a23', '#613012'],
    rail: ['#f4aa4b', '#b46528', '#ce7428', '#834013'],
    sun: ['#ffe097', '#ffbf56', '#e1973c', '#b26829'],
    iron: ['#17161a', '#5a5043', '#302d2b', '#17151a'],
    nut: ['#ffdf95', '#a48863', '#4c4037', '#1b1411'],
  }
  return (
    <svg className="wood" viewBox="0 0 440 340" aria-hidden="true">
      <defs>
        {Object.entries(gradients).map(([id, colors]) => (
          <linearGradient key={id} id={id} x2={id === 'iron' ? 1 : 0} y2={id === 'iron' ? 0 : 1}>
            {colors.map((c, i) => (
              <stop key={i} offset={i / 3} stopColor={c} />
            ))}
          </linearGradient>
        ))}
        <linearGradient id="shade" x2="0" y2="1">
          <stop stopColor="#2b1004" stopOpacity=".35" />
          <stop offset=".36" stopColor="#220d00" stopOpacity=".01" />
          <stop offset="1" stopColor="#190c04" stopOpacity=".62" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency=".42 .9" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <clipPath id="box">
          <path d="M22 75L120 25 414 51 414 271 316 321 22 295Z" />
        </clipPath>
        <mask id="wear">
          <rect width="300" height="220" fill="white" />
          {Array.from({ length: 210 }, (_, i) => (
            <path
              key={i}
              d={`M${105 + Math.sin(i * 37) * 51 + 45} ${47 + ((i * 13.72) % 138)}l${i % 8} -1 -2 2Z`}
              fill="black"
            />
          ))}
        </mask>
      </defs>
      <path
        d="M22 109L120 59 414 85 414 271 316 321 22 295Z"
        fill="#150904"
        stroke="#1a1008"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M24 109L120 60 412 86 316 135Z"
        fill="#120700"
        stroke="#d38a45"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <g transform={side}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Board key={i} w={98} y={34 + 31 * i} h={31} seed={i + 33} />
        ))}
        <g transform="translate(0 164) rotate(-56)">
          <Board w={134} h={25} fill="rail" />
        </g>
        <Board y={188} h={32} w={98} fill="rail" />
        <Band x={0} y={34} h={186} />
        <Band x={70} y={34} h={186} />
        <rect y="33" width="98" height="187" fill="#130d0b" opacity=".54" />
      </g>
      <g transform={front}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Board key={i} y={34 + 31 * i} h={31} seed={i + 5} />
        ))}
        <Board y={188} h={32} fill="rail" seed={21} />
        <rect y="33" width="294" height="187" fill="url(#shade)" />
        {[0, 249].map((x) => (
          <g key={x} transform={`translate(${x + 45} 33) rotate(90)`}>
            <Board w={187} h={45} fill="rail" seed={x} />
          </g>
        ))}
        {[18, 249].map((x) => (
          <Band key={x} x={x} y={33} h={187} />
        ))}
        {[0, 249].map((x) => (
          <g key={x} transform={`translate(${x} 188)`}>
            <rect width="45" height="32" fill="url(#iron)" stroke="#18130e" strokeWidth="2" />
            <Bolt x={11} y={17} />
            <Bolt x={34} y={17} />
          </g>
        ))}
        <g className="mystery" mask="url(#wear)" fill="#fff1bf">
          <path d="M104 91Q103 50 148 50Q191 50 191 84C191 119 157 116 157 142H132C130 105 162 108 162 85Q162 72 147 72Q132 72 131 91ZM131 150H158V174H131Z" />
          <path
            d="M58 167V145H53L61 134 69 145H64V167ZM74 167V145H69L77 134 85 145H80V167ZM53 170H85V174H53Z"
            opacity=".65"
          />
        </g>
      </g>
      <g className="lid">
        <g transform={top}>
          {[0, 1, 2, 3].map((i) => (
            <Board key={i} y={i * 24.5} h={24.5} fill="sun" seed={i + 7} />
          ))}
          {[18, 249].map((x) => (
            <g key={x}>
              <rect x={x} width="27" height="98" fill="#4c3b29" stroke="#291702" strokeWidth="3" />
              <path d={`M${x + 2} 1v96h23`} fill="none" stroke="#ffd680" strokeWidth="3" />
              <Bolt x={x + 13} y={18} />
              <Bolt x={x + 13} y={81} />
            </g>
          ))}
          <path d="M0 0H294V98H0Z" fill="none" stroke="#ffe8ac" strokeWidth="3" />
        </g>
        <g transform={side}>
          <Board w={98} h={34} />
          <Band x={0} y={0} h={34} />
          <Band x={70} y={0} h={34} />
          <rect width="98" height="34" opacity=".4" />
        </g>
        <g transform={front}>
          <Board h={34} fill="rail" seed={42} />
          <Band x={18} y={0} h={34} />
          <Band x={249} y={0} h={34} />
          <path d="M0 0H294" stroke="#ffdb86" strokeWidth="3" />
          <path d="M0 35H294" stroke="#1a0a01" strokeWidth="4" />
          <path d="M262 12Q230 25 234 61Q273 35 262 12" stroke="#311805" strokeWidth="5" fill="none" />
          <path d="M262 12Q230 25 234 61Q273 35 262 12" stroke="#ecc383" strokeWidth="2" fill="none" />
          <g transform="translate(236 49) rotate(14)">
            <path d="M-14 3H14L25 14V75H-25V14Z" fill="#201104" opacity=".7" />
            <path d="M-14 0H14L24 11V70H-24V11Z" fill="#e9c284" stroke="#744628" strokeWidth="1.5" />
            <circle cy={8} r={4} fill="#2b190e" stroke="#9f6932" strokeWidth="2" />
            <text y="28" textAnchor="middle" fontSize="14" fontWeight="800" letterSpacing="2">
              LOT
            </text>
            <text y="52" textAnchor="middle" fontSize="28" fontWeight="800">
              {pad(round)}
            </text>
            {Array.from({ length: 16 }, (_, i) => (
              <rect key={i} x={-16 + i * 2} y="56" width={i % 3 === 0 ? 2 : 1} height="8" />
            ))}
          </g>
        </g>
      </g>
      <g clipPath="url(#box)" opacity=".35" style={{ mixBlendMode: 'overlay' }}>
        <rect width="440" height="340" filter="url(#grain)" />
      </g>
    </svg>
  )
})
export const Crate = memo(function Crate({
  round,
  item,
  tool,
  opening,
  opened,
}: {
  round: number
  item: Item
  tool: Tool | null
  opening: boolean
  opened: boolean
}) {
  return (
    <div
      className={`crate ${opening ? 'shaking' : ''} ${opened ? 'open' : ''}`}
      style={{ '--reveal': item.revealColor } as CSSProperties}
    >
      <Wood round={round} />
      {!opened && tool && tool !== 'Stethoscope' && (
        <div className={tool === 'Flashlight' ? 'peek' : 'xray'}>
          <Shape path={item.icon} />
        </div>
      )}
    </div>
  )
})

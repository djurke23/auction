import type { Venue as Place } from './rules'

export function Venue({ place }: { place: Place }) {
  if (!['Casino', 'Bunker', 'Docks'].includes(place)) return null
  const dock = place === 'Docks',
    casino = place === 'Casino'
  const lights = casino ? '#ff447f' : dock ? '#61d2ff' : '#ffc857'
  const sky = casino ? '#461028' : dock ? '#103c55' : '#273636'
  return (
    <svg className="scenery" viewBox="0 0 1100 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="sky">
          <stop stopColor={sky} />
          <stop offset="1" stopColor="#030609" />
        </radialGradient>
        <linearGradient id="floor" x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor="#05060a" />
        </linearGradient>
        <linearGradient id="drape">
          <stop stopColor="#24091a" />
          <stop offset=".55" stopColor="#751334" />
          <stop offset="1" stopColor="#1a0815" />
        </linearGradient>
        <filter id="neon">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <pattern id="grid-wall" patternUnits="userSpaceOnUse" width="124" height="65">
          <rect width="123" height="64" fill="#b7c1bd" fillOpacity=".04" stroke="#000" strokeOpacity=".35" />
          <circle cx="6" cy="5" r="2" fill="#040710" />
        </pattern>
        <pattern
          id="stripe"
          patternUnits="userSpaceOnUse"
          width="32"
          height="32"
          patternTransform="rotate(30)"
        >
          <rect width="17" height="32" fill="#df9227" />
        </pattern>
        <g id="crane" fill="none" stroke="#030915" strokeWidth="9">
          <path d="M45 386V90L278 132V145H16V113L45 90 90 140 130 108 167 141 200 118 240 142M243 141V247M19 385L76 172 103 382M31 246H93" />
        </g>
      </defs>
      <rect width="1100" height="600" fill="url(#sky)" />
      <path d="M0 390H1100V600H0Z" fill="url(#floor)" />
      {!dock && <rect width="1100" height="390" fill="url(#grid-wall)" />}
      {dock ? (
        <>
          <circle cx="723" cy="111" r="51" fill="#c1e3ed" opacity=".58" />
          {Array.from({ length: 44 }, (_, i) => (
            <g key={i}>
              <rect x={i * 26} y={290 + 40 * Math.sin(i * 34)} width="30" height="145" fill="#071220" />
              <rect
                x={i * 26}
                y={305 + 40 * Math.sin(i * 34)}
                width="9"
                height="5"
                fill={i % 3 ? lights : '#ffb447'}
                opacity=".5"
              />
              <path
                d={'M' + i * 26 + ' 414l' + (i % 2 ? '-' : '') + '8 90'}
                stroke={lights}
                opacity=".18"
                strokeWidth={i % 6}
              />
            </g>
          ))}
          <use href="#crane" x="206" />
          <use href="#crane" transform="translate(920 88) scale(-.81 .8)" />
          {[180, 726, 962].map((x, i) => (
            <g key={i} transform={'translate(' + x + ' 320)'}>
              <rect
                width="193"
                height="91"
                fill={i ? '#411e1e' : '#14263a'}
                stroke="#0b1016"
                strokeWidth="6"
              />
              {Array.from({ length: 13 }, (_, k) => (
                <path key={k} d={'M' + (5 + k * 15) + ' 7v74'} stroke="#0006" strokeWidth="5" />
              ))}
            </g>
          ))}
          <path d="M0 485H1100V600H0Z" fill="#080c11" />
          <g className="rain">
            {Array.from({ length: 115 }, (_, i) => (
              <path
                key={i}
                d={'M' + ((i * 137) % 1100) + ' ' + ((i * 157) % 600) + 'l-4 19'}
                stroke="#b7d7ff"
                opacity=".18"
              />
            ))}
          </g>
        </>
      ) : casino ? (
        <>
          {[1, -1].map((d) => (
            <g key={d} transform={'translate(' + (d === 1 ? 0 : 1100) + ' 0) scale(' + d + ' 1)'}>
              {Array.from({ length: 10 }, (_, k) => (
                <path
                  key={k}
                  d={
                    'M' +
                    k * 43 +
                    ' -10Q' +
                    k * 31 +
                    ' 208 ' +
                    k * 29 +
                    ' 215L' +
                    k * 38 +
                    ' 390h-49Q' +
                    k * 35 +
                    ' 200 ' +
                    (k * 43 - 52) +
                    ' -10Z'
                  }
                  fill="url(#drape)"
                />
              ))}
              <path
                d="M420 392V120Q450 50 550 50"
                fill="none"
                stroke={lights}
                strokeWidth="14"
                filter="url(#neon)"
              />
              <path
                d="M420 392V120Q450 50 550 50"
                fill="none"
                stroke="#ffa376"
                strokeWidth="4"
                strokeDasharray="5 7"
              />
              <text x="325" y="142" fontSize="70" fill="#ff8e97" transform="rotate(-12 330 120)">
                {d === 1 ? '♥' : '♠'}
              </text>
              <path d="M0 300H361L418 441H0Z" fill="#130d15" stroke="#805227" strokeWidth="6" />
              {Array.from({ length: 11 }, (_, i) => (
                <circle key={i} cx={204 + i * 13} cy="309" r="3" fill="#ffdb8f" />
              ))}
            </g>
          ))}
          <ellipse cx="550" cy="522" rx="453" ry="124" fill="#064138" stroke="#a67634" strokeWidth="9" />
          <ellipse
            cx="550"
            cy="522"
            rx="432"
            ry="110"
            fill="none"
            stroke="#e8c995"
            opacity=".5"
            strokeDasharray="10 9"
          />
        </>
      ) : (
        <>
          <path d="M264 409V117L340 46H761L837 117V409" fill="#182321" stroke="#090d0d" strokeWidth="31" />
          <path d="M359 409V135L396 94H703L741 135V409Z" fill="#101917" stroke="#4a5250" strokeWidth="6" />
          <path d="M331 377V110H354V377ZM746 377V110H769V377Z" fill="url(#stripe)" />
          {[302, 798].map((x) => (
            <g key={x}>
              <rect x={x - 10} y="124" width="20" height="127" fill={lights} filter="url(#neon)" />
              <rect x={x - 5} y="124" width="10" height="125" fill="#ffe6a2" />
            </g>
          ))}
          <text
            x="550"
            y="212"
            fill="#ffffff21"
            fontSize="122"
            textAnchor="middle"
            fontFamily="Barlow Condensed"
          >
            B-07
          </text>
          <rect y="386" width="1100" height="20" fill="url(#stripe)" opacity=".6" />
        </>
      )}
      {Array.from({ length: 17 }, (_, i) => (
        <path key={i} d={'M' + (i * 100 - 300) + ' 600L550 378'} stroke="#0004" strokeWidth="2" />
      ))}
      <path d="M550 0V42" stroke="#040508" strokeWidth="10" />
      <path d="M466 75Q550 -32 634 75Z" fill="#06070a" stroke="#4a4143" strokeWidth="4" />
      <ellipse cx="550" cy="77" rx="85" ry="10" fill={lights} filter="url(#neon)" />
      <ellipse cx="550" cy="76" rx="83" ry="5" fill="#ffedc2" />
    </svg>
  )
}

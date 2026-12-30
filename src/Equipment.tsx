import { tools, type Tool } from './game'

export function ToolDiagram({ tool }: { tool: Tool }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 64" strokeWidth="2" strokeLinejoin="round" stroke="#0c0e10">
      {tool === 'Flashlight' ? (
        <g transform="rotate(-39 40 32)">
          <rect x="4" y="23" width="51" height="18" rx="4" fill="#565d65" />
          <path d="M5 34H48V40H5Z" fill="#30343b" stroke="none" />
          <path d="M9 24V40M15 24V40M19 24V40M23 24V40M27 24V40M31 24V40" />
          <rect x="34" y="25" width="10" height="5" rx="2" fill="#ffb429" />
          <path d="M45 22L58 15H70V49H58L45 42Z" fill="#757f86" />
          <path d="M46 35L59 39V48L46 41" fill="#343a40" stroke="none" />
          <path d="M48 24L58 18" stroke="#e2ecf1" />
          <path d="M59 16V48" />
          <ellipse cx="69" cy="32" rx="7" ry="17" fill="#ffc14a" />
          <ellipse cx="70" cy="32" rx="4" ry="12" fill="#fff7c3" stroke="none" />
        </g>
      ) : tool === 'X-Ray Strip' ? (
        <g transform="rotate(12 40 32)">
          <rect x="15" y="5" width="50" height="55" rx="5" fill="#76838e" />
          <rect x="18" y="8" width="44" height="49" rx="3" fill="#193442" />
          <g stroke="#98e5ff" strokeWidth="3.1" fill="none" strokeLinecap="round">
            <path d="M40 14V49M27 16L40 21 53 16" />
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M${25 + i} ${28 + 6 * i} Q40 ${15 + 6 * i} ${55 - i} ${28 + 6 * i}`} />
            ))}
          </g>
          <path d="M11 34H69" stroke="#58e9ff" strokeWidth="4" />
          <path d="M12 34H68" stroke="white" strokeWidth="1" />
        </g>
      ) : (
        <g transform="rotate(-18 40 32)">
          <path d="M20 7H14V21Q14 36 29 36T44 21V7H38" fill="none" stroke="#b9c7d4" strokeWidth="4" />
          <path
            d="M14 23Q14 36 29 36T44 23M29 36V42Q29 57 46 57T63 42V31"
            fill="none"
            stroke="#435869"
            strokeWidth="7"
          />
          <path
            d="M15 23Q15 35 29 35T43 23M30 36V42Q30 55 46 55T62 42V31"
            fill="none"
            stroke="#8ab4c4"
            strokeWidth="2"
          />
          <rect x="18" y="3" width="7" height="9" rx="3" fill="#ffb42c" />
          <rect x="34" y="3" width="7" height="9" rx="3" fill="#ffb42c" />
          <circle cx="63" cy="28" r="12" fill="#d0d7d9" />
          <circle cx="63" cy="28" r="8" fill="#63737d" />
          <circle cx="61" cy="26" r="4" fill="#a1b1b9" stroke="none" />
        </g>
      )}
    </svg>
  )
}

export function Art({ index }: { index: number }) {
  const i = index % 12
  return (
    <span
      aria-hidden="true"
      className={'sprite ' + (index < 12 ? 'sheet-a' : 'sheet-b')}
      style={{ backgroundPosition: ((i % 4) * 100) / 3 + '% ' + Math.floor(i / 4) * 50 + '%' }}
    />
  )
}
export function Equipment({ tool }: { tool: Tool }) {
  return <Art index={20 + tools.indexOf(tool)} />
}

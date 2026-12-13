import { useId } from 'react'

const palettes = [
  ['#eadbc7', '#cf6b55', '#543b32', '#e2a982'],
  ['#dbe7db', '#3e7060', '#4c362b', '#dca67e'],
  ['#f3dbd7', '#ac4b4d', '#693f28', '#edbd97'],
  ['#e1e3ee', '#64768c', '#342c2b', '#c98e69'],
  ['#f3e5c7', '#bf8540', '#b1763d', '#f3c8a4'],
  ['#d4e5e4', '#407b78', '#4d3025', '#e8b18a'],
  ['#e9ddeb', '#92677b', '#51382a', '#f2c4a0'],
  ['#dfdfcd', '#73825a', '#6b4530', '#db9d73'],
]
export function ElfAvatar({
  variant = 0,
  size = 80,
  className = '',
}: {
  variant?: number
  size?: number
  className?: string
}) {
  const [bg, shirt, hair, skin] = palettes[((variant % 8) + 8) % 8]
  const long = variant % 2 === 0
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`elf-avatar ${className}`}
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="50" fill={bg} />
      <path d="M16 100c2-24 13-34 34-34s33 10 35 34" fill={shirt} />
      {long && <path d="M26 50c-6 28-7 32-1 35h50c6-11-3-31-3-38" fill={hair} />}
      <path d="m31 45-15-5c0 12 9 19 18 17m35-12 15-5c0 12-9 19-18 17" fill={skin} />
      <rect x="43" y="64" width="14" height="16" rx="6" fill={skin} />
      <ellipse cx="50" cy="49" rx="23" ry="27" fill={skin} />
      <path
        d="M27 48c-4-20 1-28 21-28 21 0 28 11 25 31-8-3-11-9-13-19-9 14-22 8-33 16"
        fill={hair}
      />
      <path
        d="M25 29c7-21 17-28 34-25 2 10 13 14 22 17-18-1-26-5-26-9-11 0-19 6-21 17"
        fill={shirt}
      />
      <path d="M25 29c10-4 30-4 49 1l-1 9c-19-6-35-5-47-1z" fill="#fcf5e8" />
      <circle cx="81" cy="21" r="5" fill="#fcf5e8" />
      <circle cx="41" cy="50" r="1.7" fill="#3a302a" />
      <circle cx="59" cy="50" r="1.7" fill="#3a302a" />
      <path
        d="M45 61q5 5 10 0"
        fill="none"
        stroke="#9d5949"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <ellipse cx="34" cy="57" rx="4" ry="2.5" fill="#c97765" opacity=".45" />
      <ellipse cx="66" cy="57" rx="4" ry="2.5" fill="#c97765" opacity=".45" />
      {variant % 3 === 1 && (
        <g fill="none" stroke="#5d4c37" strokeWidth="1.6">
          <rect x="31" y="44" width="16" height="12" rx="5" />
          <rect x="53" y="44" width="16" height="12" rx="5" />
          <path d="M47 48h6" />
        </g>
      )}
      <path d="m37 75 13 8 13-8-4 15-9-6-9 6z" fill="#fcf5e8" />
      <circle cx="50" cy="94" r="2" fill="#e6c57f" />
    </svg>
  )
}

export function TreeScene() {
  const id = useId().replace(/:/g, '')
  const stars = [
    [85, 48, 3],
    [355, 78, 3],
    [290, 22, 2],
    [60, 165, 2],
    [390, 194, 3],
    [110, 105, 2],
    [332, 157, 2],
    [25, 74, 2],
  ]
  return (
    <svg
      className="tree-scene"
      viewBox="0 0 440 380"
      role="img"
      aria-label="Un albero di Natale illustrato, con lucine e pacchetti regalo"
    >
      <defs>
        <linearGradient id={`tree-${id}`} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#407560" />
          <stop offset="1" stopColor="#173f36" />
        </linearGradient>
        <radialGradient id={`glow-${id}`}>
          <stop stopColor="#f3d9aa" stopOpacity=".6" />
          <stop offset="1" stopColor="#f3d9aa" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="236" cy="170" r="157" fill={`url(#glow-${id})`} />
      <circle cx="341" cy="63" r="23" fill="#fff8e4" opacity=".9" />
      <circle cx="332" cy="55" r="23" fill="#e7e8d6" />
      {stars.map(([x, y, r], i) => (
        <g key={i} className={`twinkle twinkle-${i % 3}`} fill="#b89861">
          <path
            d={`M${x} ${y - r * 2}q0 ${r * 2} ${r * 2} ${r * 2}q-${r * 2} 0 -${r * 2} ${r * 2}q0 -${r * 2} -${r * 2} -${r * 2}q${r * 2} 0 ${r * 2} -${r * 2}`}
          />
        </g>
      ))}
      <path d="M22 301c69-35 121-18 172-10s150-23 224 7v46H22z" fill="#f7f5e9" />
      <ellipse cx="231" cy="326" rx="150" ry="19" fill="#d5d9c4" opacity=".6" />
      <path d="M65 252v-37l27-23 28 23v37z" fill="#e1c6a2" />
      <path
        d="m58 218 34-30 35 30"
        fill="none"
        stroke="#fffaf0"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <rect x="86" y="228" width="15" height="24" rx="2" fill="#a77c59" />
      <rect x="71" y="220" width="9" height="12" fill="#fff1b7" />
      <path d="M353 267v-34l21-18 22 18v34z" fill="#d2bda6" />
      <path
        d="m346 235 28-24 29 24"
        fill="none"
        stroke="#fffaf0"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <rect x="367" y="238" width="12" height="15" fill="#fff1b7" />
      <rect x="221" y="265" width="24" height="57" rx="3" fill="#986849" />
      <path
        d="M232 45c-18 48-37 68-66 89l21 1c-22 36-49 61-72 72l33 4c-20 36-45 60-69 76 90 38 223 40 310-2-29-17-55-41-75-73l33-5c-28-18-52-43-72-73h22c-31-23-50-47-65-89z"
        fill={`url(#tree-${id})`}
      />
      <path
        d="M165 136c37 15 83 16 132-2M147 211c54 22 115 24 167 1M105 280c79 28 162 33 254 0"
        fill="none"
        stroke="#699077"
        strokeWidth="3"
        opacity=".6"
      />
      <path
        d="M187 116c21 18 46 28 83 38m-120 36c50 23 98 35 163 43m-192 27c69 24 142 30 217 19"
        fill="none"
        stroke="#c6a86a"
        strokeWidth="2"
        strokeDasharray="2 5"
      />
      {[
        [198, 125],
        [221, 136],
        [251, 147],
        [170, 199],
        [207, 212],
        [251, 224],
        [294, 229],
        [142, 269],
        [182, 279],
        [229, 286],
        [278, 287],
        [320, 280],
      ].map(([x, y], i) => (
        <g key={i} className="tree-light">
          <circle cx={x} cy={y} r="7" fill="#ffe8a5" opacity=".1" />
          <circle cx={x} cy={y} r="2.5" fill="#ffe8a5" />
        </g>
      ))}
      {[
        [211, 169, 6],
        [264, 191, 7],
        [176, 245, 8],
        [286, 264, 7],
        [237, 245, 6],
        [220, 105, 4],
      ].map(([x, y, r], i) => (
        <g key={i}>
          <path d={`M${x} ${y - r - 5}v6`} stroke="#c8ae77" />
          <circle cx={x} cy={y} r={r} fill={i % 2 ? '#f3d6a0' : '#c8705b'} />
          <circle cx={x - 2} cy={y - 2} r={r / 3} fill="#fff" opacity=".4" />
        </g>
      ))}
      <path d="m232 25 5 12 13 1-10 9 3 14-11-7-12 7 3-14-10-9 14-1z" fill="#d8af66" />
      <g transform="translate(128 291) rotate(-8)">
        <rect width="57" height="45" rx="3" fill="#b9534b" />
        <path d="M23 0h9v45h-9" fill="#e4c28b" />
        <rect x="-3" y="-5" width="63" height="10" rx="2" fill="#ca655b" />
        <path
          d="M28-4c-24-20-26 4 0 0 25-18 25 5 0 0"
          fill="none"
          stroke="#e4c28b"
          strokeWidth="4"
        />
      </g>
      <g transform="translate(268 299) rotate(5)">
        <rect width="70" height="42" rx="3" fill="#d3ae70" />
        <rect x="28" width="11" height="42" fill="#faf0d9" />
        <rect x="-3" y="-7" width="76" height="11" rx="2" fill="#dfbd83" />
        <path
          d="M34-7c-24-22-29 5 0 0 25-23 30 5 0 0"
          fill="none"
          stroke="#faf0d9"
          strokeWidth="4"
        />
      </g>
      <g transform="translate(206 316)">
        <rect width="49" height="34" rx="3" fill="#668779" />
        <rect x="20" width="8" height="34" fill="#dcdcb8" />
        <rect x="-3" y="-5" width="55" height="9" rx="2" fill="#789687" />
      </g>
      <g stroke="#fefbf0" strokeWidth="3" strokeLinecap="round">
        <path d="m37 278 8 8m-8 0 8-8m351-129 8 8m-8 0 8-8" />
      </g>
    </svg>
  )
}

export function GiftArtwork({ open = false }: { open?: boolean }) {
  return (
    <svg className={`gift-art ${open ? 'is-open' : ''}`} viewBox="0 0 260 230" aria-hidden="true">
      <ellipse cx="130" cy="203" rx="90" ry="12" fill="#ded6c9" opacity=".6" />
      <path d="m50 102 80 20 80-20v84l-80 22-80-22z" fill="#c75c52" />
      <path d="m130 122 80-20v84l-80 22z" fill="#a54642" />
      <path d="m84 111 17 4v85l-17-5m68-79 19-5v85l-19 5" fill="#edc994" />
      <g className="gift-lid">
        <path d="m43 82 87-24 87 24v24l-87 25-87-25z" fill="#d97768" />
        <path d="m43 82 87 24 87-24-87-24z" fill="#e58b79" />
        <path d="m80 72 87 24 20-6-86-24z" fill="#f1d6a9" />
        <path d="m161 66-86 25 20 6 86-25z" fill="#f1d6a9" />
        <path d="m119 103 20-5v31l-9 2-11-3z" fill="#f1d6a9" />
        <path
          d="M130 80c-73-9-44-65-15-29 8 10 15 29 15 29 66-5 47-61 16-28-8 9-16 28-16 28"
          fill="none"
          stroke="#f1d6a9"
          strokeWidth="9"
        />
      </g>
      <g fill="#d1aa68" className="gift-sparks">
        <path d="m33 49 3 9 9 3-9 3-3 9-3-9-9-3 9-3zm186-21 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
        <circle cx="215" cy="153" r="3" />
        <circle cx="58" cy="24" r="2" />
      </g>
    </svg>
  )
}

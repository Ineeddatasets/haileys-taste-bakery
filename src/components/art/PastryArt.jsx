import { useId } from 'react'
import { PALETTES } from './palettes'

/* Shared bits ----------------------------------------------------- */

function Shade({ id, from, to, angle = 0 }) {
  return (
    <linearGradient
      id={id}
      x1="0"
      y1="0"
      x2="0"
      y2="1"
      gradientTransform={'rotate(' + angle + ' .5 .5)'}
    >
      <stop offset="0%" stopColor={from} />
      <stop offset="100%" stopColor={to} />
    </linearGradient>
  )
}

function Plate({ p }) {
  return <ellipse cx="100" cy="163" rx="62" ry="9" fill={p.deep} opacity="0.13" />
}

/* Shapes ---------------------------------------------------------- */

function Croissant({ p, id }) {
  const lobes = [
    { cx: 100, cy: 74, rx: 23, ry: 26 },
    { cx: 71, cy: 84, rx: 20, ry: 23 },
    { cx: 129, cy: 84, rx: 20, ry: 23 },
    { cx: 50, cy: 104, rx: 16, ry: 18 },
    { cx: 150, cy: 104, rx: 16, ry: 18 },
  ]
  return (
    <>
      <defs>
        <Shade id={id + 'a'} from={p.light} to={p.crust} />
        <Shade id={id + 'b'} from={p.body} to={p.deep} />
      </defs>
      <Plate p={p} />
      <path d="M38 120 Q34 96 46 84 L60 104 Z" fill={'url(#' + id + 'b)'} />
      <path d="M162 120 Q166 96 154 84 L140 104 Z" fill={'url(#' + id + 'b)'} />
      {lobes.map((l, i) => (
        <ellipse key={i} {...l} fill={'url(#' + id + (i % 2 ? 'b' : 'a') + ')'} />
      ))}
      {lobes.map((l, i) => (
        <ellipse
          key={'h' + i}
          cx={l.cx - 4}
          cy={l.cy - 7}
          rx={l.rx * 0.5}
          ry={l.ry * 0.32}
          fill={p.light}
          opacity="0.55"
        />
      ))}
      <path
        d="M78 68 Q100 58 122 68"
        stroke={p.deep}
        strokeWidth="2.5"
        fill="none"
        opacity="0.35"
        strokeLinecap="round"
      />
    </>
  )
}

function Boule({ p, id }) {
  return (
    <>
      <defs>
        <radialGradient id={id + 'a'} cx="0.36" cy="0.3" r="0.85">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="60%" stopColor={p.body} />
          <stop offset="100%" stopColor={p.deep} />
        </radialGradient>
      </defs>
      <Plate p={p} />
      <circle cx="100" cy="100" r="58" fill={'url(#' + id + 'a)'} />
      <circle cx="100" cy="100" r="58" fill="none" stroke={p.deep} strokeWidth="2" opacity="0.35" />
      <path
        d="M70 74 Q100 96 130 126"
        stroke={p.deep}
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
        opacity="0.55"
      />
      <path
        d="M130 74 Q100 96 70 126"
        stroke={p.deep}
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
        opacity="0.55"
      />
      <ellipse cx="80" cy="74" rx="22" ry="13" fill={p.light} opacity="0.4" />
    </>
  )
}

function Baguette({ p, id }) {
  return (
    <>
      <defs>
        <Shade id={id + 'a'} from={p.light} to={p.crust} angle={-25} />
      </defs>
      <Plate p={p} />
      <g transform="rotate(-24 100 100)">
        <rect x="22" y="76" width="156" height="48" rx="24" fill={'url(#' + id + 'a)'} />
        <rect
          x="22"
          y="76"
          width="156"
          height="48"
          rx="24"
          fill="none"
          stroke={p.deep}
          strokeWidth="2"
          opacity="0.3"
        />
        {[52, 82, 112, 142].map((x) => (
          <path
            key={x}
            d={'M' + x + ' 90 L' + (x + 14) + ' 110'}
            stroke={p.deep}
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.5"
          />
        ))}
        <rect x="34" y="82" width="132" height="9" rx="4.5" fill={p.light} opacity="0.45" />
      </g>
    </>
  )
}

function LayerCake({ p, id }) {
  return (
    <>
      <defs>
        <Shade id={id + 'a'} from={p.light} to={p.body} />
        <Shade id={id + 'b'} from={p.body} to={p.deep} />
      </defs>
      <Plate p={p} />
      <path d="M46 148 L52 108 L148 108 L154 148 Z" fill={'url(#' + id + 'b)'} />
      <rect x="52" y="98" width="96" height="14" rx="5" fill={p.crust} />
      <path d="M58 98 L62 66 L138 66 L142 98 Z" fill={'url(#' + id + 'a)'} />
      <path
        d="M60 68 Q72 84 84 68 Q96 84 108 68 Q120 84 132 68 L138 66 L62 66 Z"
        fill={p.crust}
      />
      <ellipse cx="100" cy="66" rx="39" ry="8" fill={p.light} />
      <circle cx="100" cy="56" r="8" fill={p.dot} />
      <rect x="98" y="44" width="3" height="10" rx="1.5" fill={p.deep} />
      <ellipse cx="86" cy="62" rx="13" ry="4" fill="#FFFFFF" opacity="0.35" />
    </>
  )
}

function Cupcake({ p, id }) {
  return (
    <>
      <defs>
        <Shade id={id + 'a'} from={p.light} to={p.body} />
      </defs>
      <Plate p={p} />
      <path d="M62 100 L72 152 L128 152 L138 100 Z" fill={p.crust} />
      {[78, 92, 106, 120].map((x) => (
        <path
          key={x}
          d={'M' + x + ' 102 L' + (x + 4) + ' 150'}
          stroke={p.deep}
          strokeWidth="3"
          opacity="0.35"
        />
      ))}
      <rect x="60" y="94" width="80" height="10" rx="5" fill={p.deep} opacity="0.9" />
      <path
        d="M64 96 Q64 70 82 66 Q86 46 100 46 Q114 46 118 66 Q136 70 136 96 Z"
        fill={'url(#' + id + 'a)'}
      />
      <path
        d="M78 78 Q90 68 104 76"
        stroke="#FFFFFF"
        strokeWidth="4"
        fill="none"
        opacity="0.35"
        strokeLinecap="round"
      />
      <circle cx="100" cy="42" r="7" fill={p.dot} />
      {[
        [76, 88],
        [118, 84],
        [98, 62],
        [86, 96],
        [126, 94],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.6" fill={p.dot} opacity="0.7" />
      ))}
    </>
  )
}

function Tart({ p, id }) {
  const rim = Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2
    return { x: 100 + Math.cos(a) * 56, y: 100 + Math.sin(a) * 56 }
  })
  return (
    <>
      <defs>
        <radialGradient id={id + 'a'} cx="0.4" cy="0.35" r="0.8">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="100%" stopColor={p.body} />
        </radialGradient>
      </defs>
      <Plate p={p} />
      <circle cx="100" cy="100" r="60" fill={p.crust} />
      {rim.map((pt, i) => (
        <circle key={i} cx={pt.x} cy={pt.y} r="6.5" fill={p.light} opacity="0.9" />
      ))}
      <circle cx="100" cy="100" r="47" fill={'url(#' + id + 'a)'} />
      {[
        [88, 88, 11],
        [114, 96, 9],
        [96, 118, 10],
        [116, 122, 7],
        [78, 110, 7],
      ].map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={p.dot} />
          <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.32} fill="#FFFFFF" opacity="0.4" />
        </g>
      ))}
    </>
  )
}

function Donut({ p, id }) {
  return (
    <>
      <defs>
        <radialGradient id={id + 'a'} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="100%" stopColor={p.crust} />
        </radialGradient>
      </defs>
      <Plate p={p} />
      <circle cx="100" cy="100" r="58" fill={'url(#' + id + 'a)'} />
      <path
        d="M100 44 A56 56 0 0 1 156 100 Q150 118 138 108 Q128 126 114 112 Q102 130 90 114 Q76 128 66 110 Q52 120 44 100 A56 56 0 0 1 100 44 Z"
        fill={p.body}
      />
      <circle cx="100" cy="100" r="21" fill={p.deep} />
      <circle cx="100" cy="100" r="21" fill="none" stroke={p.dot} strokeWidth="2" opacity="0.5" />
      {[
        [74, 72],
        [104, 62],
        [130, 82],
        [62, 96],
        [140, 106],
        [90, 80],
        [118, 98],
      ].map(([x, y], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width="10"
          height="4"
          rx="2"
          fill={i % 2 ? p.light : p.dot}
          transform={'rotate(' + i * 37 + ' ' + (x + 5) + ' ' + (y + 2) + ')'}
        />
      ))}
    </>
  )
}

function Cookie({ p, id }) {
  return (
    <>
      <defs>
        <radialGradient id={id + 'a'} cx="0.38" cy="0.32" r="0.85">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="100%" stopColor={p.crust} />
        </radialGradient>
      </defs>
      <Plate p={p} />
      <path
        d="M100 40 Q136 40 152 68 Q168 96 150 124 Q132 152 100 158 Q66 158 48 130 Q32 102 46 72 Q62 42 100 40 Z"
        fill={'url(#' + id + 'a)'}
      />
      {[
        [82, 76, 8],
        [116, 84, 7],
        [96, 106, 9],
        [122, 118, 6],
        [70, 112, 7],
        [104, 136, 6],
      ].map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={p.dot} />
          <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.3} fill="#FFFFFF" opacity="0.22" />
        </g>
      ))}
    </>
  )
}

function CinnamonRoll({ p, id }) {
  return (
    <>
      <defs>
        <Shade id={id + 'a'} from={p.light} to={p.crust} />
      </defs>
      <Plate p={p} />
      <circle cx="100" cy="100" r="58" fill={'url(#' + id + 'a)'} />
      <path
        d="M100 92 a8 8 0 1 1 -8 8 a16 16 0 1 0 16 -16 a24 24 0 1 0 -24 24 a32 32 0 1 0 32 -32 a40 40 0 1 0 -40 40 a48 48 0 1 0 48 -48"
        fill="none"
        stroke={p.deep}
        strokeWidth="7"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M52 82 Q68 96 60 108 Q86 96 96 112 Q116 98 128 114 Q142 102 150 116"
        stroke={p.light}
        strokeWidth="9"
        fill="none"
        strokeLinecap="round"
        opacity="0.85"
      />
    </>
  )
}

function Macaron({ p, id }) {
  return (
    <>
      <defs>
        <Shade id={id + 'a'} from={p.light} to={p.body} />
      </defs>
      <Plate p={p} />
      <path d="M42 96 Q42 56 100 56 Q158 56 158 96 Z" fill={'url(#' + id + 'a)'} />
      <rect x="42" y="92" width="116" height="8" rx="3" fill={p.crust} opacity="0.7" />
      <rect x="46" y="98" width="108" height="16" rx="6" fill={p.dot} />
      <path d="M42 112 Q42 150 100 150 Q158 150 158 112 Z" fill={p.body} />
      <ellipse cx="82" cy="72" rx="20" ry="8" fill="#FFFFFF" opacity="0.3" />
    </>
  )
}

function PanLoaf({ p, id }) {
  return (
    <>
      <defs>
        <Shade id={id + 'a'} from={p.light} to={p.crust} />
      </defs>
      <Plate p={p} />
      <path
        d="M40 148 L40 96 Q40 58 100 58 Q160 58 160 96 L160 148 Z"
        fill={'url(#' + id + 'a)'}
      />
      <path
        d="M40 148 L40 96 Q40 58 100 58 Q160 58 160 96 L160 148 Z"
        fill="none"
        stroke={p.deep}
        strokeWidth="2"
        opacity="0.3"
      />
      <rect x="40" y="118" width="120" height="6" fill={p.deep} opacity="0.2" />
      {[68, 100, 132].map((x) => (
        <path
          key={x}
          d={'M' + x + ' 66 L' + x + ' 148'}
          stroke={p.deep}
          strokeWidth="2.5"
          opacity="0.22"
        />
      ))}
      <ellipse cx="86" cy="72" rx="26" ry="9" fill={p.light} opacity="0.45" />
    </>
  )
}

function Eclair({ p, id }) {
  return (
    <>
      <defs>
        <Shade id={id + 'a'} from={p.light} to={p.crust} angle={-12} />
      </defs>
      <Plate p={p} />
      <g transform="rotate(-12 100 100)">
        <rect x="26" y="82" width="148" height="42" rx="21" fill={'url(#' + id + 'a)'} />
        <path
          d="M34 88 Q34 74 50 74 L152 74 Q170 74 168 90 Q168 104 150 102 L48 102 Q32 102 34 88 Z"
          fill={p.dot}
        />
        <rect x="52" y="80" width="60" height="7" rx="3.5" fill="#FFFFFF" opacity="0.28" />
        {[62, 92, 122].map((x) => (
          <path
            key={x}
            d={'M' + x + ' 104 q6 8 12 0'}
            stroke={p.dot}
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
          />
        ))}
      </g>
    </>
  )
}

const SHAPES = {
  croissant: Croissant,
  boule: Boule,
  baguette: Baguette,
  cake: LayerCake,
  cupcake: Cupcake,
  tart: Tart,
  donut: Donut,
  cookie: Cookie,
  roll: CinnamonRoll,
  macaron: Macaron,
  loaf: PanLoaf,
  eclair: Eclair,
}

export function PastryArt({ shape = 'croissant', palette = 'butter', className, title }) {
  const uid = 'p' + useId().replace(/:/g, '')
  const Shape = SHAPES[shape] ?? Croissant
  const p = PALETTES[palette] ?? PALETTES.butter

  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role={title ? 'img' : 'presentation'}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      <Shape p={p} id={uid} />
    </svg>
  )
}

export { SHAPES }

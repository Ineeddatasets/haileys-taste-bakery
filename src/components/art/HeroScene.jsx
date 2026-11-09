import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { GrainOverlay } from './GrainOverlay'
import { PastryArt } from './PastryArt'

/* A wheat-field silhouette that anchors the bottom of the frame. */
function WheatField({ className }) {
  const stalks = Array.from({ length: 34 }, (_, i) => ({
    x: 12 + i * 30 + (i % 3) * 7,
    h: 120 + ((i * 37) % 90),
    lean: ((i % 5) - 2) * 2.6,
  }))
  return (
    <svg
      viewBox="0 0 1040 260"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      {stalks.map((s, i) => (
        <g key={i} transform={'translate(' + s.x + ' 260) rotate(' + s.lean + ')'}>
          <path
            d={'M0 0 L0 -' + s.h}
            stroke="#2A1B11"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.5"
          />
          {[0, 1, 2, 3].map((k) => (
            <g key={k}>
              <ellipse
                cx="-5"
                cy={-s.h + 12 + k * 13}
                rx="4.6"
                ry="9"
                fill="#2A1B11"
                opacity="0.45"
                transform={'rotate(-24 -5 ' + (-s.h + 12 + k * 13) + ')'}
              />
              <ellipse
                cx="5"
                cy={-s.h + 12 + k * 13}
                rx="4.6"
                ry="9"
                fill="#2A1B11"
                opacity="0.45"
                transform={'rotate(24 5 ' + (-s.h + 12 + k * 13) + ')'}
              />
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}

/* Slow rising wisps over the oven glow. */
function Steam() {
  const wisps = [
    { left: '18%', delay: 0, dur: 9, w: 90 },
    { left: '34%', delay: 2.4, dur: 11, w: 120 },
    { left: '52%', delay: 1.2, dur: 10, w: 100 },
    { left: '68%', delay: 3.6, dur: 12, w: 140 },
    { left: '82%', delay: 0.8, dur: 9.5, w: 80 },
  ]
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3" aria-hidden="true">
      {wisps.map((w, i) => (
        <span
          key={i}
          className="absolute bottom-0 rounded-full blur-2xl"
          style={{
            left: w.left,
            width: w.w,
            height: w.w * 2.4,
            background:
              'radial-gradient(ellipse at 50% 100%, rgba(255,238,206,0.5), rgba(255,238,206,0) 70%)',
            animation: 'steam ' + w.dur + 's ease-in-out ' + w.delay + 's infinite',
          }}
        />
      ))}
    </div>
  )
}

/**
 * The hero backdrop: an oven-glow gradient mesh, drifting colour blobs,
 * steam, a wheat horizon, and three pastry forms on separate parallax
 * planes. All of it is vector and CSS, nothing is fetched.
 */
export function HeroScene() {
  const ref = useRef(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })

  const slow = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const mid = useTransform(scrollYProgress, [0, 1], ['0%', '34%'])
  const fast = useTransform(scrollYProgress, [0, 1], ['0%', '56%'])
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0.25])

  const still = { y: '0%', opacity: 1 }

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-[#140D08]">
      {/* base oven glow */}
      <motion.div className="absolute inset-0" style={reduced ? still : { y: slow }}>
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(120% 85% at 50% 108%, #F0A63C 0%, #C0521F 26%, #6B2A12 52%, #1E1109 78%, #140D08 100%)',
          }}
        />
        <div
          className="absolute -left-[15%] top-[8%] h-[46vw] w-[46vw] rounded-full blur-[110px]"
          style={{
            background: 'radial-gradient(circle, rgba(232,163,61,0.5), transparent 68%)',
            animation: reduced ? undefined : 'drift 17s ease-in-out infinite',
          }}
        />
        <div
          className="absolute -right-[12%] top-[22%] h-[40vw] w-[40vw] rounded-full blur-[120px]"
          style={{
            background: 'radial-gradient(circle, rgba(200,69,47,0.55), transparent 68%)',
            animation: reduced ? undefined : 'drift 21s ease-in-out 2s infinite reverse',
          }}
        />
      </motion.div>

      <Steam />

      {/* far plane */}
      <motion.div
        className="absolute inset-0"
        style={reduced ? still : { y: fast, opacity: fade }}
        aria-hidden="true"
      >
        <PastryArt
          shape="boule"
          palette="rye"
          className="absolute left-[6%] top-[16%] w-[16vw] min-w-[110px] opacity-25 blur-[3px]"
        />
        <PastryArt
          shape="macaron"
          palette="berry"
          className="absolute right-[9%] top-[12%] w-[12vw] min-w-[90px] opacity-25 blur-[3px]"
        />
      </motion.div>

      {/* near plane */}
      <motion.div
        className="absolute inset-0"
        style={reduced ? still : { y: mid, opacity: fade }}
        aria-hidden="true"
      >
        <PastryArt
          shape="croissant"
          palette="butter"
          className="absolute -left-[7%] bottom-[6%] w-[24vw] min-w-[180px] opacity-40 blur-[1.5px] drop-shadow-[0_30px_60px_rgba(0,0,0,0.5)]"
        />
        <PastryArt
          shape="cake"
          palette="cream"
          className="absolute -right-[5%] bottom-[4%] w-[22vw] min-w-[160px] opacity-40 blur-[1.5px] drop-shadow-[0_30px_60px_rgba(0,0,0,0.5)]"
        />
      </motion.div>

      {/* horizon */}
      <motion.div
        className="absolute inset-x-0 bottom-0 h-[34vh] min-h-[180px]"
        style={reduced ? still : { y: slow }}
        aria-hidden="true"
      >
        <WheatField className="h-full w-full" />
      </motion.div>

      {/* legibility scrim + edge fade into the cream page below */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#140D08]/70 via-transparent to-[#140D08]/70" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#140D08]/75 via-[#140D08]/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ground" />
      <GrainOverlay opacity={0.16} />
    </div>
  )
}

/** The lowercase house wordmark, with a wheat-ear counter in the apostrophe. */
export function Wordmark({ className = '', tone = 'currentColor' }) {
  return (
    <span className={'inline-flex items-baseline ' + className}>
      <span className="font-sans text-[1.05em] leading-none tracking-[-0.045em]">hailey</span>
      {/* the apostrophe, drawn as a single grain of wheat */}
      <svg
        viewBox="0 0 10 14"
        className="mx-[0.045em] h-[0.34em] w-[0.24em] self-start"
        style={{ marginTop: '0.06em' }}
        aria-hidden="true"
      >
        <path d="M5 0 C8.6 3.4 9.4 8 5 14 C0.6 8 1.4 3.4 5 0 Z" fill={tone} />
      </svg>
      <span className="font-sans text-[1.05em] leading-none tracking-[-0.045em]">s</span>
    </span>
  )
}

/** Partner logos, authored rather than borrowed. */
export function PartnerMark({ name, glyph }) {
  return (
    <div className="flex items-center gap-3 text-ink/45 transition-colors duration-300 hover:text-ink">
      <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
        {glyph}
      </svg>
      <span className="text-[0.95rem] font-medium tracking-[-0.02em] whitespace-nowrap">{name}</span>
    </div>
  )
}

export const PARTNER_GLYPHS = {
  farm: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M4 26h24" />
      <path d="M8 26V14l8-6 8 6v12" />
      <path d="M13 26v-7h6v7" />
    </g>
  ),
  mill: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="16" cy="16" r="3" />
      <path d="M16 13V4M16 19v9M13 16H4M19 16h9" />
    </g>
  ),
  bean: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <ellipse cx="16" cy="16" rx="8" ry="11" transform="rotate(28 16 16)" />
      <path d="M11 21c4-4 6-6 10-10" />
    </g>
  ),
  dairy: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M12 5h8v4l4 6v12H8V15l4-6z" />
      <path d="M8 19h16" />
    </g>
  ),
  honey: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M16 4l10 6v12l-10 6-10-6V10z" />
      <path d="M16 12l5 3v6l-5 3-5-3v-6z" />
    </g>
  ),
}

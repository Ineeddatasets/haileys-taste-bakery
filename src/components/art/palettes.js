/**
 * Every pastry is drawn from the same geometry set and re-coloured, so
 * eighteen products do not mean eighteen hand-drawn files.
 */
export const PALETTES = {
  butter: { crust: '#C8813A', body: '#EFC076', light: '#F8DEAB', deep: '#8E5620', dot: '#6B3B14' },
  rye:    { crust: '#8A5A34', body: '#C08B55', light: '#DDB183', deep: '#5C3719', dot: '#3F2510' },
  choco:  { crust: '#5A3220', body: '#7E4628', light: '#A0653E', deep: '#3A1E12', dot: '#2A140B' },
  berry:  { crust: '#B33B54', body: '#DD6A80', light: '#F0A2B0', deep: '#7C2439', dot: '#5A182A' },
  matcha: { crust: '#5E7C42', body: '#8AA765', light: '#B4CB92', deep: '#3F5A2B', dot: '#2C401C' },
  cream:  { crust: '#D9B98C', body: '#F2DFC0', light: '#FBF1DD', deep: '#A98A5E', dot: '#7A6140' },
  ube:    { crust: '#6B4A97', body: '#9A79C4', light: '#C4AEE0', deep: '#4A3169', dot: '#33204A' },
  citrus: { crust: '#D08A1E', body: '#F0B94A', light: '#F9D98C', deep: '#9A5F0F', dot: '#6E4308' },
}

export const PALETTE_KEYS = Object.keys(PALETTES)

/**
 * Chart colour tokens.
 *
 * CATEGORICAL is a fixed order, assigned by slot and never cycled. These five
 * hexes were checked with the palette validator against the #FFFCF7 chart
 * surface and pass all six checks clean:
 *
 *   lightness band PASS · chroma floor PASS · CVD separation PASS
 *   (worst adjacent pair blue/red, deltaE 18.0 protanopia)
 *   normal-vision floor PASS (worst 23.5) · contrast vs surface PASS (all >= 3:1)
 *
 * Do not hand-edit a value here without re-running the validator. Slot order is
 * the colourblind-safety mechanism, so never reorder to suit a legend.
 */
export const CATEGORICAL = ['#C8452F', '#1D6FA8', '#B87D14', '#7B5EA7', '#5F8B3E']

/** Category id to fixed slot. Colour follows the entity, never its rank. */
export const CATEGORY_COLOR = {
  bread: CATEGORICAL[0],
  pastry: CATEGORICAL[1],
  cake: CATEGORICAL[2],
  cookie: CATEGORICAL[3],
  drink: CATEGORICAL[4],
}

/** One hue for magnitude. Bar length carries the value; colour does not. */
export const SEQUENTIAL = '#C8452F'

/** Reserved for state only, and always shipped with an icon and a label. */
export const STATUS = {
  good: '#2F7A46',
  warning: '#C2870B',
  critical: '#B3261E',
}

export const CHART_SURFACE = '#FFFCF7'
export const GRID = '#DDD4C4'
export const AXIS_TEXT = '#8A7D72'

/** Fixed mark specs, shared by every chart so they read as one system. */
export const MARK = {
  barMax: 24,
  radius: 4,
  gap: 2,
  line: 2,
}

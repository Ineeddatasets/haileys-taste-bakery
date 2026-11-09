/**
 * How many shelf units one of a size uses. The API sends this with every
 * size; demo data derives it from the size id, matching the backend seed.
 */
const SIZE_UNITS = { box4: 4, box6: 6, box9: 9, box12: 12, pair: 2, tray: 6 }

export function sizeUnits(size) {
  return size?.units ?? SIZE_UNITS[size?.id] ?? 1
}

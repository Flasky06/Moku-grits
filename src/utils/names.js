// Tidies the capitals in names typed in Admin or imported from Excel, so "smart cameras" is
// saved as "Smart Cameras". Only words in small letters change: "JBL", "iPhone" or "PowerBox"
// stay as typed. Storage and battery sizes get their usual form: "128gb" → "128GB".

// Written their own way, however they were typed ("tv" and "Tv" both become "TV").
const KNOWN = Object.fromEntries(
  [
    'TV', 'TVs', 'USB', 'LED', 'LCD', 'RGB', 'HDMI', 'HD', 'UHD', 'WiFi', 'GPS', 'CCTV', 'NFC', 'SIM', 'SD', 'SSD', 'HDD', 'PC', 'FM', 'AI', 'ANC', 'PD',
    'mAh', 'GB', 'TB', 'HP', 'JBL', 'LG', 'TCL', 'iPhone', 'iPhones', 'iPad', 'iPads', 'iPod', 'iOS', 'MacBook', 'AirPods',
  ].map((word) => [word.toLowerCase(), word]),
)

// Stay small unless they come first.
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'or', 'the', 'to', 'with', 'x', 'mm', 'cm', 'm', 'kg', 'g'])

function tidyWord(word, isFirst) {
  const lower = word.toLowerCase()
  // All small, or only the first letter capital (as phone keyboards do).
  const isPlain = word.slice(1) === lower.slice(1)
  if (isPlain && Object.hasOwn(KNOWN, lower)) return KNOWN[lower]
  if (word !== lower || (SMALL.has(word) && !isFirst)) return word
  return word.charAt(0).toUpperCase() + word.slice(1)
}

export function tidyName(name) {
  // Hyphens and slashes split words too: "over-ear" → "Over-Ear".
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .split(/([\s/-])/)
    .map((part, i) => tidyWord(part, i === 0))
    .join('')
    .replace(/(\d)(gb|tb|mb|mah)\b/gi, (_, digit, unit) => digit + (/^mah$/i.test(unit) ? 'mAh' : unit.toUpperCase()))
}

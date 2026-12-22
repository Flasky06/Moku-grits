// "Open now" / "Closed" for the shop, worked out in Nairobi time whatever the visitor's clock says.

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const minutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
// "08:30" → "8:30"
const show = (hhmm) => hhmm.replace(/^0/, '')

function nairobiNow(now) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  )
  return { day: SHORT_DAYS.indexOf(parts.weekday), time: Number(parts.hour) * 60 + Number(parts.minute) }
}

const hoursFor = (hours, day) => hours.find((h) => h.dayNumbers?.includes(day) && h.open && h.close)

/** Returns { open, text }, e.g. { open: true, text: 'Open now · closes 21:30' }. */
export function openStatus(hours, now = new Date()) {
  const { day, time } = nairobiNow(now)
  const today = hoursFor(hours, day)
  if (today && time >= minutes(today.open) && time < minutes(today.close)) {
    return { open: true, text: `Open now · closes ${show(today.close)}` }
  }
  for (let ahead = 0; ahead < 7; ahead++) {
    const d = (day + ahead) % 7
    const h = hoursFor(hours, d)
    if (!h || (ahead === 0 && time >= minutes(h.open))) continue
    const when = ahead === 0 ? 'today' : ahead === 1 ? 'tomorrow' : DAY_NAMES[d]
    return { open: false, text: `Closed · opens ${when} at ${show(h.open)}` }
  }
  return { open: false, text: 'Closed' }
}

/** Opening hours for search engines (schema.org OpeningHoursSpecification). */
export function openingHoursJsonLd(hours) {
  return hours
    .filter((h) => h.open && h.close)
    .map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.dayNumbers.map((d) => DAY_NAMES[d]), opens: h.open, closes: h.close }))
}

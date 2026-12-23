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
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  )
  // Midnight UTC of the Nairobi date, so days can be added without time zone surprises.
  const date = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day))
  return { date, day: SHORT_DAYS.indexOf(parts.weekday), time: Number(parts.hour) * 60 + Number(parts.minute) }
}

const DAY_MS = 24 * 60 * 60 * 1000
const hoursFor = (hours, day) => hours.find((h) => h.dayNumbers?.includes(day) && h.open && h.close)

/**
 * Returns { open, text }, e.g. { open: true, text: 'Open now · closes 21:30' }.
 * `closedDates`: holidays as 'YYYY-MM-DD', closed all day.
 */
export function openStatus(hours, closedDates = [], now = new Date()) {
  const { date, day, time } = nairobiNow(now)
  const hoursOn = (ahead) =>
    closedDates.includes(new Date(date + ahead * DAY_MS).toISOString().slice(0, 10)) ? undefined : hoursFor(hours, (day + ahead) % 7)
  const today = hoursOn(0)
  if (today && time >= minutes(today.open) && time < minutes(today.close)) {
    return { open: true, text: `Open now · closes ${show(today.close)}` }
  }
  for (let ahead = 0; ahead < 7; ahead++) {
    const d = (day + ahead) % 7
    const h = hoursOn(ahead)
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

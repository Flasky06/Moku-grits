// The four colours of the logo mark, cycled where a set of items gets one colour each
// (selling points, category groups, admin stats). Full class names so Tailwind keeps them.
export const ACCENTS = [
  { solid: 'bg-accent-teal', soft: 'bg-accent-teal/15', text: 'text-accent-teal' },
  { solid: 'bg-accent-orange', soft: 'bg-accent-orange/15', text: 'text-accent-orange' },
  { solid: 'bg-accent-blue', soft: 'bg-accent-blue/15', text: 'text-accent-blue' },
  { solid: 'bg-accent-magenta', soft: 'bg-accent-magenta/15', text: 'text-accent-magenta' },
]

export const accentAt = (index) => ACCENTS[index % ACCENTS.length]

export const ACCENT = { teal: ACCENTS[0], orange: ACCENTS[1], blue: ACCENTS[2], magenta: ACCENTS[3] }

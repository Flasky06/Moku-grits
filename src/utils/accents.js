// The four colours of the logo mark, cycled where a set of items gets one colour each
// (selling points, category groups, admin stats). Full class names so Tailwind keeps them.
//   bright – the logo colour itself, for decoration only (dots, stripes)
//   strong – a deeper shade that's readable on white or a pale tint: text, icons,
//            and backgrounds behind white icons
//   soft   – pale tint for icon backgrounds; pair with `strong` text
export const ACCENTS = [
  { bright: 'bg-accent-teal', strong: 'bg-accent-teal-strong', soft: 'bg-accent-teal/15', text: 'text-accent-teal-strong' },
  { bright: 'bg-accent-orange', strong: 'bg-accent-orange-strong', soft: 'bg-accent-orange/15', text: 'text-accent-orange-strong' },
  { bright: 'bg-accent-blue', strong: 'bg-accent-blue', soft: 'bg-accent-blue/15', text: 'text-accent-blue' },
  { bright: 'bg-accent-magenta', strong: 'bg-accent-magenta', soft: 'bg-accent-magenta/15', text: 'text-accent-magenta' },
]

export const accentAt = (index) => ACCENTS[index % ACCENTS.length]

export const ACCENT = { teal: ACCENTS[0], orange: ACCENTS[1], blue: ACCENTS[2], magenta: ACCENTS[3] }

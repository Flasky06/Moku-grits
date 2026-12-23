// Renders product descriptions with light formatting, without any raw HTML:
//   ## Heading        → heading (a short line with no full stop that's followed
//                       by more text, e.g. "Night Vision", also counts as one)
//   - item / * item   → bullet list
//   **bold**          → bold
//   blank line        → new paragraph
// A long paragraph typed as one block is split into short paragraphs of a few
// sentences so it's easier to read, especially on phones. With `lead`, the
// first paragraph is shown darker as an introduction.

// Split after . ! or ? when the next sentence starts with a capital or a digit
// (so "e.g. this" and "2.5mm" stay whole).
// Written without a lookbehind, (?<=…): iPhones before iOS 16.4 can't read one, and
// a single unreadable pattern stops the whole site from loading.
const SENTENCE_END = /([.!?])\s+(?=[A-Z0-9"“(])/g
const splitSentences = (text) => text.replace(SENTENCE_END, '$1\n').split('\n')
const LONG_PARAGRAPH = 320 // characters
const TARGET_LENGTH = 220 // aim for paragraphs about this long

// Short, title-like line: "Night Vision", "Motion Detection & Alerts".
function looksLikeHeading(line) {
  return line.length <= 70 && /^[A-Z0-9]/.test(line) && !/[.!?,;:]$/.test(line)
}

function splitLongParagraph(line) {
  if (line.length <= LONG_PARAGRAPH) return [line]
  const chunks = []
  let current = ''
  for (const sentence of splitSentences(line)) {
    current = current ? `${current} ${sentence}` : sentence
    if (current.length >= TARGET_LENGTH) {
      chunks.push(current)
      current = ''
    }
  }
  if (current) {
    // Don't leave a short tail on its own.
    if (chunks.length && current.length < TARGET_LENGTH / 2) chunks[chunks.length - 1] += ` ${current}`
    else chunks.push(current)
  }
  return chunks
}

function inline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={i} className="font-semibold text-ink">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  )
}

function toBlocks(text) {
  const blocks = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    const last = blocks[blocks.length - 1]
    if (!line) {
      blocks.push({ type: 'break' })
    } else if (/^#{1,3}\s+/.test(line)) {
      blocks.push({ type: 'heading', text: line.replace(/^#{1,3}\s+/, '') })
    } else if (/^[-*•]\s+/.test(line)) {
      const item = line.replace(/^[-*•]\s+/, '')
      if (last?.type === 'list') last.items.push(item)
      else blocks.push({ type: 'list', items: [item] })
    } else if (last?.type === 'paragraph') {
      last.lines.push(line)
    } else {
      blocks.push({ type: 'paragraph', lines: [line] })
    }
  }
  return blocks
    .filter((b) => b.type !== 'break')
    .flatMap((b, i, all) => {
      if (b.type !== 'paragraph' || !looksLikeHeading(b.lines[0])) return [b]
      if (b.lines.length > 1) return [{ type: 'heading', text: b.lines[0] }, { type: 'paragraph', lines: b.lines.slice(1) }]
      const next = all[i + 1]
      return next && next.type !== 'heading' ? [{ type: 'heading', text: b.lines[0] }] : [b]
    })
    .flatMap((b) =>
      b.type === 'paragraph' && b.lines.length === 1
        ? splitLongParagraph(b.lines[0]).map((text) => ({ type: 'paragraph', lines: [text] }))
        : [b],
    )
}

export default function FormattedText({ text, lead = false, className = '' }) {
  if (!text?.trim()) return null

  const blocks = toBlocks(text)
  // Keep the lead-in to one sentence: split it off a long first paragraph.
  const first = blocks[0]
  if (lead && first?.type === 'paragraph' && first.lines.length === 1 && first.lines[0].length > 160) {
    const [opening, ...rest] = splitSentences(first.lines[0])
    if (rest.length) blocks.splice(0, 1, { type: 'paragraph', lines: [opening] }, { type: 'paragraph', lines: [rest.join(' ')] })
  }

  return (
    <div className={`space-y-3.5 leading-relaxed text-ink-muted ${className}`}>
      {blocks.map((block, i) => {
        if (block.type === 'heading') {
          return (
            <h3 key={i} className="pt-2 font-display text-base font-semibold text-ink first:pt-0">
              {inline(block.text)}
            </h3>
          )
        }
        if (block.type === 'list') {
          return (
            <ul key={i} className="list-disc space-y-1 pl-5 marker:text-brand">
              {block.items.map((item, j) => (
                <li key={j}>{inline(item)}</li>
              ))}
            </ul>
          )
        }
        return (
          <p key={i} className={lead && i === 0 ? 'text-[1.05rem] font-medium text-ink' : undefined}>
            {block.lines.map((line, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {inline(line)}
              </span>
            ))}
          </p>
        )
      })}
    </div>
  )
}

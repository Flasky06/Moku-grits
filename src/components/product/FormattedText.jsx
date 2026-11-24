// Renders product descriptions with light formatting, without any raw HTML:
//   ## Heading        → heading
//   - item / * item   → bullet list
//   **bold**          → bold
//   blank line        → new paragraph
// Plain text with none of these shows exactly as typed.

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
  return blocks.filter((b) => b.type !== 'break')
}

export default function FormattedText({ text, className = '' }) {
  if (!text?.trim()) return null

  return (
    <div className={`space-y-3 leading-relaxed text-ink-muted ${className}`}>
      {toBlocks(text).map((block, i) => {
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
          <p key={i}>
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

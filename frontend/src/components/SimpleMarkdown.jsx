// Renders the small markdown subset AI summaries use (headings, bold, numbered/bulleted lists, rules)
// as React elements. No HTML is injected, so model output can't add markup.
function inline(text) {
  text = text.replace(/\$([^$\n]+)\$/g, '$1') // models sometimes wrap numbers in LaTeX
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
  )
}

export default function SimpleMarkdown({ text }) {
  const blocks = []
  let list = null
  const flush = () => { if (list) { blocks.push(list); list = null } }
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim()
    if (!line) return flush()
    if (/^-{3,}$/.test(line)) { flush(); blocks.push(<hr key={i} />); return }
    const h = line.match(/^#{1,6}\s+(.*)$/)
    if (h) { flush(); blocks.push(<h3 key={i}>{inline(h[1])}</h3>); return }
    const ol = line.match(/^\d+[.)]\s+(.*)$/)
    const ul = line.match(/^[-*•]\s+(.*)$/)
    if (ol || ul) {
      const tag = ol ? 'ol' : 'ul'
      if (!list || list.tag !== tag) { flush(); list = { tag, items: [], key: i } }
      list.items.push(<li key={i}>{inline((ol || ul)[1])}</li>)
      return
    }
    flush()
    blocks.push(<p key={i}>{inline(line)}</p>)
  })
  flush()
  return (
    <div className="md">
      {blocks.map((b) => (b && b.tag ? (b.tag === 'ol' ? <ol key={b.key}>{b.items}</ol> : <ul key={b.key}>{b.items}</ul>) : b))}
    </div>
  )
}

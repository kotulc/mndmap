/**
 * Shared markdown → text helpers used when building page metadata:
 * plain text, word count, reading time, outbound links, and heading trees.
 */
const MIN_LEVEL = 2
const MAX_LEVEL = 3


function plain_text(text) {
  /** Reduce markdown to plain prose: drop code fences and markdown syntax characters. */
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*`[\]()!|>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}


function first_paragraph(markdown, max = 280) {
  /** First prose paragraph as plain text, length-capped for index listings.
   *  Link labels are kept; URLs and markdown punctuation are dropped. */
  const blocks = String(markdown || '').replace(/\r\n?/g, '\n').split(/\n\s*\n/)
  for (const block of blocks) {
    const trimmed = block.trim()
    if (!trimmed || /^#{1,6}\s/.test(trimmed) || /^```/.test(trimmed)) continue
    // MDX's imports, exports and components are code, not prose
    if (/^(import\s.*['"]|export\s+(const|default|function)|<[A-Z])/.test(trimmed)) continue
    const text = plain_text(trimmed.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'))
    if (!text) continue
    if (text.length <= max) return text
    const cut = text.slice(0, max)
    const sp = cut.lastIndexOf(' ')
    return `${(sp > 160 ? cut.slice(0, sp) : cut).trim()}…`
  }
  return null
}


function word_count(text) {
  /** Count prose words (length > 1), ignoring code and markdown syntax. */
  return plain_text(text).split(' ').filter(w => w.length > 1).length
}


function reading_time(text) {
  /** Estimate reading time in minutes at 200 wpm (minimum 1). */
  return Math.max(1, Math.round(word_count(text) / 200))
}


function extract_links(content) {
  /** Collect unique outbound markdown link hrefs for the Related sidebar.
   *
   *  Rules:
   *  - Ignore fenced code blocks (example YAML/URLs must not become Related links)
   *  - Only `[text](href)` markdown links — not bare URLs, not images
   *  - Skip fragment-only (`#theme`), mailto:, tel:, javascript:
   *  - Internal paths: keep path only (drop #fragment); strip trailing slash
   *  - External: keep http(s) URLs from intentional markdown links
   *  - Relative leftovers are ignored (ingest rewrites them to absolute first)
   */
  const text = String(content || '').replace(/```[\s\S]*?```/g, ' ')
  const links = new Set()

  for (const m of text.matchAll(/(?<!\!)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    let href = m[1]
    if (!href) continue
    if (href.startsWith('#')) continue
    if (/^(mailto:|tel:|javascript:)/i.test(href)) continue

    if (/^https?:\/\//i.test(href)) {
      links.add(href.replace(/[.,;:!?)]+$/, ''))
      continue
    }

    if (href.startsWith('/')) {
      const path = href.split('#')[0].replace(/\/$/, '') || '/'
      links.add(path)
    }
  }

  return [...links]
}


function section_tree(body) {
  /** Parse a page body (title removed) into a nested section tree by heading level.
   *  Returns { intro, sections }: intro is text before the first section heading;
   *  sections nest ## > ### with deeper headings folded into their content. */
  const roots = []
  const stack = []
  const intro = []
  let in_fence = false

  for (const line of String(body || '').replace(/\r\n?/g, '\n').split('\n')) {
    if (/^```/.test(line)) in_fence = !in_fence
    const m = in_fence ? null : line.match(/^(#{1,6})\s+(.+)$/)
    const level = m ? m[1].length : 0

    if (m && level >= MIN_LEVEL && level <= MAX_LEVEL) {
      const node = { name: m[2].trim(), type: 'section', level, _lines: [], children: [] }
      while (stack.length && stack[stack.length - 1].level >= level) stack.pop()
      ;(stack.length ? stack[stack.length - 1].children : roots).push(node)
      stack.push(node)
    } else if (stack.length) {
      stack[stack.length - 1]._lines.push(line)
    } else {
      intro.push(line)
    }
  }

  const finalize = n => { n.content = n._lines.join('\n').trim(); delete n._lines; n.children.forEach(finalize) }
  roots.forEach(finalize)
  return { intro: intro.join('\n').trim(), sections: roots }
}


module.exports = {
  MIN_LEVEL, MAX_LEVEL, plain_text, first_paragraph, word_count, reading_time, extract_links, section_tree,
}

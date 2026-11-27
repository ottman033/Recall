// Local keyword retrieval over memories. Runs entirely on the device, so the AI
// only ever receives the few memories selected here, never the whole collection.
const STOP = new Set(('a an the and or of to in on for with about my me i we you is are was were be been do did does what which who whom how when where why ' +
  'show find tell give list all any everything related regarding notes note memories memory previous saved have has had it its this that these those from at by as into plan planned discuss discussed mention mentioned').split(' '))

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const words = (s) => norm(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const stem = (t) => { let x = t.length > 5 ? t.replace(/(ing|ed)$/, '') : t; return x.length > 3 ? x.replace(/s$/, '') : x }

export const queryTerms = (q) => [...new Set(words(q).filter((t) => t.length > 1 && !STOP.has(t)).map(stem))]
export const wantsTasks = (q) => /\b(deadline|deadlines|due|tasks?|todo|to-do|remind\w*)\b/i.test(q)

function hits(text, wordSet, term) {
  if (term.length <= 3) return wordSet.has(term) ? 1 : 0
  return text.split(term).length - 1
}

export function retrieve(query, memories, { k = 5, includeArchived = false } = {}) {
  const terms = queryTerms(query)
  if (!terms.length) return []
  const out = []
  for (const m of memories) {
    if (m.isArchived && !includeArchived) continue
    const f = { title: norm(m.title), tags: norm((m.tags || []).join(' ')), category: norm(m.category), summary: norm(m.summary), content: norm(m.content) }
    const w = Object.fromEntries(Object.entries(f).map(([key, v]) => [key, new Set(words(v))]))
    let score = 0
    const matched = []
    for (const t of terms) {
      const s = (hits(f.title, w.title, t) ? 3 : 0) + (hits(f.tags, w.tags, t) ? 3 : 0) + (hits(f.category, w.category, t) ? 2 : 0) +
        (hits(f.summary, w.summary, t) ? 1.5 : 0) + (hits(f.content, w.content, t) ? 1 + Math.min(hits(f.content, w.content, t), 3) * 0.3 : 0)
      if (s) { score += s; matched.push(t) }
    }
    if (score) out.push({ memory: m, score: score * (1 + matched.length / terms.length), matched })
  }
  return out.sort((a, b) => b.score - a.score).slice(0, k)
}

export function snippet(memory, terms, len = 180) {
  const text = memory.summary || memory.content
  const i = terms.map((t) => norm(text).indexOf(t)).filter((x) => x >= 0).sort((a, b) => a - b)[0] ?? 0
  const start = Math.max(0, i - 40)
  return (start ? '…' : '') + text.slice(start, start + len).trim() + (start + len < text.length ? '…' : '')
}

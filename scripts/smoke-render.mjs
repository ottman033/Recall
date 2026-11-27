// Server-render every route through the real providers and layout. Effects do not run
// (no IndexedDB/DOM), so this catches import errors and render-time crashes, not behavior.
import { createServer } from 'vite'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import assert from 'node:assert/strict'

globalThis.window = { matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {} }
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const m = (p) => server.ssrLoadModule(p)
const [{ default: App }, { AuthProvider }, { MemoryProvider }, { AIProvider }] = await Promise.all([m('/src/App.jsx'), m('/src/context/AuthContext.jsx'), m('/src/context/MemoryContext.jsx'), m('/src/context/AIContext.jsx')])

const ROUTES = { '/': 'Welcome back', '/memories': 'My Memories', '/favorites': 'Favorites', '/archive': 'Archived Memories',
  '/tasks': 'Recall', '/search': 'Smart Search', '/assistant': 'AI Assistant', '/settings': 'Settings', '/welcome': 'Remember everything', '/login': 'Sign in', '/register': 'Create your account', '/reset-password': 'Reset your password', '/nope': 'Page not found' }
let failed = 0
for (const [path, text] of Object.entries(ROUTES)) {
  try {
    const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(AuthProvider, null, h(MemoryProvider, null, h(AIProvider, null, h(App))))))
    assert.ok(html.includes(text), `expected "${text}"`)
    console.log('ok  ', path)
  } catch (e) { failed++; console.log('FAIL', path, e.message) }
}
// The editor waits for local data to load, which never happens during server rendering, so render its form directly.
try {
  const { EditorForm } = await m('/src/pages/MemoryEditor.jsx')
  const html = renderToString(h(MemoryRouter, { initialEntries: ['/memories/new'] }, h(AuthProvider, null, h(MemoryProvider, null, h(AIProvider, null, h(EditorForm))))))
  assert.ok(html.includes('New memory') && html.includes('AI assist'))
  console.log('ok   editor form (with AI panel)')
} catch (e) { failed++; console.log('FAIL editor form', e.message) }
await server.close()
process.exit(failed ? 1 : 0)

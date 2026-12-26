import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const app = read('../components/aegis-ops.tsx')
const modules = read('../lib/aegisops-modules.ts')
const assistant = read('../components/ai-help-assistant.tsx')
const lab = read('../components/ai-lab-workspace.tsx')
const system = read('../components/system-workspaces.tsx')
const workspace = read('../components/aegisops-workspace.tsx')

test('every sidebar destination has a concrete page or demo-module renderer', () => {
  const navBlock = app.match(/const navItems = \[([\s\S]*?)\n\]/u)?.[1] ?? ''
  const navLabels = [...navBlock.matchAll(/label:\s*'([^']+)'/gu)].map((match) => match[1])
  const explicitPages = [...app.matchAll(/activePage === '([^']+)'/gu)].map((match) => match[1])
  const modulePages = [...modules.matchAll(/^\s{2}'([^']+)':\s*\{/gmu)].map((match) => match[1])
  const missing = navLabels.filter((label) => !explicitPages.includes(label) && !modulePages.includes(label))
  assert.deepEqual(missing, [])
  assert.ok(app.includes("activePage === 'Integrations'"))
  assert.ok(app.includes("activePage === 'Documentation'"))
})

test('external site links always open a new tab with noopener protection', () => {
  const sources = [app, assistant, lab, system]
  const links = sources.flatMap((source) => [...source.matchAll(/<a\b([^>]*)>/gsu)].map((match) => match[1]))
    .filter((attributes) => /href=["']https?:\/\//u.test(attributes))
  assert.ok(links.length >= 10, 'expected the Colab, Jupyter, AI Studio, Ollama, docs and profile links')
  for (const attributes of links) {
    assert.match(attributes, /target=["']_blank["']/u)
    assert.match(attributes, /rel=["'][^"']*noopener[^"']*["']/u)
  }
})

test('assistant handoff only includes analyzer metadata, not raw submitted input', () => {
  assert.match(app, /The original text and encoded text were not shared/u)
  assert.match(app, /The original prompt text was not shared/u)
  assert.match(app, /Ask AI to explain this result/u)
  assert.match(workspace, /The raw indicator value was not shared/u)
  assert.match(workspace, /This file was hashed in the browser, not uploaded/u)
})

test('event details button has an explicit click handler', () => {
  const start = app.indexOf('className="expand-btn"')
  const end = app.indexOf('</button>', start)
  assert.ok(start >= 0 && end > start)
  const buttonSource = app.slice(start, end)
  assert.match(buttonSource, /onClick=/u)
  assert.match(buttonSource, /stopPropagation/u)
  assert.match(buttonSource, /setExpanded/u)
})

test('notebook download is a valid notebook and routes into AI help', () => {
  assert.match(lab, /nbformat:\s*4/u)
  assert.match(lab, /aegisops-defensive-security-lab\.ipynb/u)
  assert.match(lab, /onOpenAssistant/u)
  assert.match(app, /onOpenAssistant=\{\(\) => setActivePage\('AI Help Assistant'\)\}/u)
})

test('Integrations performs read-only GET checks only', () => {
  assert.match(system, /fetch\('\/api\/aegis\/status', \{ method: 'GET'/u)
  assert.match(system, /fetch\('\/api\/aegis\/assistant', \{ method: 'GET'/u)
  assert.doesNotMatch(system, /method:\s*'POST'|method:\s*'PUT'|method:\s*'DELETE'/u)
})

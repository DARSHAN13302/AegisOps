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
const tenantContext = read('../lib/server/tenant-context.ts')
const statusRoute = read('../app/api/aegis/status/route.ts')
const assistantRoute = read('../app/api/aegis/assistant/route.ts')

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
  assert.match(workspace, /file was not uploaded/u)
  assert.match(workspace, /Do not include the digest or file metadata/u)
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

test('the local analyzers are connected to their action handlers', () => {
  assert.match(app, /const testInput = \(\) => \{/u)
  assert.match(app, /const result = reviewInput\(input\)/u)
  assert.match(app, /onClick=\{testInput\}/u)
  assert.match(app, /const analyzePrompt = \(\) => \{/u)
  assert.match(app, /const result = reviewPrompt\(prompt\)/u)
  assert.match(app, /onClick=\{analyzePrompt\}/u)
  assert.match(workspace, /onSubmit=\{submitIndicator\}/u)
  assert.match(workspace, /validateIndicator\(indicatorType, indicator\)/u)
})

test('voice controls provide locale selection, secure-context and microphone support', () => {
  assert.match(assistant, /en-IN/u)
  assert.match(assistant, /hi-IN/u)
  assert.match(assistant, /kn-IN/u)
  assert.match(assistant, /window\.isSecureContext/u)
  assert.match(assistant, /SpeechRecognition/u)
  assert.match(assistant, /speechSynthesis/u)
  const config = read('../next.config.mjs')
  assert.match(config, /microphone=\(self\)/u)
})

test('Gemini remains server-side, stateless and restricted to the approved model list', () => {
  const route = read('../app/api/aegis/assistant/route.ts')
  const helpers = read('../lib/aegisops-assistant.ts')
  assert.match(route, /process\.env\.GEMINI_API_KEY/u)
  assert.match(route, /store:\s*false/u)
  assert.match(route, /resolveGeminiModel\(process\.env\.GEMINI_MODEL\)/u)
  assert.match(helpers, /gemini-3\.1-flash-lite/u)
  assert.match(helpers, /FREE_TIER_GEMINI_MODELS/u)
  assert.doesNotMatch(assistant, /NEXT_PUBLIC_GEMINI_API_KEY/u)
})

test('the local analyzers are wired to their click and submit handlers', () => {
  assert.match(app, /const testInput = \(\) => \{/u)
  assert.match(app, /const result = reviewInput\(input\)/u)
  assert.match(app, /onClick=\{testInput\}/u)
  assert.match(app, /const analyzePrompt = \(\) => \{/u)
  assert.match(app, /const result = reviewPrompt\(prompt\)/u)
  assert.match(app, /onClick=\{analyzePrompt\}/u)
  assert.match(workspace, /onSubmit=\{submitIndicator\}/u)
  assert.match(workspace, /validateIndicator\(indicatorType, indicator\)/u)
})

test('voice controls have locale selection and secure-origin permission support', () => {
  assert.match(assistant, /en-IN/u)
  assert.match(assistant, /hi-IN/u)
  assert.match(assistant, /kn-IN/u)
  assert.match(assistant, /window\.isSecureContext/u)
  assert.match(assistant, /SpeechRecognition/u)
  assert.match(assistant, /speechSynthesis/u)
  const config = read('../next.config.mjs')
  assert.match(config, /microphone=\(self\)/u)
})

test('monochrome theme and safe downloads are wired', () => {
  const css = read('../app/globals.css')
  assert.match(css, /color-scheme:\s*light/u)
  assert.match(css, /background:#080808/u)
  assert.match(css, /--background:#f5f5f5/u)
  assert.match(app, /document\.body\.appendChild\(link\)/u)
  assert.match(app, /link\.click\(\)/u)
  assert.match(app, /window\.setTimeout\(\(\) => URL\.revokeObjectURL\(url\)/u)
  assert.match(lab, /document\.body\.appendChild\(anchor\)/u)
  assert.match(lab, /nbformat:\s*4/u)
})

test('Gemini remains server-side, stateless and restricted to the model allowlist', () => {
  const route = read('../app/api/aegis/assistant/route.ts')
  const helpers = read('../lib/aegisops-assistant.ts')
  assert.match(route, /process\.env\.GEMINI_API_KEY/u)
  assert.match(route, /store:\s*false/u)
  assert.match(route, /resolveGeminiModel\(process\.env\.GEMINI_MODEL\)/u)
  assert.match(helpers, /gemini-3\.1-flash-lite/u)
  assert.match(helpers, /FREE_TIER_GEMINI_MODELS/u)
  assert.doesNotMatch(assistant, /NEXT_PUBLIC_GEMINI_API_KEY/u)
})


test('diagnostic GET routes use a SELECT-only existing-tenant context', () => {
  const contextStart = tenantContext.indexOf('export async function getExistingTenantContext()')
  assert.ok(contextStart >= 0)
  const readOnlyContext = tenantContext.slice(contextStart)
  assert.match(readOnlyContext, /\.select\(/u)
  assert.doesNotMatch(readOnlyContext, /\.insert\(|\.update\(|\.delete\(|db\.transaction/u)
  assert.match(statusRoute, /getExistingTenantContext\(\)/u)

  const getStart = assistantRoute.indexOf('export async function GET()')
  const postStart = assistantRoute.indexOf('export async function POST')
  assert.ok(getStart >= 0 && postStart > getStart)
  assert.match(assistantRoute.slice(getStart, postStart), /getExistingTenantContext\(\)/u)
  assert.match(assistantRoute.slice(postStart), /getTenantContext\(\)/u)
})

test('assistant endpoint reads request bodies through the bounded stream helper', () => {
  assert.match(assistantRoute, /readBoundedRequestBody\(request, MAX_BODY_BYTES\)/u)
  assert.doesNotMatch(assistantRoute, /await request\.text\(\)/u)
})


const robotsRoute = read('../app/robots.ts')
const legacyWorkspaceRoute = read('../app/workspace/page.tsx')

test('robots metadata route is present and excludes authenticated API paths', () => {
  assert.match(robotsRoute, /userAgent:\s*'\\*'/u)
  assert.match(robotsRoute, /allow:\s*'\\/'/u)
  assert.match(robotsRoute, /disallow:\s*\\['\\/api\\/'\\]/u)
})

test('legacy workspace URL redirects through the authenticated root route', () => {
  assert.match(legacyWorkspaceRoute, /redirect\\('\\/'\\)/u)
})

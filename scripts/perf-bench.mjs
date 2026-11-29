#!/usr/bin/env node
// Lab performance benchmark for the authenticated app (zero dependencies: Node WebSocket + CDP).
// Targets a production `next start` that proxies to the deterministic visual fixture API.
//   PERF_BASE_URL=http://localhost:3010 node scripts/perf-bench.mjs <label> [--runs 5] [--cpu 4]
// Reads fixture credentials from /tmp/posmivo-visual-fixture.json in-process (never printed/stored).
// Writes artifacts/performance/<label>/bench-cpu<N>.json. Never submits payments or closes shifts.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const label = args[0] ?? 'baseline';
const opt = (k, d) => { const i = args.indexOf(k); return i > -1 ? Number(args[i + 1]) : d; };
const RUNS = opt('--runs', 5);
const CPU = opt('--cpu', 1);
const BASE = process.env.PERF_BASE_URL ?? 'http://localhost:3010';
const fixture = JSON.parse(fs.readFileSync('/tmp/posmivo-visual-fixture.json', 'utf8'));
const OUT = path.join('artifacts/performance', label);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function chromeBin() {
  const root = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  for (const d of fs.readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse())
    for (const p of ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
      'chrome-mac/Chromium.app/Contents/MacOS/Chromium'])
      if (fs.existsSync(path.join(root, d, p))) return path.join(root, d, p);
  throw Error('Chromium not found');
}

class Cdp {
  constructor(url) { this.url = url; this.id = 0; this.pending = new Map(); this.handlers = []; }
  async connect() {
    this.ws = new WebSocket(this.url);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(String(e.data));
      if (m.id && this.pending.has(m.id)) {
        const p = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? p.rej(Error(m.error.message)) : p.res(m.result);
      } else if (m.method) for (const h of this.handlers) h(m);
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => { this.pending.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  async eval(js) {
    const r = await this.send('Runtime.evaluate', { expression: `(async () => { ${js} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
}

async function launch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'posmivo-perf-'));
  const port = 9900 + Math.floor(Math.random() * 90);
  const proc = spawn(chromeBin(), ['--headless=new', '--no-first-run', '--disable-background-networking',
    '--disable-extensions', '--no-default-browser-check', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, 'about:blank'],
    { stdio: 'ignore' });
  let ws;
  for (let i = 0; i < 80 && !ws; i++) {
    await sleep(150);
    ws = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json())
      .then((l) => l.find((t) => t.type === 'page')?.webSocketDebuggerUrl).catch(() => undefined);
  }
  const c = new Cdp(ws); await c.connect();
  for (const d of ['Page', 'Runtime', 'Network', 'Performance']) await c.send(`${d}.enable`);
  c.close = () => { proc.kill('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); };
  return c;
}

// Observers injected before any page script: LCP, CLS, long tasks, event timing (trusted input only).
const OBSERVE = `(() => { const v = window.__perf = { lcp: 0, cls: 0, long: [], events: [] };
  const o = (type, f, extra) => { try { new PerformanceObserver((l) => l.getEntries().forEach(f)).observe({ type, buffered: true, ...extra }); } catch {} };
  o('largest-contentful-paint', (e) => { v.lcp = e.startTime; });
  o('layout-shift', (e) => { if (!e.hadRecentInput) v.cls += e.value; });
  o('longtask', (e) => v.long.push([e.startTime, e.duration]));
  o('event', (e) => v.events.push([e.name, e.startTime, e.duration, e.processingStart - e.startTime, e.processingEnd - e.processingStart]), { durationThreshold: 16 });
  try { sessionStorage.setItem('posmivo:splash-seen', '1'); } catch {} })();`;

async function waitFor(c, js, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await c.eval(js).catch(() => false)) return true; await sleep(30); }
  return false;
}

// Trusted click at the element's centre; resolves when `done` predicate holds. Returns wall ms + event timing.
async function tap(c, selectorJs, done, settle = 'requestAnimationFrame') {
  const box = await c.eval(`const el = ${selectorJs}; if (!el) return null; el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };`);
  if (!box) return null;
  await c.eval(`window.__perf.events.length = 0; return 1`);
  const t0 = performance.now();
  await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 });
  await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 });
  const ok = await waitFor(c, done, 10000);
  await c.eval(`await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); return 1`);
  const wall = performance.now() - t0;
  await sleep(120);
  const ev = await c.eval(`return window.__perf.events.filter((e) => /pointer|click|mouse/.test(e[0]))`);
  return { ok, wall, inp: ev.reduce((m, e) => Math.max(m, e[2]), 0) };
}

async function typeText(c, sel, text, done) {
  await c.eval(`const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length); el.focus(); el.select?.(); window.__perf.events.length = 0; return 1`);
  const t0 = performance.now();
  for (const ch of text) await c.send('Input.dispatchKeyEvent', { type: 'char', text: ch });
  const ok = await waitFor(c, done, 10000);
  const wall = performance.now() - t0;
  await sleep(150);
  const ev = await c.eval(`return window.__perf.events.filter((e) => /key|input|beforeinput/.test(e[0]))`);
  return { ok, wall, inp: ev.reduce((m, e) => Math.max(m, e[2]), 0) };
}

const nav = (label) => `[...document.querySelectorAll('button.navItem')].find((b) => b.textContent.trim().startsWith(${JSON.stringify(label)}))`;
const SCREENS = [['dashboard', 'Ringkasan'], ['cashier', 'Kasir'], ['orders', 'Pesanan'], ['shifts', 'Shift & kas'],
  ['catalog', 'Menu & resep'], ['inventory', 'Persediaan'], ['reports', 'Laporan'], ['team', 'Tim & akses'],
  ['settings', 'Pengaturan'], ['audit', 'Jejak aktivitas']];
const settled = `!document.querySelector('[aria-busy="true"], .vdSkeletonRow, [class*="Skeleton"]')`;

async function login(c) {
  await c.send('Page.navigate', { url: `${BASE}/offline` });
  await waitFor(c, `return document.readyState === 'complete'`);
  const s = await c.eval(`return (await fetch('/api/auth/login', { method: 'POST', credentials: 'include',
    headers: { 'content-type': 'application/json' }, body: JSON.stringify(${JSON.stringify({ email: fixture.email, password: fixture.password })}) })).status`);
  if (s !== 200) throw Error(`BLOCKED: fixture login HTTP ${s}`);
}

function netTracker(c) {
  const reqs = new Map();
  c.handlers.push((m) => {
    if (m.method === 'Network.responseReceived') reqs.set(m.params.requestId, { url: m.params.response.url, type: m.params.type, bytes: 0, start: m.params.timestamp });
    if (m.method === 'Network.loadingFinished' && reqs.has(m.params.requestId)) reqs.get(m.params.requestId).bytes = m.params.encodedDataLength;
  });
  return { reset: () => reqs.clear(), list: () => [...reqs.values()] };
}

function summarize(list) {
  const by = (t) => list.filter((r) => r.type === t);
  const sum = (a) => a.reduce((s, r) => s + r.bytes, 0);
  const api = list.filter((r) => r.url.includes('/api/'));
  const dup = Object.entries(api.reduce((m, r) => ((m[r.url.split('?')[0]] = (m[r.url.split('?')[0]] ?? 0) + 1), m), {})).filter(([, n]) => n > 1);
  return { requests: list.length, jsBytes: sum(by('Script')), cssBytes: sum(by('Stylesheet')), imgBytes: sum(by('Image')),
    fontBytes: sum(by('Font')), apiRequests: api.length, apiPaths: api.map((r) => new URL(r.url).pathname), duplicateApi: dup, totalBytes: sum(list) };
}

async function heap(c) {
  await c.send('HeapProfiler.collectGarbage').catch(() => {});
  const { metrics } = await c.send('Performance.getMetrics');
  const g = (n) => metrics.find((m) => m.name === n)?.value;
  return { jsHeapUsedMB: +(g('JSHeapUsedSize') / 1048576).toFixed(2), nodes: g('Nodes'), listeners: g('JSEventListeners'), documents: g('Documents') };
}

async function oneRun(viewport) {
  const c = await launch();
  const net = netTracker(c);
  try {
    await c.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await c.send('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Jakarta' });
    await c.send('Emulation.setDeviceMetricsOverride', { width: viewport[0], height: viewport[1], deviceScaleFactor: 1, mobile: viewport[0] < 1024 });
    await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await c.send('Page.addScriptToEvaluateOnNewDocument', { source: OBSERVE });
    const r = { viewport: viewport.join('x') };

    // Cold unauthenticated login screen.
    net.reset();
    await c.send('Page.navigate', { url: `${BASE}/` });
    await waitFor(c, `return document.readyState === 'complete' && !!document.querySelector('input, button')`);
    await sleep(1500);
    r.login = { ...(await c.eval(`const n = performance.getEntriesByType('navigation')[0];
      const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
      return { ttfb: n.responseStart - n.startTime, navStart: n.startTime, fcp, lcp: __perf.lcp, cls: __perf.cls, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd,
        tbt: __perf.long.filter(([s]) => s > fcp).reduce((t, [, d]) => t + Math.max(0, d - 50), 0), longTasks: __perf.long.length }`)),
      ...summarize(net.list()) };

    // Authenticated shell, warm HTTP cache from login screen (same build assets).
    await login(c);
    net.reset();
    await c.send('Page.navigate', { url: `${BASE}/` });
    const shellOk = await waitFor(c, `return document.querySelectorAll('button.navItem').length > 0 || !!document.querySelector('.mobileBottomNav')`, 20000);
    await waitFor(c, `return ${settled}`, 15000);
    await sleep(1500);
    r.shell = { ok: shellOk, ...(await c.eval(`const n = performance.getEntriesByType('navigation')[0];
      const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
      return { ttfb: n.responseStart - n.startTime, navStart: n.startTime, fcp, lcp: __perf.lcp, cls: __perf.cls, load: n.loadEventEnd,
        tbt: __perf.long.filter(([s]) => s > fcp).reduce((t, [, d]) => t + Math.max(0, d - 50), 0), longTasks: __perf.long.length }`)),
      ...summarize(net.list()), heap: await heap(c) };

    if (viewport[0] >= 1024) {
      // Navigation latency per screen (click nav until no skeleton).
      r.nav = {};
      for (const [k, labelTxt] of SCREENS) {
        net.reset();
        const t = await tap(c, nav(labelTxt), `return document.querySelector('button.navItem[aria-current="page"]')?.textContent.trim().startsWith(${JSON.stringify(labelTxt)}) && ${settled}`);
        await sleep(400);
        const s = summarize(net.list());
        r.nav[k] = t && { ...t, apiRequests: s.apiRequests, duplicateApi: s.duplicateApi, nodes: await c.eval(`return document.getElementsByTagName('*').length`) };
      }
    }

    // Cashier interactions.
    if (viewport[0] >= 1024) await tap(c, nav('Kasir'), `return !!document.querySelector('button[class*="cardTrigger"]')`);
    else {
      await tap(c, `[...document.querySelectorAll('.mobileBottomNav a, .mobileBottomNav button')].find((b) => /kasir/i.test(b.textContent + (b.getAttribute('aria-label') ?? '')))`,
        `return !!document.querySelector('button[class*="cardTrigger"]')`);
    }
    await sleep(800);
    const cards = `document.querySelectorAll('button[class*="cardTrigger"]').length`;
    // Sum of the per-card "N di keranjang" pills: changes on every successful add.
    const total = `[...document.querySelectorAll('[aria-label$=" di keranjang"]')].reduce((n, e) => n + parseInt(e.getAttribute('aria-label')), 0)`;
    const ix = {};
    // Mobile: search lives in a sheet opened from the top app bar action.
    if (viewport[0] < 1024) {
      ix.searchOpen = await tap(c, `[...document.querySelectorAll('button[aria-label="Cari produk kasir"]')].find((e) => e.getClientRects().length)`,
        `return [...document.querySelectorAll('input[aria-label="Cari produk kasir"]')].some((e) => e.getClientRects().length)`);
    }
    ix.search = await typeText(c, 'input[aria-label="Cari produk kasir"]', 'Americano', `return ${cards} === 1`);
    ix.searchClear = await typeText(c, 'input[aria-label="Cari produk kasir"]', '', `return 1`);
    await c.eval(`const el = [...document.querySelectorAll('input[aria-label="Cari produk kasir"]')].find((e) => e.getClientRects().length);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ''); el.dispatchEvent(new Event('input', { bubbles: true })); return 1`);
    await waitFor(c, `return ${cards} > 1`);
    ix.category = await tap(c, `document.querySelector('button.categoryCardBtn:not(.selected):not(.categoryFavBtn)')`,
      `return !!document.querySelector('button.categoryCardBtn.selected:not(.categoryFavBtn)') `);
    ix.categoryAll = await tap(c, `document.querySelector('button.categoryCardBtn')`, `return ${cards} > 6`);
    const before = await c.eval(`return ${total}`);
    ix.addFirst = await tap(c, `document.querySelectorAll('button[class*="cardTrigger"]')[0]`, `return (${total}) !== ${before}`);
    // Rapid repeat adds: 10 trusted clicks on alternating products.
    const rapid = [];
    for (let i = 0; i < 10; i++) {
      const prev = await c.eval(`return ${total}`);
      rapid.push(await tap(c, `document.querySelectorAll('button[class*="cardTrigger"]')[${i % 4}]`, `return (${total}) !== ${prev}`));
    }
    ix.addRapid = rapid;
    r.cashier = { cards: await c.eval(`return ${cards}`), nodes: await c.eval(`return document.getElementsByTagName('*').length`), ix, heap: await heap(c) };
    // Clean the cart draft; nothing is submitted.
    await c.eval(`for (const k of Object.keys(localStorage)) if (/draft|cart/i.test(k)) localStorage.removeItem(k); return 1`);
    return r;
  } finally { c.close(); }
}

async function soak(cycles) {
  const c = await launch();
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await c.send('Page.addScriptToEvaluateOnNewDocument', { source: OBSERVE });
    await login(c);
    await c.send('Page.navigate', { url: `${BASE}/` });
    await waitFor(c, `return document.querySelectorAll('button.navItem').length > 0`, 20000);
    await sleep(2000);
    const samples = [{ cycle: 0, t: 0, ...(await heap(c)) }];
    const t0 = Date.now(); let interactions = 0;
    for (let i = 1; i <= cycles; i++) {
      for (const [, l] of SCREENS) { await tap(c, nav(l), `return document.querySelector('button.navItem[aria-current="page"]')?.textContent.trim().startsWith(${JSON.stringify(l)})`); interactions++; }
      await tap(c, nav('Kasir'), `return !!document.querySelector('button[class*="cardTrigger"]')`);
      for (let k = 0; k < 5; k++) { await tap(c, `document.querySelectorAll('button[class*="cardTrigger"]')[${k}]`, 'return 1'); interactions++; }
      // Clear the local draft through storage + reload-free path: remove via "Kurangi" buttons.
      for (let g = 0; g < 12; g++) {
        const more = await c.eval(`const b = [...document.querySelectorAll('button[aria-label^="Kurangi "]')].find((e) => e.getClientRects().length); if (!b) return false; b.click(); return true`);
        if (!more) break; interactions++; await sleep(30);
      }
      samples.push({ cycle: i, t: Date.now() - t0, ...(await heap(c)) });
      process.stdout.write('s');
    }
    return { cycles, interactions, durationMs: Date.now() - t0, samples };
  } finally { c.close(); }
}
if (args.includes('--soak')) {
  fs.mkdirSync(OUT, { recursive: true });
  const r = await soak(opt('--soak', 20));
  fs.writeFileSync(path.join(OUT, 'soak.json'), JSON.stringify(r, null, 1));
  const a = r.samples[1], z = r.samples.at(-1);
  console.log(`\nsoak ${r.cycles} cycles, ${r.interactions} interactions, ${(r.durationMs / 1000).toFixed(0)}s; heap ${a.jsHeapUsedMB}->${z.jsHeapUsedMB} MB, nodes ${a.nodes}->${z.nodes}, listeners ${a.listeners}->${z.listeners}`);
  process.exit(0);
}

const median = (a) => { const s = a.filter((x) => typeof x === 'number').sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
fs.mkdirSync(OUT, { recursive: true });
const all = {};
for (const vp of [[1440, 900], [390, 844]]) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) { runs.push(await oneRun(vp)); process.stdout.write('.'); }
  all[vp.join('x')] = runs;
}
const env = { label, base: BASE, runs: RUNS, cpuThrottle: CPU, network: 'none (loopback)', cache: 'cold profile per run; shell after login warm',
  chrome: chromeBin().split('/').slice(-5)[0], node: process.version, dataset: 'visual fixture: 12 products, 4 categories, 7 days history', date: new Date().toISOString() };
fs.writeFileSync(path.join(OUT, `bench-cpu${CPU}.json`), JSON.stringify({ env, all }, null, 1));
// Compact medians.
const pick = (runs, f) => { const v = runs.map((r) => { try { return f(r); } catch { return null; } }); return { med: median(v), min: Math.min(...v.filter(Number.isFinite)), max: Math.max(...v.filter(Number.isFinite)) }; };
const sum = {};
for (const [vp, runs] of Object.entries(all)) {
  const s = (sum[vp] = {});
  for (const k of ['ttfb', 'fcp', 'lcp', 'cls', 'tbt', 'jsBytes', 'cssBytes', 'requests']) s[`login.${k}`] = pick(runs, (r) => r.login[k]);
  for (const k of ['fcp', 'lcp', 'cls', 'tbt', 'longTasks', 'jsBytes', 'apiRequests', 'requests']) s[`shell.${k}`] = pick(runs, (r) => r.shell[k]);
  s['shell.heapMB'] = pick(runs, (r) => r.shell.heap.jsHeapUsedMB);
  s['shell.nodes'] = pick(runs, (r) => r.shell.heap.nodes);
  for (const [k] of SCREENS) { s[`nav.${k}.wall`] = pick(runs, (r) => r.nav?.[k]?.wall); s[`nav.${k}.inp`] = pick(runs, (r) => r.nav?.[k]?.inp); s[`nav.${k}.api`] = pick(runs, (r) => r.nav?.[k]?.apiRequests); }
  for (const k of ['search', 'category', 'categoryAll', 'addFirst']) { s[`cashier.${k}.wall`] = pick(runs, (r) => r.cashier.ix[k].wall); s[`cashier.${k}.inp`] = pick(runs, (r) => r.cashier.ix[k].inp); }
  s['cashier.addRapid.inpMax'] = pick(runs, (r) => Math.max(...r.cashier.ix.addRapid.map((x) => x.inp)));
  s['cashier.addRapid.wallMed'] = pick(runs, (r) => median(r.cashier.ix.addRapid.map((x) => x.wall)));
  s['cashier.heapMB'] = pick(runs, (r) => r.cashier.heap.jsHeapUsedMB);
  s['cashier.nodes'] = pick(runs, (r) => r.cashier.nodes);
}
fs.writeFileSync(path.join(OUT, `summary-cpu${CPU}.json`), JSON.stringify({ env, sum }, null, 1));
console.log(`\n${path.join(OUT, `summary-cpu${CPU}.json`)}`);

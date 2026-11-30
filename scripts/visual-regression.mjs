#!/usr/bin/env node
/**
 * Posmivo — Automated Visual Regression & Isolated Login Verification Runner
 *
 * Uses local Chromium/Chrome via Chrome DevTools Protocol (CDP) with Node's
 * built-in WebSocket and zlib PNG decoder (zero extra runtime dependencies).
 * Runs in an isolated temporary user-data-dir so it never touches BrowserOS Neo
 * or any user session cookies, never performs live transactions, and never
 * triggers physical printers.
 *
 * Usage:
 *   node scripts/visual-regression.mjs            # Compare against baselines
 *   node scripts/visual-regression.mjs --update   # Record baselines after visual review
 *   node scripts/visual-regression.mjs --capture-only <dir>  # Save fresh renders for visual inspection
 *   VISUAL_AUTH_EMAIL=.. VISUAL_AUTH_PASSWORD=.. node scripts/visual-regression.mjs --auth
 *       # Also cover authenticated screens/states (local test account only; never commit credentials)
 *   pnpm visual:fixture   # deterministic seeded server (throwaway DB, frozen clock) on :3002
 *   node scripts/visual-regression.mjs --auth --fixture                       # compare auth baselines
 *   node scripts/visual-regression.mjs --auth --fixture --candidate <dir>     # baseline candidate package
 *   node scripts/visual-regression.mjs --approve <dir>                        # reviewed candidate -> baselines
 *   node scripts/visual-regression.mjs --self-test                            # failure-mode checks, no browser
 * --update never writes auth baselines.
 * Failures write <id>.expected/.actual/.diff.png to artifacts/ui-verification/visual-regression/.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
let BASE_URL = (process.env.VISUAL_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const BASELINES_DIR = path.join(ROOT, 'tests', 'visual-baselines');
const DIFFS_DIR = path.join(ROOT, 'artifacts', 'ui-verification', 'visual-regression');
const MAX_DIFF_RATIO = Number(process.env.VISUAL_MAX_DIFF_RATIO || '0.004'); // 0.4% pixel tolerance

const args = process.argv.slice(2);
const argValue = (flag) => (args.indexOf(flag) >= 0 ? args[args.indexOf(flag) + 1] : null);
const updateMode = args.includes('--update');
const candidateDir = argValue('--candidate');
// A candidate is a capture-only run plus a manifest that --approve verifies.
const captureOnlyDir = argValue('--capture-only') ?? candidateDir;
const runLoginAudit = args.includes('--login-audit');
const runAuth = args.includes('--auth');
// --fixture: target the deterministic server from `pnpm visual:fixture` (seeded throwaway DB, frozen
// clock). Credentials come from its 0600 tmp file, never from source or argv.
const FIXTURE_FILE = '/tmp/posmivo-visual-fixture.json';
const fixture = args.includes('--fixture') && fs.existsSync(FIXTURE_FILE) ? JSON.parse(fs.readFileSync(FIXTURE_FILE, 'utf8')) : null;
if (args.includes('--fixture') && !fixture) {
  console.error('BLOCKED: --fixture needs `pnpm visual:fixture` running (missing /tmp/posmivo-visual-fixture.json).');
  process.exit(2);
}

function findChromeBinary() {
  if (process.env.VISUAL_CHROME_BIN && fs.existsSync(process.env.VISUAL_CHROME_BIN)) {
    return process.env.VISUAL_CHROME_BIN;
  }
  const home = os.homedir();
  const pwRoot = path.join(home, 'Library', 'Caches', 'ms-playwright');
  const candidates = [];
  if (fs.existsSync(pwRoot)) {
    for (const entry of fs.readdirSync(pwRoot).sort().reverse()) {
      if (entry.startsWith('chromium_headless_shell-')) {
        for (const arch of ['chrome-headless-shell-mac-arm64', 'chrome-headless-shell-mac-x64', 'chrome-linux']) {
          candidates.push(path.join(pwRoot, entry, arch, 'chrome-headless-shell'));
        }
      }
    }
  }
  candidates.push(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
  );
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Minimal Pure-Node PNG Decoder (RGBA 8-bit) for Deterministic Pixel Diffing
// ---------------------------------------------------------------------------
function decodePng(buf) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buf.subarray(0, 8).compare(sig) !== 0) {
    throw new Error('Invalid PNG signature');
  }
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (pos < buf.length) {
    const length = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    const data = buf.subarray(pos + 8, pos + 8 + length);
    pos += 12 + length;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType})`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const out = Buffer.alloc(width * height * 4);
  const prev = Buffer.alloc(stride);
  const curr = Buffer.alloc(stride);

  function paeth(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  }

  let inPos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[inPos++];
    for (let i = 0; i < stride; i++) {
      const x = raw[inPos++];
      const a = i >= bpp ? curr[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let val = x;
      if (filter === 1) val = (x + a) & 0xff;
      else if (filter === 2) val = (x + b) & 0xff;
      else if (filter === 3) val = (x + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (x + paeth(a, b, c)) & 0xff;
      curr[i] = val;
    }
    curr.copy(prev);
    const rowOut = y * width * 4;
    for (let x = 0; x < width; x++) {
      const si = x * bpp;
      const di = rowOut + x * 4;
      out[di] = curr[si];
      out[di + 1] = curr[si + 1];
      out[di + 2] = curr[si + 2];
      out[di + 3] = bpp === 4 ? curr[si + 3] : 255;
    }
  }
  return { width, height, data: out };
}

function encodePng({ width, height, data }) {
  const chunk = (type, body) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(body.length);
    const tb = Buffer.concat([Buffer.from(type, 'ascii'), body]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(tb));
    return Buffer.concat([len, tb, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) data.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function diffPngBuffers(baselineBuf, actualBuf) {
  if (baselineBuf.equals(actualBuf)) {
    return { widthMatch: true, diffPixels: 0, totalPixels: 1, diffRatio: 0 };
  }
  const a = decodePng(baselineBuf);
  const b = decodePng(actualBuf);
  if (a.width !== b.width || a.height !== b.height) {
    return {
      widthMatch: false,
      diffPixels: Math.max(a.width * a.height, b.width * b.height),
      totalPixels: Math.max(a.width * a.height, b.width * b.height),
      diffRatio: 1,
      dims: `${a.width}x${a.height} vs ${b.width}x${b.height}`,
    };
  }
  const totalPixels = a.width * a.height;
  let diffPixels = 0;
  // Diff image: changed pixels in red over a faded copy of the baseline.
  const mask = Buffer.alloc(a.data.length);
  for (let i = 0; i < a.data.length; i += 4) {
    const dr = Math.abs(a.data[i] - b.data[i]);
    const dg = Math.abs(a.data[i + 1] - b.data[i + 1]);
    const db = Math.abs(a.data[i + 2] - b.data[i + 2]);
    const da = Math.abs(a.data[i + 3] - b.data[i + 3]);
    // Per-channel tolerance 8 to ignore subpixel font anti-aliasing jitter
    if (dr > 8 || dg > 8 || db > 8 || da > 8) {
      diffPixels++;
      mask[i] = 255;
      mask[i + 1] = 0;
      mask[i + 2] = 0;
    } else {
      const g = 255 - ((255 - ((a.data[i] + a.data[i + 1] + a.data[i + 2]) / 3)) >> 2);
      mask[i] = mask[i + 1] = mask[i + 2] = g;
    }
    mask[i + 3] = 255;
  }
  return {
    widthMatch: true,
    diffPixels,
    totalPixels,
    diffRatio: diffPixels / totalPixels,
    diffPng: () => encodePng({ width: a.width, height: a.height, data: mask }),
  };
}

// ---------------------------------------------------------------------------
// Minimal CDP Client over Node Built-in WebSocket
// ---------------------------------------------------------------------------
class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.seq = 0;
    this.pending = new Map();
    this.events = [];
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression: `(async () => { ${expression} })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Evaluation failed');
    }
    return res.result?.value;
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      // Ignore close error
    }
  }
}

async function launchIsolatedChrome(chromeBin) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'posmivo-visual-'));
  const port = 9300 + Math.floor(Math.random() * 600);
  const proc = spawn(
    chromeBin,
    [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--disable-background-networking',
      // Byte-stable raster: no LCD subpixel text, no colour-profile drift, no font hinting variance.
      '--disable-lcd-text',
      '--force-color-profile=srgb',
      '--font-render-hinting=none',
      '--disable-default-apps',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );

  let targetWs = null;
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) {
          targetWs = page.webSocketDebuggerUrl;
          break;
        }
      }
    } catch {
      // Wait for Chromium CDP startup
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  if (!targetWs) {
    proc.kill('SIGKILL');
    fs.rmSync(userDataDir, { recursive: true, force: true });
    throw new Error('Timed out waiting for isolated Chromium CDP endpoint');
  }

  const client = new CdpClient(targetWs);
  await client.connect();
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Network.enable');

  return {
    client,
    cleanup: () => {
      client.close();
      try {
        proc.kill('SIGTERM');
      } catch {
        // Ignore
      }
      setTimeout(() => {
        try {
          fs.rmSync(userDataDir, { recursive: true, force: true });
        } catch {
          // Ignore
        }
      }, 250);
    },
  };
}

// ---------------------------------------------------------------------------
// Deterministic Visual Scenarios
// ---------------------------------------------------------------------------
const SCENARIOS = [
  { id: 'login-desktop-light', path: '/', width: 1440, height: 900, mobile: false, theme: 'light', waitFor: 'main' },
  { id: 'login-desktop-dark', path: '/', width: 1440, height: 900, mobile: false, theme: 'dark', waitFor: 'main' },
  { id: 'login-tablet-dark', path: '/', width: 768, height: 1024, mobile: true, theme: 'dark', waitFor: 'main' },
  { id: 'login-mobile-light', path: '/', width: 390, height: 844, mobile: true, theme: 'light', waitFor: 'main' },
  { id: 'login-mobile-dark', path: '/', width: 390, height: 844, mobile: true, theme: 'dark', waitFor: 'main' },
  { id: 'design-system-desktop-light', path: '/dev/design-system', width: 1440, height: 900, mobile: false, theme: 'light', waitFor: 'h1' },
  { id: 'design-system-desktop-dark', path: '/dev/design-system', width: 1440, height: 900, mobile: false, theme: 'dark', waitFor: 'h1' },
  { id: 'design-system-mobile-dark', path: '/dev/design-system', width: 390, height: 844, mobile: true, theme: 'dark', waitFor: 'h1' },
  { id: 'offline-desktop-light', path: '/offline', width: 1440, height: 900, mobile: false, theme: 'light', waitFor: 'h1, h2, main' },
  { id: 'offline-desktop-dark', path: '/offline', width: 1440, height: 900, mobile: false, theme: 'dark', waitFor: 'h1, h2, main' },
  { id: 'offline-mobile-dark', path: '/offline', width: 390, height: 844, mobile: true, theme: 'dark', waitFor: 'h1, h2, main' },
];

async function captureScenario(client, scenario) {
  await client.send('Emulation.setDeviceMetricsOverride', {
    width: scenario.width,
    height: scenario.height,
    deviceScaleFactor: 1,
    mobile: scenario.mobile,
  });
  await client.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: scenario.theme },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  });

  // Default mode is Light since 7882ce8; pin 'system' so prefers-color-scheme drives each scenario + skip splash animation cleanly for visual consistency
  await client.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      try {
        localStorage.setItem('pos:theme', 'system');
        sessionStorage.setItem('posmivo:splash-seen', '1');
      } catch (e) {}
    `,
  });

  client.events = [];
  await client.send('Page.navigate', { url: `${BASE_URL}${scenario.path}` });

  // Wait for DOM ready + splash dismissal + fonts loaded + target selector
  for (let i = 0; i < 60; i++) {
    const ready = await client.eval(`
      if (document.readyState !== 'complete') return false;
      const target = document.querySelector(${JSON.stringify(scenario.waitFor)});
      if (!target) return false;
      // Wait for loading skeleton/splash overlay to finish
      const splash = document.querySelector('[class*="splash"][class*="visible"], [data-splash="active"]');
      if (splash) return false;
      // On login route, wait for auth terminal check to finish (form or pin pad present)
      if (${JSON.stringify(scenario.path)} === '/') {
        const hasLoginUi = !!document.querySelector('form, input[type="email"], [role="group"][aria-label*="PIN" i], button');
        if (!hasLoginUi) return false;
      }
      await document.fonts.ready;
      return true;
    `);
    if (ready) break;
    await new Promise((r) => setTimeout(r, 150));
  }

  // Wait two animation frames + small settle for layout & images
  await client.eval(`
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    // Hide Next.js dev indicator portal in deterministic visual baselines only
    const portal = document.querySelector('nextjs-portal');
    if (portal) portal.style.display = 'none';
  `);
  await new Promise((r) => setTimeout(r, 250));

  const metrics = await client.eval(`
    const portal = document.querySelector('nextjs-portal');
    const badge = portal?.shadowRoot?.querySelector('[data-next-badge]');
    const hasErr = badge?.getAttribute('data-error') === 'true';
    return {
      mode: document.documentElement.dataset.themeMode || null,
      theme: document.documentElement.dataset.theme || null,
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      hasHydrationBadge: hasErr,
      h1: document.querySelector('h1')?.textContent?.trim()?.slice(0, 60) || null,
    };
  `);

  const shot = await client.send('Page.captureScreenshot', { format: 'png' });
  const pngBuf = Buffer.from(shot.data, 'base64');
  return { pngBuf, metrics };
}

// ---------------------------------------------------------------------------
// Authenticated scenarios. Credentials come only from VISUAL_AUTH_EMAIL / VISUAL_AUTH_PASSWORD;
// the session lives in the throwaway Chromium profile. Steps only open views, sheets and
// dialogs and edit the local cart draft: nothing is submitted, paid, printed or closed.
// ponytail: data-bound screens (live bills, greeting by hour) need a fixed seed DB for stable
// pixel baselines; until then record them with --update right after a reviewed run.
// ---------------------------------------------------------------------------
if (fixture) BASE_URL = fixture.baseUrl;
const AUTH_EMAIL = fixture?.email ?? process.env.VISUAL_AUTH_EMAIL;
const AUTH_PASSWORD = fixture?.password ?? process.env.VISUAL_AUTH_PASSWORD;

// Pins the page clock to the fixture instant (greeting, header date, relative times) and the
// timezone/locale to the outlet's. Time still advances from there so timers keep working.
async function pinClock(client) {
  if (!fixture) return;
  await client.send('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Jakarta' });
  await client.send('Emulation.setLocaleOverride', { locale: 'id-ID' });
  await client.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(() => { const offset = ${Date.parse(fixture.now)} - Date.now(); const RealDate = Date;
      class FixedDate extends RealDate { constructor(...a) { super(...(a.length ? a : [RealDate.now() + offset])); }
        static now() { return RealDate.now() + offset; } }
      globalThis.Date = FixedDate; })();`,
  });
}

// Console errors, uncaught exceptions and failed requests seen since the last call.
function takeConsoleErrors(client) {
  const errs = client.events
    .filter((e) => (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') || e.method === 'Runtime.exceptionThrown')
    .map((e) => {
      const d = e.params.exceptionDetails;
      const msg = (d?.exception?.description || d?.text || e.params.args?.map((a) => a.value ?? a.description ?? '').join(' ') || '').split('\n')[0].slice(0, 140);
      return d ? `${msg} @ ${(d.url || `script ${d.scriptId}`).slice(-50)}:${d.lineNumber}` : msg;
    })
    // Offline state intentionally fails fetches; React dev-only hints are not app errors.
    .filter((m) => !/Failed to fetch|ERR_INTERNET_DISCONNECTED|Download the React DevTools/i.test(m));
  client.events = [];
  return errs;
}
const AUTH_DIR = path.join(BASELINES_DIR, 'auth');
const AUTH_SCREENS = [
  ['dashboard', 'Ringkasan'],
  ['cashier', 'Kasir'],
  ['orders', 'Pesanan'],
  ['shifts', 'Shift & kas'],
  ['catalog', 'Menu & resep'],
  ['inventory', 'Persediaan'],
  ['reports', 'Laporan'],
  ['team', 'Tim & akses'],
  ['settings', 'Pengaturan'],
  ['audit', 'Jejak aktivitas'],
];
const AUTH_VIEWPORTS = [
  ['mobile', 390, 844, true],
  ['mobile-land', 844, 390, true],
  ['tablet', 768, 1024, true],
  ['tablet-land', 1024, 768, true],
  ['desktop', 1440, 900, false],
  ['desktop-portrait', 1080, 1920, false],
];
// VISUAL_ONLY=a,b limits a run to matching ids while debugging; never use it for a verdict.
const only = (id) => !process.env.VISUAL_ONLY || process.env.VISUAL_ONLY.split(',').some((p) => id.startsWith(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clickJs = (selector, textRe) =>
  `const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.getClientRects().length && ${
    textRe ? `${textRe}.test((e.getAttribute('aria-label') || '') + ' ' + e.textContent)` : 'true'
  }); if (!el) return false; el.click(); return true;`;
const typeJs = (selector, value) =>
  `const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false;
   Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)});
   el.dispatchEvent(new Event('input', { bubbles: true })); return true;`;
const AUTH_STATES = [
  { id: 'cashier-search', screen: 'Kasir', steps: [typeJs('input[aria-label="Cari produk kasir"]', 'Americano')] },
  { id: 'cashier-empty-search', screen: 'Kasir', steps: [typeJs('input[aria-label="Cari produk kasir"]', 'zzqx-tidak-ada')] },
  { id: 'cashier-category', screen: 'Kasir', steps: [clickJs('button.categoryCardBtn:not(.selected):not(.categoryFavBtn)')] },
  { id: 'cashier-cart', screen: 'Kasir', steps: [clickJs('button[class*="cardTrigger"]')] },
  { id: 'cashier-checkout', screen: 'Kasir', steps: [
      clickJs('button[class*="cardTrigger"]'),
      clickJs('button', /jenis pesanan/i),
      clickJs('[role="option"]', /^\s*bawa pulang\s*$/i),
      clickJs('button', /periksa\s*&\s*bayar/i),
    ], expect: 'dialog.modalDialog[open]' },
  { id: 'orders-detail', screen: 'Pesanan', steps: [clickJs('button', /^\s*detail\s*$/i)], expect: 'dialog.modalDialog[open]' },
  { id: 'notifications-sheet', screen: 'Ringkasan', steps: [clickJs('button[aria-label^="Notifikasi"][aria-haspopup="dialog"]')], expect: '.notificationPanel' },
  { id: 'offline-error', screen: 'Ringkasan', offline: true, expect: '[class*="offline" i], [role="status"], [role="alert"]' },
];

async function waitFor(client, js, tries = 40, gap = 150) {
  for (let i = 0; i < tries; i++) {
    if (await client.eval(js).catch(() => false)) return true;
    await sleep(gap);
  }
  return false;
}

async function authLogin(client) {
  await client.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `try { sessionStorage.setItem('posmivo:splash-seen', '1'); } catch (e) {}`,
  });
  await client.send('Page.navigate', { url: `${BASE_URL}/offline` });
  await waitFor(client, `return document.readyState === 'complete'`);
  return client.eval(`
    const r = await fetch('/api/auth/login', { method: 'POST', credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(${JSON.stringify({ email: AUTH_EMAIL, password: AUTH_PASSWORD })}) });
    return r.status;
  `);
}

async function openScreen(client, label) {
  return waitFor(
    client,
    `const cur = document.querySelector('button.navItem[aria-current="page"]');
     if (cur?.textContent.trim().startsWith(${JSON.stringify(label)})) return document.readyState === 'complete';
     ${clickJs('button.navItem', new RegExp(`^\\s*${label.replace(/[&]/g, '\\$&')}`))} return false;`,
    50,
    300,
  );
}

// Component-level assertions on the live DOM (in addition to the pixel diff).
const ASSERT_JS = `
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight; };
  const name = (e) => (e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent ||
    (e.id && document.querySelector('label[for="' + e.id + '"]')?.textContent) || e.getAttribute('placeholder') ||
    (e.getAttribute('aria-labelledby') && document.getElementById(e.getAttribute('aria-labelledby'))?.textContent) ||
    e.closest('label')?.textContent || '').trim();
  const ctrls = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=switch]')]
    .filter((e) => vis(e) && !e.closest('[aria-hidden="true"], [inert]') && e.getAttribute('tabindex') !== '-1');
  const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 1024;
  const small = ctrls.filter((e) => { if (e.closest('p, li > a, td a') && e.tagName === 'A') return false;
    const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 24; });
  const imgs = [...document.images].filter(vis);
  return {
    theme: document.documentElement.dataset.theme || null,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    unnamed: ctrls.filter((e) => !name(e)).map((e) => e.outerHTML.slice(0, 90)).slice(0, 5),
    smallTargets: coarse ? small.map((e) => (e.className || e.tagName) + ':' + name(e).slice(0, 20)).slice(0, 5) : [],
    brokenImages: imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src.slice(-60)),
    fontsLoaded: document.fonts.status === 'loaded',
    hydrationError: document.querySelector('nextjs-portal')?.shadowRoot?.querySelector('[data-next-badge]')?.getAttribute('data-error') === 'true',
  };
`;

async function settleAndShoot(client) {
  // Wait out loading placeholders: a pulsing skeleton captured mid-cycle is a flaky pixel diff,
  // not a UI state worth recording.
  await client.eval(`(async () => {
    const blocking = () => [...document.querySelectorAll('[aria-busy="true"], .vdSkeletonRow, [class*="Skeleton"]')]
      .some((e) => e.getClientRects().length);
    if (!location.pathname.startsWith('/dev/')) {
      const deadline = Date.now() + 8000;
      while (blocking() && Date.now() < deadline) await new Promise((r) => setTimeout(r, 100));
    }
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    // Infinite loops (pulse, spin) never settle; cancel them so the frame is reproducible.
    for (const a of document.getAnimations())
      if (a.effect?.getTiming().iterations === Infinity) a.cancel();
    const portal = document.querySelector('nextjs-portal'); if (portal) portal.style.display = 'none';
    return 1;
  })()`);
  await sleep(350);
  const metrics = await client.eval(ASSERT_JS);
  metrics.consoleErrors = takeConsoleErrors(client);
  const shot = await client.send('Page.captureScreenshot', { format: 'png' });
  return { metrics, pngBuf: Buffer.from(shot.data, 'base64') };
}

function assertMetrics(id, theme, m) {
  const issues = [];
  if (m.theme !== theme) issues.push(`expected theme=${theme}, got ${m.theme}`);
  if (m.overflowX > 0) issues.push(`horizontal overflow ${m.overflowX}px`);
  if (m.unnamed.length) issues.push(`controls without accessible name: ${m.unnamed.join(' | ')}`);
  if (m.smallTargets.length) issues.push(`touch targets < 24px: ${m.smallTargets.join(', ')}`);
  if (m.brokenImages.length) issues.push(`images not loaded: ${m.brokenImages.join(', ')}`);
  if (!m.fontsLoaded) issues.push('fonts not loaded');
  if (m.hydrationError) issues.push('hydration error badge');
  for (const e of m.consoleErrors || []) issues.push(`console error: ${e}`);
  return issues.map((i) => `${id}: ${i}`);
}

async function runAuthScenarios(client) {
  const results = []; // { id, png, issues }
  await pinClock(client);
  const status = await authLogin(client);
  if (status !== 200) throw new Error(`BLOCKED: login with VISUAL_AUTH_EMAIL returned HTTP ${status}`);
  for (const theme of ['light', 'dark']) {
    await client.send('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-color-scheme', value: theme },
        { name: 'prefers-reduced-motion', value: 'reduce' },
      ],
    });
    const reload = async () => {
      await client.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await client.send('Page.navigate', { url: `${BASE_URL}/` });
      if (!(await waitFor(client, `return document.querySelectorAll('button.navItem').length > 0`, 80, 250)))
        throw new Error('BLOCKED: authenticated shell did not render (session rejected?)');
    };
    await client.eval(`localStorage.setItem('pos:theme', 'system'); document.cookie = 'pos_theme=system; path=/'; return 1;`);
    await reload();

    for (const [key, label] of AUTH_SCREENS.filter(([k]) => only(k))) {
      if (!(await openScreen(client, label))) {
        results.push({ id: `${key}-${theme}`, issues: [`${key}: nav "${label}" not reachable for this role`] });
        continue;
      }
      await sleep(1200);
      for (const [vp, w, h, mobile] of AUTH_VIEWPORTS) {
        await client.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
        await sleep(500);
        const id = `${key}-${vp}-${theme}`;
        const { metrics, pngBuf } = await settleAndShoot(client);
        results.push({ id, png: pngBuf, issues: assertMetrics(id, theme, metrics) });
      }
      await client.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    }

    for (const st of AUTH_STATES.filter((x) => only(x.id))) {
      for (const [vp, w, h, mobile] of [AUTH_VIEWPORTS[0], AUTH_VIEWPORTS[4]]) {
        const id = `${st.id}-${vp}-${theme}`;
        await reload();
        await client.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
        if (!(await openScreen(client, st.screen))) {
          results.push({ id, issues: [`${id}: screen "${st.screen}" not reachable`] });
          continue;
        }
        await client.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
        await sleep(900);
        let ok = true;
        for (const step of st.steps || []) {
          ok = await waitFor(client, step, 20, 250);
          if (!ok) break;
          await sleep(600);
        }
        if (st.offline) {
          await client.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
          await client.eval(`window.dispatchEvent(new Event('offline')); return 1;`);
          await sleep(1500);
        }
        if (ok && st.expect) ok = await waitFor(client, `return !!document.querySelector(${JSON.stringify(st.expect)})`, 20, 200);
        const { metrics, pngBuf } = await settleAndShoot(client);
        if (st.offline)
          await client.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
        const issues = assertMetrics(id, theme, metrics);
        if (!ok) issues.unshift(`${id}: BLOCKED, state could not be set up (selector/step not found)`);
        results.push({ id, png: pngBuf, issues });
        // Leave no cart draft behind between states.
        await client.eval(`for (const k of Object.keys(localStorage)) if (/draft|cart/i.test(k)) localStorage.removeItem(k); return 1;`);
      }
    }
  }

  // Explicit Light must win over a Dark OS preference (the loop above covers System).
  await client.eval(`localStorage.setItem('pos:theme', 'light'); document.cookie = 'pos_theme=light; path=/'; return 1;`);
  await client.send('Page.navigate', { url: `${BASE_URL}/` });
  await waitFor(client, `return document.querySelectorAll('button.navItem').length > 0`, 80, 250);
  const forced = await client.eval(`const t = document.documentElement.dataset.theme;
    localStorage.removeItem('pos:theme'); document.cookie = 'pos_theme=; path=/; max-age=0'; return t;`);
  results.push({ id: 'theme-explicit-light-over-dark-os', issues: forced === 'light' ? [] : [`theme-explicit: expected light over dark OS, got ${forced}`] });
  return results;
}

async function runIsolatedLoginInteractionAudit(client) {
  await client.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await client.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: 'dark' },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  });
  await client.send('Page.navigate', { url: `${BASE_URL}/` });
  await new Promise((r) => setTimeout(r, 1200));

  const audit = await client.eval(`
    const res = {};
    res.initialMode = document.documentElement.dataset.themeMode;
    res.initialTheme = document.documentElement.dataset.theme;
    res.hasPinMode = !!document.querySelector('[aria-label*="PIN" i], [class*="pin"]');
    res.hasEmailInput = !!document.querySelector('input[type="email"]');

    // Switch to Email login mode if PIN mode is active
    const switchBtn = Array.from(document.querySelectorAll('button')).find((b) => /email|sandi|password/i.test(b.textContent || ''));
    if (switchBtn && !res.hasEmailInput) {
      switchBtn.click();
      await new Promise((r) => setTimeout(r, 200));
    }
    const emailInput = document.querySelector('input[type="email"]');
    const passInput = document.querySelector('input[type="password"]');
    res.emailFormVisible = !!(emailInput && passInput);

    // Test empty/invalid validation (native HTML5 constraint validation without submitting real credentials)
    if (emailInput && passInput) {
      const form = emailInput.closest('form');
      res.emptyFormValid = form ? form.checkValidity() : null;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(emailInput, 'not-an-email');
      emailInput.dispatchEvent(new Event('input', { bubbles: true }));
      res.invalidEmailValid = emailInput.checkValidity();
    }

    // Verify zero horizontal overflow in Mobile Landscape 844x390 too
    res.buttonsCount = document.querySelectorAll('button').length;
    res.unnamedButtons = Array.from(document.querySelectorAll('button')).filter((b) => {
      const r = b.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      return !(b.getAttribute('aria-label') || b.getAttribute('title') || b.textContent?.trim());
    }).length;
    return res;
  `);

  // Check Mobile Landscape 844x390 & Tablet Landscape 1024x768 on Login
  const loginViewports = [];
  for (const [w, h, mobile] of [
    [390, 844, true],
    [844, 390, true],
    [768, 1024, true],
    [1024, 768, true],
    [1440, 900, false],
  ]) {
    await client.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    await new Promise((r) => setTimeout(r, 120));
    const ox = await client.eval('return document.documentElement.scrollWidth - document.documentElement.clientWidth;');
    loginViewports.push({ w, h, overflowX: ox });
  }

  return { audit, loginViewports };
}

// Returns true on failure. Writes <id>.expected/actual/diff.png so a reviewer can judge the change;
// baselines are only ever replaced by an explicit --update run.
function comparePng(id, baselinePath, pngBuf) {
  const out = (suffix, buf) => {
    const file = path.join(DIFFS_DIR, `${id}.${suffix}.png`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, buf);
  };
  if (!fs.existsSync(baselinePath)) {
    out('actual', pngBuf);
    console.error(`  FAIL  ${id}: missing baseline ${path.relative(ROOT, baselinePath)} (review the .actual.png, then --update)`);
    return true;
  }
  const baselineBuf = fs.readFileSync(baselinePath);
  let diff;
  try {
    diff = diffPngBuffers(baselineBuf, pngBuf);
  } catch (err) {
    out('actual', pngBuf);
    console.error(`  FAIL  ${id}: cannot decode PNG (${err.message})`);
    return true;
  }
  const pct = (diff.diffRatio * 100).toFixed(3);
  if (!diff.widthMatch || diff.diffRatio > MAX_DIFF_RATIO) {
    out('expected', baselineBuf);
    out('actual', pngBuf);
    if (diff.diffPng) out('diff', diff.diffPng());
    console.error(
      `  FAIL  ${id}: pixel diff ${pct}% (${diff.diffPixels}/${diff.totalPixels} px${diff.dims ? `, dims ${diff.dims}` : ''}) > ${(MAX_DIFF_RATIO * 100).toFixed(2)}%`,
    );
    return true;
  }
  console.log(`  PASS  ${id}: diff ${pct}%`);
  return false;
}

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

// --approve <candidateDir>: the only path from a reviewed candidate package to auth baselines.
// Refuses candidates with capture issues, edited files, or not produced against the fixture.
function approveCandidate(dir) {
  const src = path.join(path.resolve(ROOT, dir), 'auth');
  const file = path.join(src, 'manifest.json');
  if (!fs.existsSync(file)) throw new Error(`no candidate manifest at ${path.relative(ROOT, file)}`);
  const m = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!m.fixture) throw new Error('candidate was not captured with --fixture; baselines must be deterministic');
  const bad = m.screens.filter((s) => s.issues.length || !fs.existsSync(path.join(src, `${s.id}.png`)) ||
    sha256(fs.readFileSync(path.join(src, `${s.id}.png`))) !== s.sha256);
  if (bad.length) throw new Error(`candidate has issues or modified/missing files: ${bad.map((s) => s.id).join(', ')}`);
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  for (const s of m.screens) fs.copyFileSync(path.join(src, `${s.id}.png`), path.join(AUTH_DIR, `${s.id}.png`));
  console.log(`APPROVED ${m.screens.length} auth baselines from ${path.relative(ROOT, src)} into ${path.relative(ROOT, AUTH_DIR)}`);
}

// --self-test: proves each failure mode fails, with no browser or server.
function selfTest() {
  const solid = (w, h, v) => encodePng({ width: w, height: h, data: Buffer.alloc(w * h * 4, v) });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'posmivo-vr-selftest-'));
  const base = path.join(tmp, 'b.png');
  fs.writeFileSync(base, solid(20, 20, 200));
  const quiet = console.error;
  console.error = () => {};
  const checks = {
    'identical passes': comparePng('self/same', base, solid(20, 20, 200)) === false,
    'missing baseline fails': comparePng('self/missing', path.join(tmp, 'none.png'), solid(20, 20, 200)) === true,
    'wrong dimensions fail': comparePng('self/dims', base, solid(21, 20, 200)) === true,
    'unexpected diff fails': comparePng('self/diff', base, solid(20, 20, 40)) === true,
    'corrupt png fails': comparePng('self/corrupt', base, Buffer.from('not a png')) === true,
  };
  console.error = quiet;
  const ok = { theme: 'light', overflowX: 0, unnamed: [], smallTargets: [], brokenImages: [], fontsLoaded: true, hydrationError: false, consoleErrors: [] };
  checks['clean metrics pass'] = assertMetrics('x', 'light', ok).length === 0;
  checks['overflow fails'] = assertMetrics('x', 'light', { ...ok, overflowX: 3 }).length === 1;
  checks['hydration fails'] = assertMetrics('x', 'light', { ...ok, hydrationError: true }).length === 1;
  checks['console error fails'] = assertMetrics('x', 'light', { ...ok, consoleErrors: ['TypeError'] }).length === 1;
  checks['wrong theme fails'] = assertMetrics('x', 'dark', ok).length === 1;
  fs.rmSync(tmp, { recursive: true, force: true });
  for (const name of ['same', 'missing', 'dims', 'diff', 'corrupt'])
    for (const s of ['expected', 'actual', 'diff']) fs.rmSync(path.join(DIFFS_DIR, 'self', `${name}.${s}.png`), { force: true });
  fs.rmSync(path.join(DIFFS_DIR, 'self'), { recursive: true, force: true });
  let failed = 0;
  for (const [name, pass] of Object.entries(checks)) {
    console.log(`  ${pass ? 'PASS' : 'FAIL'}  ${name}`);
    if (!pass) failed++;
  }
  process.exit(failed ? 1 : 0);
}

// --contact-sheets <dir>: one sheet per device class x orientation x theme from <dir>/auth/*.png,
// every screen box-downscaled 4x into a 5-column grid. Sources stay untouched at full resolution.
function contactSheets(dir) {
  const src = path.join(path.resolve(ROOT, dir), 'auth');
  const outDir = path.join(path.resolve(ROOT, dir), 'contact-sheets');
  fs.mkdirSync(outDir, { recursive: true });
  const K = 4, COLS = 5, GAP = 8;
  const groups = { mobile: ['mobile', 'mobile-land'], tablet: ['tablet', 'tablet-land'], desktop: ['desktop-portrait', 'desktop'] };
  for (const [cls, [portrait, landscape]] of Object.entries(groups))
    for (const [orient, vp] of [['portrait', portrait], ['landscape', landscape]])
      for (const theme of ['light', 'dark']) {
        const tiles = AUTH_SCREENS.map(([key]) => path.join(src, `${key}-${vp}-${theme}.png`)).filter((f) => fs.existsSync(f))
          .map((f) => decodePng(fs.readFileSync(f)));
        if (!tiles.length) continue;
        const tw = Math.floor(tiles[0].width / K), th = Math.floor(tiles[0].height / K);
        const rows = Math.ceil(tiles.length / COLS);
        const W = COLS * tw + (COLS + 1) * GAP, H = rows * th + (rows + 1) * GAP;
        const data = Buffer.alloc(W * H * 4, theme === 'dark' ? 40 : 225);
        for (let i = 3; i < data.length; i += 4) data[i] = 255;
        tiles.forEach((t, n) => {
          const ox = GAP + (n % COLS) * (tw + GAP), oy = GAP + Math.floor(n / COLS) * (th + GAP);
          for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
            const sum = [0, 0, 0];
            for (let dy = 0; dy < K; dy++) for (let dx = 0; dx < K; dx++) {
              const si = ((y * K + dy) * t.width + x * K + dx) * 4;
              sum[0] += t.data[si]; sum[1] += t.data[si + 1]; sum[2] += t.data[si + 2];
            }
            const di = ((oy + y) * W + ox + x) * 4;
            data[di] = sum[0] / (K * K); data[di + 1] = sum[1] / (K * K); data[di + 2] = sum[2] / (K * K);
          }
        });
        const name = `${cls}-${orient}-${theme}.png`;
        fs.writeFileSync(path.join(outDir, name), encodePng({ width: W, height: H, data }));
        console.log(`  SHEET ${name} (${tiles.length} screens, ${vp})`);
      }
}

async function main() {
  if (args.includes('--self-test')) return selfTest();
  if (argValue('--contact-sheets')) return contactSheets(argValue('--contact-sheets'));
  if (argValue('--approve')) return approveCandidate(argValue('--approve'));
  if (updateMode && runAuth) {
    console.error('BLOCKED: auth baselines are never written directly. Capture with --candidate <dir>, review, then --approve <dir>.');
    process.exit(2);
  }
  const chromeBin = findChromeBinary();
  if (!chromeBin) {
    console.error('BLOCKED: No local Chromium/Chrome binary found. Set VISUAL_CHROME_BIN.');
    process.exit(2);
  }

  // Verify local web server is reachable
  try {
    const ping = await fetch(`${BASE_URL}/offline`, { signal: AbortSignal.timeout(4000) });
    if (!ping.ok) throw new Error(`HTTP ${ping.status}`);
  } catch (err) {
    console.error(`BLOCKED: Local web server not reachable at ${BASE_URL} (${err.message}). Start dev/prod server first.`);
    process.exit(2);
  }

  const { client, cleanup } = await launchIsolatedChrome(chromeBin);
  // The public login baselines use the local app's configured outlet and PIN mode.
  const publicScenarios = runAuth && fixture ? [] : SCENARIOS.filter((sc) => only(sc.id));
  let failures = 0;

  try {
    if (runLoginAudit) {
      const loginRes = await runIsolatedLoginInteractionAudit(client);
      console.log('Isolated Login Audit:', JSON.stringify(loginRes, null, 2));
    }

    const outDir = captureOnlyDir
      ? path.resolve(ROOT, captureOnlyDir)
      : updateMode
        ? BASELINES_DIR
        : DIFFS_DIR;
    fs.mkdirSync(outDir, { recursive: true });

    console.log(`HalmitPOS Automated Visual Regression (${updateMode ? 'UPDATE BASELINES' : captureOnlyDir ? 'CAPTURE ONLY' : 'VERIFY'})`);
    console.log(`Browser: ${chromeBin}`);
    console.log(`Target : ${BASE_URL}\n`);

    for (const sc of publicScenarios) {
      const { pngBuf, metrics } = await captureScenario(client, sc);
      const baselinePath = path.join(BASELINES_DIR, `${sc.id}.png`);

      if (metrics.overflowX > 0) {
        console.error(`  FAIL  ${sc.id}: horizontal overflow ${metrics.overflowX}px`);
        failures++;
      }
      if (metrics.hasHydrationBadge) {
        console.error(`  FAIL  ${sc.id}: hydration error badge detected`);
        failures++;
      }
      if (metrics.theme !== sc.theme) {
        console.error(`  FAIL  ${sc.id}: expected theme=${sc.theme}, got ${metrics.theme}`);
        failures++;
      }

      if (captureOnlyDir || updateMode) {
        fs.writeFileSync(path.join(outDir, `${sc.id}.png`), pngBuf);
        console.log(`  SAVED ${sc.id}.png (${sc.width}x${sc.height}, ${metrics.mode}->${metrics.theme}, overflowX=${metrics.overflowX})`);
        continue;
      }


      if (comparePng(sc.id, baselinePath, pngBuf)) failures++;
      else console.log(`    (${sc.width}x${sc.height}, ${metrics.mode}->${metrics.theme}, overflowX=${metrics.overflowX})`);
    }

    if (runAuth) {
      if (!AUTH_EMAIL || !AUTH_PASSWORD) {
        console.error('\nBLOCKED: --auth needs VISUAL_AUTH_EMAIL and VISUAL_AUTH_PASSWORD (local test account).');
        failures++;
      } else {
        console.log(`\nAuthenticated scenarios (${AUTH_SCREENS.length} screens x ${AUTH_VIEWPORTS.length} viewports + ${AUTH_STATES.length} states, Light/Dark via System)`);
        const authOut = captureOnlyDir ? path.join(outDir, 'auth') : updateMode ? AUTH_DIR : DIFFS_DIR;
        fs.mkdirSync(authOut, { recursive: true });
        const manifest = [];
        for (const r of await runAuthScenarios(client)) {
          for (const issue of r.issues) console.error(`  FAIL  ${issue}`);
          failures += r.issues.length;
          if (!r.png) {
            if (!r.id.startsWith('theme-')) {
              console.error(`  FAIL  ${r.id}: no screenshot captured`);
              failures++;
            }
            continue;
          }
          manifest.push({ id: r.id, sha256: sha256(r.png), issues: r.issues });
          if (captureOnlyDir || updateMode) {
            fs.writeFileSync(path.join(authOut, `${r.id}.png`), r.png);
            console.log(`  SAVED auth/${r.id}.png`);
          } else if (comparePng(`auth/${r.id}`, path.join(AUTH_DIR, `${r.id}.png`), r.png)) failures++;
        }
        if (candidateDir)
          fs.writeFileSync(path.join(authOut, 'manifest.json'), JSON.stringify({ fixture: fixture ? { now: fixture.now } : null,
            capturedAt: new Date().toISOString(), base: BASE_URL, screens: manifest }, null, 2));
      }
    }
  } finally {
    cleanup();
  }

  if (failures > 0) {
    console.error(`\nVisual regression FAILED with ${failures} issue(s).`);
    process.exit(1);
  }
  const suites = [
    publicScenarios.length ? `${publicScenarios.length} public visual scenarios` : null,
    runAuth ? 'authenticated scenarios' : null,
  ].filter(Boolean);
  console.log(`\nPASS — ${suites.join(' + ')} verified cleanly.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

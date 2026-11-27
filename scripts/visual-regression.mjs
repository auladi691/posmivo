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
 * Failures write <id>.expected/.actual/.diff.png to artifacts/ui-verification/visual-regression/.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
const BASE_URL = (process.env.VISUAL_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const BASELINES_DIR = path.join(ROOT, 'tests', 'visual-baselines');
const DIFFS_DIR = path.join(ROOT, 'artifacts', 'ui-verification', 'visual-regression');
const MAX_DIFF_RATIO = Number(process.env.VISUAL_MAX_DIFF_RATIO || '0.004'); // 0.4% pixel tolerance

const args = process.argv.slice(2);
const updateMode = args.includes('--update');
const captureOnlyIdx = args.indexOf('--capture-only');
const captureOnlyDir = captureOnlyIdx >= 0 ? args[captureOnlyIdx + 1] : null;
const runLoginAudit = args.includes('--login-audit');
const runAuth = args.includes('--auth');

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

  // Ensure deterministic 'system' preference + skip splash animation cleanly for visual consistency
  await client.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      try {
        localStorage.removeItem('pos:theme');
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
const AUTH_EMAIL = process.env.VISUAL_AUTH_EMAIL;
const AUTH_PASSWORD = process.env.VISUAL_AUTH_PASSWORD;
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
];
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
  { id: 'notifications-sheet', screen: 'Ringkasan', steps: [clickJs('button[aria-label="Notifikasi"]')], expect: '.notificationPanel' },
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
  await client.eval(`await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const portal = document.querySelector('nextjs-portal'); if (portal) portal.style.display = 'none';`);
  await sleep(350);
  const metrics = await client.eval(ASSERT_JS);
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
  return issues.map((i) => `${id}: ${i}`);
}

async function runAuthScenarios(client) {
  const results = []; // { id, png, issues }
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
    await reload();
    await client.eval(`localStorage.removeItem('pos:theme'); return 1;`);

    for (const [key, label] of AUTH_SCREENS) {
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

    for (const st of AUTH_STATES) {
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

async function main() {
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

    console.log(`Posmivo Automated Visual Regression (${updateMode ? 'UPDATE BASELINES' : captureOnlyDir ? 'CAPTURE ONLY' : 'VERIFY'})`);
    console.log(`Browser: ${chromeBin}`);
    console.log(`Target : ${BASE_URL}\n`);

    for (const sc of SCENARIOS) {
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
        for (const r of await runAuthScenarios(client)) {
          for (const issue of r.issues) console.error(`  FAIL  ${issue}`);
          failures += r.issues.length;
          if (!r.png) continue;
          if (captureOnlyDir || updateMode) {
            fs.writeFileSync(path.join(authOut, `${r.id}.png`), r.png);
            console.log(`  SAVED auth/${r.id}.png`);
          } else if (comparePng(`auth/${r.id}`, path.join(AUTH_DIR, `${r.id}.png`), r.png)) failures++;
        }
      }
    }
  } finally {
    cleanup();
  }

  if (failures > 0) {
    console.error(`\nVisual regression FAILED with ${failures} issue(s).`);
    process.exit(1);
  }
  console.log(`\nPASS — ${SCENARIOS.length} public visual scenarios${runAuth ? ' + authenticated scenarios' : ''} verified cleanly.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

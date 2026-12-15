// Verifikasi visual marketing di BrowserOS Neo milik sesi agen (CDP port terpisah, profil sementara).
// Pakai: node apps/marketing/browser.mjs <url> <out-dir> <WxH[:dark|:reduce]>...
// Menyimpan screenshot viewport + halaman penuh dan mencetak metrik overflow, target sentuh, dan judul.
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const [url, out, ...sizes] = process.argv.slice(2);
const root = process.env.CDP ?? 'http://127.0.0.1:9520';
fs.mkdirSync(out, { recursive: true });
const page = await fetch(`${root}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json());
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => (ws.onopen = resolve));
let id = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  const p = pending.get(msg.id);
  if (p) { pending.delete(msg.id); msg.error ? p[1](Error(msg.error.message)) : p[0](msg.result); }
};
const send = (method, params = {}) => new Promise((res, rej) => { pending.set(++id, [res, rej]); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const errors = [];
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Runtime.enable');
await send('Log.enable');
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? 'exception');
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`);
});

const size = (width,height) => send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<768,deviceScaleFactor:1});
const go = async (path) => {
  const dest = new URL(path,url).href;
  await send('Page.navigate',{url:dest});
  for(let n=0;n<100;n++) {
    if(await run(`location.href===${JSON.stringify(dest)} && document.readyState==='complete' && !!document.querySelector('main h1')`).catch(()=>false)) { await delay(260); return; }
    await delay(100);
  }
  throw Error('Page not ready: '+dest);
};
await send('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('pos:theme','dark');document.cookie='pos_theme=dark; Path=/'`});
try {
if (process.env.HERO || process.env.CHECK) await import("./hero-check.mjs").then(m=>m.checkHero({run,go,size}));
if (process.env.CHECK) await import('./interactions.mjs').then(m=>m.check({run,send,go,size,errors}));
const name = new URL(url).pathname.replace(/\//g, '-').replace(/^-|-$/g, '') || 'home';
for (const spec of sizes) {
  const [dims, mode] = spec.split(':');
  const [width, height] = dims.split('x').map(Number);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 });
  await send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-color-scheme', value: mode === 'dark' ? 'dark' : 'light' },
    { name: 'prefers-reduced-motion', value: mode === 'reduce' ? 'reduce' : 'no-preference' },
  ] });
  await go(url);
  for (let n = 0; n < 80 && (await run('document.readyState').catch(() => '')) !== 'complete'; n++) await delay(200);
  await run('document.fonts.ready.then(() => true)');
  await delay(420);
  if(process.env.FULL) await run(`Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode().catch(()=>false)})).then(()=>true)`);
  const metrics = await run(`(() => {
    const small = [...document.querySelectorAll('a,button,summary,input,select,[role=radio],[role=checkbox]')]
      .map(el=>el.matches('input[type=radio],input[type=checkbox]') ? (el.closest('label') || el) : el).filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && getComputedStyle(el).visibility !== 'hidden' && (r.height < 44 || r.width < 44) && !el.closest('p,li p,.inline'); })
      .slice(0, 8).map((el) => (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30) + ' ' + Math.round(el.getBoundingClientRect().width) + 'x' + Math.round(el.getBoundingClientRect().height));
    const broken = [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src'));
    return { stale:localStorage.getItem('pos:theme') || document.cookie.includes('pos_theme='), overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, h1: [...document.querySelectorAll('h1')].map((h) => h.innerText), scheme: getComputedStyle(document.documentElement).colorScheme, bg: getComputedStyle(document.body).backgroundColor, small, broken, height: document.documentElement.scrollHeight };
  })()`);
  const tag = `${name}-${width}x${height}${mode ? '-' + mode : ''}`;
  if(!process.env.METRICS) {
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  fs.writeFileSync(path.join(out, `${tag}.jpg`), Buffer.from(shot.data, 'base64'));
  if (process.env.FULL) {
    const full = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70, captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.min(metrics.height, 16000), scale: 1 } });
    fs.writeFileSync(path.join(out, `${tag}-full.jpg`), Buffer.from(full.data, 'base64'));
  }
  }
  console.log(JSON.stringify({ tag, ...metrics, errors: errors.splice(0) }));
}
} finally {
await fetch(`${root}/json/close/${page.id}`);
ws.close();
}

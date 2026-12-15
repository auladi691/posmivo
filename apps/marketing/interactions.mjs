import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

// Jalankan dengan CHECK=1 node browser.mjs http://127.0.0.1:3194/ <folder-bukti>.
export async function check({run,send,go,size,errors}) {
  const q = JSON.stringify;
  const click = async (selector, label = '') => {
    const ok = await run(`(() => {const el=[...document.querySelectorAll(${q(selector)})].find(el=>!el.disabled && el.getClientRects().length && el.innerText.trim().includes(${q(label)}));if(!el)return false;el.focus({preventScroll:true});el.click();return true})()`);
    assert.ok(ok, `${selector} ${label}`); await delay(140);
  };
  const key = key => send('Input.dispatchKeyEvent',{type:'keyDown',key,code:key});
  const text = selector => run(`document.querySelector(${q(selector)})?.innerText`);
  const fill = async (selector,value) => {
    await run(`document.querySelector(${q(selector)}).focus()`);
    await send('Input.insertText',{text:value}); await delay(120);
  };
  const cases = {
    kasir:['Kopi susu dingin','Es sedikit'],pesanan:['Lihat pesanan','Konfirmasi pesanan contoh','dikonfirmasi'],
    meja:['Tambah roti','Rp55.000'],'self-order':['Kirim pesanan contoh','Konfirmasi pesanan','dikonfirmasi'],
    stok:['2 gelas','300 ml'],karyawan:['Pelayan','Pesanan'],shift:['Tampilkan semua','Rp0'],laporan:['Lihat rincian','Rp55.000'],
  };
  await size(390,844);
  for(const [slug,steps] of Object.entries(cases)) {
    await go(`/fitur/${slug}/`);
    const scope=`[data-mini="${slug}"]`;
    const expected=steps.pop();
    for(const label of steps) await click(scope+' button',label);
    const result=await text(scope+' [role=status]'); assert.ok(result.includes(expected),result);
    await click(scope+' button','Ulangi contoh'); console.log('PASS',slug,result);
  }
  await go('/demo/');
  for(const label of ['Buka shift contoh','Tambahkan Americano','Catat pembayaran contoh','Tutup shift contoh']) {
    await click('.demoGuide button',label);
    if(label==='Tambahkan Americano') {
      await size(844,390); await go('/demo/'); assert.match(await text('.demoBar'),/3 dari 5/);
    }
  }
  assert.match(await text('.demoReceipt'),/120\.000[\s\S]*Selisih[\s\S]*Rp0/);
  assert.equal(await run(`window.posmivoEvents.filter(e=>e.name==='demo_complete').length`),1);
  await click('.demoGuide button','Ulangi'); assert.match(await text('.demoBar'),/1 dari 5/);
  console.log('PASS demo, rotation, reload, reset');
  await size(1440,900); await go('/');
  await click('.tryOpen'); await click('.tryItem'); assert.match(await text('.tryTotal'),/Rp20\.000/);
  await click('.tryReset'); await click('.tryExit');
  await click('.navMain button','Produk');
  assert.equal(await run(`document.querySelector('#menu-produk').hidden`),false);
  await key('Escape'); await delay(150);
  assert.equal(await run('document.activeElement.innerText.trim()'),'Produk');
  await size(390,844); await click('.navActions .menuButton');
  assert.equal(await run(`document.querySelector('main').inert`),true);
  await key('Escape'); await delay(150);
  assert.equal(await run('document.activeElement.innerText.trim()'),'Menu');
  await run(`document.addEventListener('click',e=>e.preventDefault(),{once:true});document.querySelector('.heroCopy .cta').click()`);
  assert.equal(await run(`window.posmivoEvents.filter(e=>e.name==='signup_free_click').length`),1);
  await click('.clockPicker button','12.00'); await delay(900);assert.equal(await text('.clockPicker [aria-current]'),'12.00');
  console.log('PASS hero, Escape, focus, analytics, story');
  await go('/harga/');await click('.calcPanel label','2 outlet');assert.match(await text('.calcResult'),/Rp98\.000/);
  await click('#rekomendasi button','Bantu pilih paket');await click('.quiz label','1–2 orang'); await click('.needs label','Peran tambahan');
  assert.match(await text('.recoResult'),/Pro cocok/);await click('.quiz label','4+ outlet');assert.match(await text('.calcResult'),/Mari hitung/);
  await click('.compareTools label','Tampilkan perbedaan');assert.doesNotMatch(await text('.compare'),/Masuk dengan PIN/);
  console.log('PASS harga, rekomendasi, filter');
  await go('/bantuan/'); await fill('.helpSearch input','xyz123');assert.match(await text('.helpTopics'),/belum ditemukan/);
  await click('.helpTopics button','Hapus pencarian');await fill('.helpSearch input','buka shift');assert.ok(await run(`document.querySelectorAll('.helpTopics li').length>0`));
  await go('/bantuan/faq/#nomor-meja');assert.equal(await run('document.querySelector("#nomor-meja").open'),true);
  await click('#qr-pembayaran summary');assert.equal(await run(`document.querySelectorAll('details.faq[open]').length`),2);
  console.log('PASS bantuan, pencarian, FAQ');
  await go('/hubungi-kami/?outlet=2#custom'); assert.equal(await run(`document.querySelector('#jumlah-outlet').value`),'2');
  await fill('#nama-usaha','Contoh Lokal'); await fill('#jenis-usaha','Kafe'); await fill('#kebutuhan','Kas & stok'); await click('form button','Tinjau pesan');
  const href=await run(`document.querySelector('[data-custom-contact]').href`);
  assert.equal(new URL(href).pathname,'/62895364463252');assert.match(new URL(href).searchParams.get('text'),/Contoh Lokal.*2 outlet.*Kas & stok/);
  await run(`document.addEventListener('click',e=>e.preventDefault(),{once:true});document.querySelector('[data-custom-contact]').click()`);
  assert.doesNotMatch(await run('JSON.stringify(window.posmivoEvents)'),/Contoh Lokal|Kas & stok/);
  await click('#tinjauan-pesan button','Ubah pesan'); assert.equal(await run('document.activeElement.id'),'nama-usaha');
  await go('/cara-kerja/');await click('.mapPin','Kasir');assert.match(await text('.perspective'),/Rp55\.000/);
  await go('/solusi/cepat-saji/');await click('.segment button','Take away');assert.match(await text('.orderTicket'),/Take away/);
  console.log('PASS draf lokal, privasi, denah, take away');assert.deepEqual(errors,[]);
}

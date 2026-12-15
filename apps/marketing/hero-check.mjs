import assert from 'node:assert/strict';

// The two decorative companions should never obscure the cashier UI.
export async function checkHero({run, size, go}) {
  await go('/');
  for (const [w,h] of [[1440,900],[1280,800],[1024,768],[768,1024],[390,844],[320,568]]) {
    await size(w,h);
    const metrics = await run(`(async()=>{
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const rect = sel => document.querySelector(sel).getBoundingClientRect();
      const t = rect('.tabletScreen');
      return {
        visible: t.top < innerHeight,
        clipped: t.left < 0 || t.right > innerWidth,
        covered: ['.phone','.orderCard'].filter(sel=>{
          const r = rect('.companions '+sel);
          return r.width && r.bottom>t.top && r.top<t.bottom && r.right>t.left && r.left<t.right;
        })
      };
    })()`);
    assert.deepEqual(metrics, { visible:true, clipped:false, covered:[] }, 'Hero '+w+' '+JSON.stringify(metrics));
  }
}

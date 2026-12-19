const { chromium } = require('playwright');
const DIR = '/tmp/claude-0/s/996655762166/scratchpad/vid';
const lang = process.argv[2] || 'ru';
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: DIR, size: { width: 1280, height: 720 } } });
  const p = await c.newPage();
  const t0 = Date.now(); const mark = (m) => console.log(((Date.now() - t0) / 1000).toFixed(1), m);
  await p.goto('file:///home/user/quantum-quest/dist/yandex/index.html?debug&lang=' + lang);
  await p.addStyleTag({ content: '#debug{display:none!important}' });
  await p.waitForTimeout(1500); mark('title');
  await p.mouse.move(700, 700, { steps: 20 }); await p.waitForTimeout(1500);
  const nb = await p.$('#btn-new'); const bb = await nb.boundingBox();
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 25 }); await p.waitForTimeout(600);
  await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); mark('new');
  const scene = async () => { await p.waitForSelector('#scene:not([hidden])', { timeout: 20000 }); await p.addStyleTag({ content: '#debug{display:none!important}' }); };
  const read = async (ms, wheel) => {
    const steps = Math.round(ms / 120);
    for (let i = 0; i < steps; i++) { await p.mouse.wheel(0, wheel); await p.waitForTimeout(120); }
  };
  const choose = async (re) => {
    await p.click('#text').catch(() => {}); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('#choices').scrollIntoView({ behavior: 'smooth', block: 'center' })); await p.waitForTimeout(1200);
    const bs = await p.$$('#choices button'); const ls = await Promise.all(bs.map(x => x.innerText()));
    let i = ls.findIndex(l => new RegExp(re).test(l)); if (i < 0) i = 0;
    const box = await bs[i].boundingBox(); await p.mouse.move(box.x + 120, box.y + box.height / 2, { steps: 20 }); await p.waitForTimeout(700);
    await p.mouse.click(box.x + 120, box.y + box.height / 2); mark('chose ' + ls[i].slice(0, 30));
    await p.waitForTimeout(400);
    if (await p.$('#text p.picked')) { await p.waitForTimeout(2200); await p.click('#text').catch(() => {}); await p.waitForTimeout(300); const nx = await p.$$('#choices button'); const bx = await nx[0].boundingBox(); await p.mouse.move(bx.x + 120, bx.y + bx.height / 2, { steps: 15 }); await p.mouse.click(bx.x + 120, bx.y + bx.height / 2); }
  };
  await scene(); mark('T-00'); await p.waitForTimeout(2500); await read(2500, 60); await choose(lang === 'ru' ? 'Дальше' : '.');
  await scene(); await p.waitForTimeout(600); mark('T-01'); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(2000); await read(2000, 70); await choose(lang === 'ru' ? 'Бубликом' : 'Bagel|bagel');
  await scene(); await p.waitForTimeout(600); mark('T-02'); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(1800); await read(1500, 80); await choose(lang === 'ru' ? 'Слушать' : 'Listen|listen');
  if (await p.$('#death:not([hidden])')) { mark('death'); await p.waitForSelector('#btn-death-next:not([hidden])', { timeout: 30000 }).catch(() => {}); mark('tomb'); await p.waitForTimeout(3500); }
  mark('end');
  await c.close(); await b.close();
})();

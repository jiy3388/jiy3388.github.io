// 진짜 시간, 진짜 터치로만 조작한다
module.exports = async (p, shot) => {
  const vis = s => p.waitForSelector(s, { state: 'visible', timeout: 40000 });
  await p.evaluate(() => { TT.man = 0 });
  await p.click('#go'); await p.waitForTimeout(3500); await shot('d1');
  for (let i = 0; i < 16 && !(await p.isVisible('#hud')); i++) { await p.mouse.click(180, 500); await p.waitForTimeout(700) }
  await vis('#hud'); console.log('이야기 넘기고 출발');
  const x0 = await p.evaluate(() => TT.G.x);
  await p.mouse.move(180, 500); await p.mouse.down(); await p.mouse.move(250, 500, { steps: 4 }); await p.waitForTimeout(700);
  const x1 = await p.evaluate(() => TT.G.x); await p.mouse.up(); console.log('끌기', x0.toFixed(2), '->', x1.toFixed(2));
  await p.click('#pz'); await vis('#pause'); const z = await p.evaluate(() => TT.G.z); await p.waitForTimeout(500);
  console.log('멈춤', z === await p.evaluate(() => TT.G.z)); await shot('d2');
  await p.click('#pause .go'); await p.waitForTimeout(500); console.log('계속', z !== await p.evaluate(() => TT.G.z));
  await p.evaluate(() => {
    TT.G.hp = 1;
    setInterval(() => { if (TT.state !== 'run' || window.k1) return; const g = TT.G, w = g.live.filter(o => o.k === 'w' && !o.dead && o.z < g.z).pop(); g.P = 1; g.fev = 0; g.inv = 0; if (w && w.m) { w.N = 999; g.tx = w.m.position.x } }, 30)
  });
  await vis('#lose'); await shot('d3'); await p.evaluate(() => { window.k1 = 1 });
  await p.click('#retry'); await vis('#hud'); console.log('다시, 하트', await p.evaluate(() => TT.G.hp));
  await p.click('#pz'); await vis('#pause'); await p.click('#pause .t'); await p.waitForTimeout(1500);
  for (const b of await p.$$('#home button')) console.log('버튼:', (await b.textContent()).trim(), await b.isVisible());
  await shot('d4');
};

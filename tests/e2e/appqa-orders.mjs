// app-qa item 4: the Colony orders drawer at 1280 x 720 and 1920 x 1080, UI scale 100 % and the largest (150 %): does the whole
// panel show, and where it does not, does it say that it scrolls ("More below", drawerScroll.ts)? The queen of the autostarted game after
// a real hand-over (cheat.completeFounding, as hud.mjs), the drawer opened by its key I.
//   node tools/harness/play.mjs --root . --query "test=1&autostart=1&seed=1&quality=test" --script tests/e2e/appqa-orders.mjs --out test-output/app-qa/orders
export default async ({ page, shot, log }) => {
  const g = (fn, arg) => page.evaluate(fn, arg);
  const frames = () => g(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const tag = process.env.APPQA_TAG ?? 'after';
  const handed = () => g(() => { const op = window.__hud.game.session.sim.state.player.opening; return !op || op.done || op.phase === 'handover' || op.phase === 'done'; });
  if (!(await handed())) {
    await g(() => window.__game.cheat.completeFounding(12));
    for (let i = 0; i < 160 && !(await handed()); i++) await g(() => { window.__founding?.skipLapse?.(); window.__game.step(500); });
  }
  for (const id of ['founding-continue', 'founding-stay']) { const b = page.locator(`[data-testid="${id}"]`); if (await b.count()) await b.first().click(); }
  await g(() => window.__game.possess('queen'));
  await g(() => window.__game.step(2));
  const rows = [];
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const scale of [100, 150]) {
      await g((s) => window.__hud.game.setSettings({ accessibility: { uiScale: s } }), scale);
      await g(() => window.__game.renderFrame({ settle: 1 }));
      await g(() => window.__hud?.game?.refreshUi?.());
      await frames();
      if (!(await page.locator('[data-testid="dir-workforce"]').count())) { await page.keyboard.press('KeyI'); await frames(); await frames(); }
      await g(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });
      await frames();
      const m = await g(() => {
        const body = document.querySelector('.fd-directives .ui-drawer-body'), def = [...document.querySelectorAll('.fd-directives [data-group]')].pop();
        const b = body.getBoundingClientRect(), d = def ? def.getBoundingClientRect() : null;
        return { bodyBottom: Math.round(b.bottom), scrollH: body.scrollHeight, clientH: body.clientHeight, lastGroupBottom: d ? Math.round(d.bottom) : null,
          more: !!document.querySelector('[data-testid="drawer-more"]'), innerH: innerHeight };
      });
      rows.push({ w, h, scale, ...m });
      log(JSON.stringify(rows[rows.length - 1]));
      await shot(`${tag}-orders-${w}x${h}-ui${scale}`);
    }
  }
  return { rows };
};

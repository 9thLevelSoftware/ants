// app-qa item 1 (instrumentation): two new games of one seed in one page; which top-level fields of the sim state differ at tick 1
// (title-to-25 runs give equal checks but unequal state hashes from tick 1 on, resumed runs equal hashes).
export default async ({ page, log }) => {
  const g = (fn, arg) => page.evaluate(fn, arg);
  const snap = async () => g(async () => {
    await window.__game.newGame({ seed: 1 });
    window.__game.step(1);
    const st = window.__hud.game.session.sim.state, out = {};
    for (const k of Object.keys(st)) out[k] = JSON.stringify(st[k], (_k, x) => (ArrayBuffer.isView(x) ? Array.from(x) : x));
    return { hash: window.__game.stateHash(), parts: out };
  });
  const a = await snap(), b = await snap();
  const diff = Object.keys(a.parts).filter((k) => a.parts[k] !== b.parts[k]);
  const detail = {};
  for (const k of diff) {
    const x = JSON.parse(a.parts[k]), y = JSON.parse(b.parts[k]);
    const walk = (p, u, v, out) => { if (out.length > 12) return; if (JSON.stringify(u) === JSON.stringify(v)) return; if (u && v && typeof u === 'object' && typeof v === 'object') { for (const kk of new Set([...Object.keys(u), ...Object.keys(v)])) walk(p + '.' + kk, u[kk], v[kk], out); } else out.push(p + ': ' + JSON.stringify(u)?.slice(0, 80) + ' vs ' + JSON.stringify(v)?.slice(0, 80)); };
    const o = []; walk(k, x, y, o); detail[k] = o;
  }
  log(JSON.stringify({ hashes: [a.hash, b.hash], diff, detail }));
  return { hashes: [a.hash, b.hash], diff, detail };
};

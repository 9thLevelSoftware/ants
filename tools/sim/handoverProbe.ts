// early-growth item 1: the player's colony after the hand-over, headless. Loads a browser hand-over save (the text
// export of firstplay.mjs's FIRSTPLAY_CHECKPOINT, decoded with the app's own save module) or a sim snapshot (a
// life.ts cache file), optionally does what the browser script does to the colony after the hand-over, steps N game
// days and logs per game day: eggs laid, brood by stage, brood deaths by cause, eclosions, worker deaths, nurses and
// their feeds, larval hunger, stores, the queen's laying gates. A measuring tool: the script's actions are commands
// and cheats as in the browser; nothing else in the sim is touched.
//
//   node tools/sim/run-ts.mjs tools/sim/handoverProbe.ts --save test-output/app4/s2-handover.save [--days 4]
//        [--snapshot FILE] [--spill] [--slider] [--marker] [--plan nursery|food] [--out FILE.json] [--trace-larvae]
//
// --spill: the sugar spill (400 units, 22 BU out) and the protein crumb pile (15 units, 1.5 BU beside it) of beats 12-13.
// --slider: the forage share raised the way beat 17's two ArrowRight presses do (allocation becomes manual).
// --marker: beat 20's forage marker on the spill (radius 12 BU).  --plan: beat 20's chamber plan beside the cell.
// --at TICKS: do the script's actions this many ticks after the start (default 0; the browser does them over
// roughly 3000-12000 ticks after its hand-over).

import type { Sim } from '@/sim/types';
import { parseText } from '@/game/save/container';
import { restoreSave } from '@/game/save/loader';
import { restore } from '@/sim/save';
import { createSim } from '@/sim/sim';
import { TICKS_PER_DAY } from '@/sim/time';
import { LayingGateRecorder } from './lifeLaying';
import { round } from './lifeMetrics';
import { broodTempC } from '@/sim/colony/envAdapter';
import { BroodFlag } from '@/sim/types';
import { applyScript, type ScriptOptions } from './handoverScript';

declare const process: { stdout: { write(s: string): void }; stderr: { write(s: string): void } };

interface Options extends ScriptOptions { save: string; snapshot: string; days: number; out: string; at: number; traceLarvae: boolean }

function parse(args: string[]): Options {
  const o: Options = { save: '', snapshot: '', days: 4, out: '', at: 0, spill: false, slider: false, marker: false, plan: '', traceLarvae: false };
  for (let i = 0; i < args.length; i++) {
    const k = args[i];
    if (k === '--spill') o.spill = true;
    else if (k === '--slider') o.slider = true;
    else if (k === '--marker') o.marker = true;
    else if (k === '--trace-larvae') o.traceLarvae = true;
    else {
      const v = args[++i];
      if (k === '--save') o.save = v;
      else if (k === '--snapshot') o.snapshot = v;
      else if (k === '--days') o.days = Number(v);
      else if (k === '--out') o.out = v;
      else if (k === '--plan') o.plan = v as Options['plan'];
      else if (k === '--at') o.at = Number(v);
      else throw new Error(`handoverProbe: unknown option ${k}`);
    }
  }
  return o;
}

async function load(o: Options, fs: { readFileSync(p: string, e?: string): string | Uint8Array }): Promise<Sim> {
  if (o.snapshot) return createSim(restore(fs.readFileSync(o.snapshot) as Uint8Array).state);
  const p = parseText(fs.readFileSync(o.save, 'utf8') as string);
  if (!p.ok) throw new Error(`handoverProbe: ${p.message}`);
  const r = restoreSave(p.meta, p.state);
  if (!r.ok) throw new Error(`handoverProbe: ${r.message}`);
  return r.sim;
}

interface DayRow {
  day: number; tick: number;
  eggsLaid: number; eclosed: number; workerDeaths: Record<string, number>;
  broodDeaths: Record<string, number>; cannibalised: number;
  eggs: number; larvae: number; pupae: number; workers: number;
  /** Mean ants on task nurse / queen-care over the day's samples. */
  nurses: number; queenCare: number;
  /** Feeds to larvae (count, loads of P) and distinct feeders. */
  larvaFeeds: number; larvaFeedP: number; feeders: number;
  /** Mean share of larvae with an empty gut; mean larval hunger. */
  larvaeEmpty: number; hunger: number;
  storesC: number; storesP: number; deliveredC: number; deliveredP: number;
  queenGutP: number; eggBudget: number; potential: number; gates: Record<string, number>;
  brood: { inChamber: number; carried: number; loose: number; byChamber: Record<string, number> };
}

const bump = (r: Record<string, number>, k: string, n = 1): void => { r[k] = (r[k] ?? 0) + n; };

export default async function main(args: string[]): Promise<void> {
  const o = parse(args);
  const fs = (await import('node:fs' as string)) as { readFileSync(p: string, e?: string): string | Uint8Array; writeFileSync(p: string, d: string): void };
  const sim = await load(o, fs);
  const st = sim.state, col = st.colonies.find((c) => c.isPlayer) ?? st.colonies[0], cid = col.id;
  const log = (s: string): void => { process.stderr.write(`${s}\n`); };
  const census = (): string => {
    const n: Record<string, number> = {};
    for (const b of st.brood) if (b.alive && b.colony === cid) bump(n, b.stage);
    return `${JSON.stringify(n)} workers ${st.ants.filter((a) => a.alive && a.colony === cid && a.caste !== 'queen').length}`;
  };
  log(`colony ${cid} brood ${census()} stores ${JSON.stringify(col.stores)}`);
  log(`loaded tick ${st.tick} day ${round(st.tick / TICKS_PER_DAY)} phase ${st.player.opening?.phase} possessed ${st.player.possessedAntId}`);
  const laying = new LayingGateRecorder(sim);
  const fresh = (): DayRow => ({
    day: 0, tick: 0, eggsLaid: 0, eclosed: 0, workerDeaths: {}, broodDeaths: {}, cannibalised: 0, eggs: 0, larvae: 0, pupae: 0, workers: 0,
    nurses: 0, queenCare: 0, larvaFeeds: 0, larvaFeedP: 0, feeders: 0, larvaeEmpty: 0, hunger: 0, storesC: 0, storesP: 0, deliveredC: 0, deliveredP: 0,
    queenGutP: 0, eggBudget: 0, potential: 0, gates: {}, brood: { inChamber: 0, carried: 0, loose: 0, byChamber: {} },
  });
  let cur = fresh();
  let feeders = new Set<number>(), samples = 0;
  const traces: string[] = [];
  sim.events.on('egg-laid', (e) => { if (e.queenId === col.queenId) cur.eggsLaid++; });
  sim.events.on('ant-eclosed', (e) => { if (e.colonyId === cid) cur.eclosed++; });
  sim.events.on('ant-died', (e) => { if (e.colonyId === cid) bump(cur.workerDeaths, `${e.caste}:${e.cause}`); });
  sim.events.on('brood-died', (e) => {
    if (e.colonyId !== cid) return;
    bump(cur.broodDeaths, `${e.stage}:${e.cause}`);
    if (o.traceLarvae) traces.push(`t${st.tick} brood ${e.broodId} ${e.stage} died ${e.cause}`);
  });
  sim.events.on('cannibalism', (e) => { if (e.colonyId === cid) cur.cannibalised++; });
  sim.events.on('delivery', (e) => { if (e.colonyId === cid) { cur.deliveredC += e.c; cur.deliveredP += e.p; } });
  sim.events.on('feed', (e) => {
    if (e.broodId < 0) return;
    const b = sim.stores.brood.get(e.broodId);
    if (!b || b.colony !== cid) return;
    cur.larvaFeeds++; cur.larvaFeedP += e.p; feeders.add(e.giverId);
  });
  const rows: DayRow[] = [];
  const t0 = st.tick, end = t0 + o.days * TICKS_PER_DAY;
  let scripted = false;
  while (st.tick < end) {
    if (!scripted && st.tick - t0 >= o.at) { applyScript(sim, o, log); scripted = true; }
    sim.tick();
    laying.tick();
    if ((st.tick - t0) % 300 === 0) {
      samples++;
      let nurses = 0, qc = 0, larvae = 0, empty = 0, hunger = 0;
      for (const a of st.ants) if (a.alive && a.colony === cid) { if (a.task === 'nurse') nurses++; else if (a.task === 'queen-care') qc++; }
      for (const b of st.brood) if (b.alive && b.colony === cid && b.stage === 'larva') {
        larvae++;
        const g = b.gutC + b.gutP;
        if (g <= 1e-9) empty++;
        hunger += b.hunger ?? 0;
      }
      cur.nurses += nurses; cur.queenCare += qc;
      cur.larvaeEmpty += larvae ? empty / larvae : 0; cur.hunger += larvae ? hunger / larvae : 0;
    }
    if ((st.tick - t0) % TICKS_PER_DAY === 0) {
      cur.day = rows.length + 1; cur.tick = st.tick;
      for (const b of st.brood) if (b.alive && b.colony === cid) {
        if (b.stage === 'egg') cur.eggs++; else if (b.stage === 'larva') cur.larvae++; else cur.pupae++;
        if (b.carriedBy >= 0) cur.brood.carried++;
        else if (b.chamberId >= 0) { cur.brood.inChamber++; bump(cur.brood.byChamber, String(b.chamberId)); } else cur.brood.loose++;
      }
      cur.workers = st.ants.filter((a) => a.alive && a.colony === cid && a.caste !== 'queen').length;
      cur.nurses = round(cur.nurses / Math.max(1, samples)); cur.queenCare = round(cur.queenCare / Math.max(1, samples));
      cur.larvaeEmpty = round(cur.larvaeEmpty / Math.max(1, samples)); cur.hunger = round(cur.hunger / Math.max(1, samples));
      cur.feeders = feeders.size; cur.larvaFeedP = round(cur.larvaFeedP);
      cur.storesC = round(col.stores.c); cur.storesP = round(col.stores.p);
      cur.deliveredC = round(cur.deliveredC); cur.deliveredP = round(cur.deliveredP);
      const q = sim.stores.ants.get(col.queenId);
      cur.queenGutP = round(q?.queen?.gut.p ?? -1); cur.eggBudget = round(q?.queen?.eggBudget ?? -1);
      rows.push(cur);
      log(JSON.stringify(cur));
      if (o.traceLarvae) {
        const items = st.brood.filter((b) => b.alive && b.colony === cid).map((b) => `${b.id}:${b.stage[0]}${round(b.progress)}${b.flags & BroodFlag.READY ? 'R' : ''}${b.flags & BroodFlag.DIAPAUSE ? 'D' : ''}@${round(broodTempC(sim, b))}C ch${b.chamberId} c${b.carriedBy}`);
        log(`  brood ${items.join(' ')}`);
        const waste = st.items.filter((it) => it.alive && it.chamberId >= 0 && it.carrierIds.length === 0).reduce((m: Record<string, number>, it) => { bump(m, `${it.chamberId}:${it.kind}${it.wasteKind ? `:${it.wasteKind}` : ""}`); return m; }, {});
        log(`  items in chambers ${JSON.stringify(waste)}`);
      }
      cur = fresh(); feeders = new Set(); samples = 0;
    }
  }
  const lay = laying.result();
  rows.forEach((r, i) => { if (lay[i]) { r.potential = lay[i].potential; r.gates = lay[i].gates; } });
  const out = { options: o, startTick: t0, rows, traces: traces.slice(0, 400) };
  const text = JSON.stringify(out, null, 1);
  if (o.out) fs.writeFileSync(o.out, text);
  process.stdout.write(`${text}\n`);
}

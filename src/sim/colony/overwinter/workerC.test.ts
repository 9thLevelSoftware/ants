// The lapse's per-worker winter C (GDD 06 §6 "need_g = (N x 0.08 + 0.30 + 0.02 x larvae) x fMet", where 0.08 is
// "C/GD per resting worker ... from directions J"): the resting upkeep of the species' own worker, not the reference
// worker's constant. A Camponotus minor rests at 0.032 C/GD (GDD 07 §5.2.1 table; 0.08 x (2/7)^0.75); the lapse and
// ruling R27's winter stores need charged it 0.08 (task species-carpenter-viability). Lasius keeps exactly 0.08.

import { describe, expect, it } from 'vitest';
import { rngFork } from '@/core/rng';
import { makeTestSim } from '@/sim/testing/testWorld';
import { upkeepRestOf } from '@/sim/species/derive';
import { WINT_C_PER_WORKER, WINT_C_QUEEN } from '@/sim/balance/lifecycle';
import { colonyWinterWorkerC, winterParams, winterWorkerC } from './begin';
import { spawnAnt } from '@/sim/entities';
import { dayNeedC, metFactor, runWinterModel, type WinterParams } from './model';

const days = 7;
const input = (workers: number) => ({
  workers, oldWorkers: 0, larvae: 0, pupae: 0, c: 100, p: 100, queenAlive: true, humidity: 0.5,
  tMean: Array(days).fill(4), tMin: Array(days).fill(2), frost: Array(days).fill(false), rainMm: Array(days).fill(0),
  floodRisk: 0,
});

describe('winter C per worker follows the species\' resting worker (GDD 06 §6, GDD 07 §5.2.1)', () => {
  it('Camponotus: the minor\'s resting upkeep (about 0.031); Lasius: exactly the reference 0.08', () => {
    const cp = makeTestSim({ species: 'camponotus-pennsylvanicus', systems: [] });
    const ln = makeTestSim({ species: 'lasius-niger', systems: [] });
    expect(winterWorkerC(cp.species)).toBeCloseTo(upkeepRestOf(2 / 7), 9);
    expect(winterWorkerC(cp.species)).toBeLessThan(0.035);
    expect(winterWorkerC(ln.species)).toBe(WINT_C_PER_WORKER);
    expect(winterParams(cp, cp.species).workerC).toBeCloseTo(upkeepRestOf(2 / 7), 9);
    expect(winterParams(ln, ln.species).workerC).toBe(WINT_C_PER_WORKER);
  });

  it('a colony pays the count-weighted mean of its living workers\' castes (Lasius stays exactly 0.08)', () => {
    const cp = makeTestSim({ species: 'camponotus-pennsylvanicus', systems: [] });
    const col = cp.state.colonies[0];
    for (let i = 0; i < 2; i++) spawnAnt(cp, { colony: col.id, caste: 'minor', pos: { x: 100 + i, y: 0, z: 100 }, ageGd: 1 });
    const minor = upkeepRestOf(2 / 7), major = upkeepRestOf(16 / 7);
    expect(colonyWinterWorkerC(cp, cp.species, col)).toBeCloseTo(minor, 12);
    for (let i = 0; i < 2; i++) spawnAnt(cp, { colony: col.id, caste: 'major', pos: { x: 110 + i, y: 0, z: 100 }, ageGd: 1 });
    expect(colonyWinterWorkerC(cp, cp.species, col)).toBeCloseTo((minor + major) / 2, 12);
    expect(winterParams(cp, cp.species, col).workerC).toBeCloseTo((minor + major) / 2, 12);
    const ln = makeTestSim({ species: 'lasius-niger', systems: [] });
    for (let i = 0; i < 3; i++) spawnAnt(ln, { colony: ln.state.colonies[0].id, caste: 'worker', pos: { x: 100 + i, y: 0, z: 100 }, ageGd: 1 });
    expect(colonyWinterWorkerC(ln, ln.species, ln.state.colonies[0])).toBe(WINT_C_PER_WORKER);
  });

  it('the lapse model eats N x workerC + queen per day at the winter rate', () => {
    const cp = makeTestSim({ species: 'camponotus-pennsylvanicus', systems: [] });
    const p: WinterParams = { ...winterParams(cp, cp.species), baseLoss: 0, lossMult: 0, queenDeathP: 0, pFungus: 0, floodK: 0, tColdStress: -50 };
    const out = runWinterModel(input(10) as never, p, rngFork(1, 'test'));
    const fMet = metFactor(p, 4);
    expect(out.usedC).toBeCloseTo(days * (10 * p.workerC! + WINT_C_QUEEN) * fMet, 6);
    expect(dayNeedC(10, 0, true, fMet, p.workerC)).toBeCloseTo((10 * p.workerC! + WINT_C_QUEEN) * fMet, 9);
  });
});

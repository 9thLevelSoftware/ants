# app-qa fix pass progress

All times UTC. Review returned pass-with-minor; findings 1 (night leaf, major) and 2-5 (minor).

## 06:01 start
- Read spec, report, impl log. Plan: diagnose the lit/unlit leaf ratio with a variants run on the current tree (night-fix/diag),
  then build the night term on the draped leaf, re-measure, test; findings 2-5 meanwhile.

## 06:15 finding 1 diagnosed
- Variants of the staged look3 frame (draped material patched in the page through `window.__hud.game.scene`, meshes named
  `decor:draped:<block>`): `test-output/app-qa/night-fix/diag/` (v0 base, v1 no shadow receiving, v2 no transmission, v3 flat normal,
  v4 albedo view, v5 fresh red / dry blue), `night-fix/spec/` (s0 base, s1 no direct specular, s2 no specular, s3-s6 albedo with/without spec).
- Boxes (x0 y0 x1 y1, 1280 x 720, median relative luminance, lum.mjs): nearDry 440 440 560 520 (unlit), nearDry2 150 610 240 690,
  farDry 1190 210 1265 230 (lit at 02:00), farDry2 1020 292 1095 306, fresh 200 225 320 275 (lit at 22:00); soil: soilNear 680 430 800 520,
  soilFar 1120 250 1180 280, soilFresh 330 300 420 340.
- Result: shadow, transmission and a flat normal leave the leaves as they are; the specular is the lit/unlit difference (far leaf at 02:00
  0.1005 -> 0.009 without it). Reviewer's N.L premise not borne out; fix built on the specular and the albedo spread instead.
## 06:29 finding 1 fixed
- DECOR_LEAF.night (specKeep, contrast, pivot per atlas), uDcNight / uDcNightSpec, leaf-only (dcLeaf), neutral by day.
- Sweeps (deleted; numbers here), ratios leaf/soil: neutral 22: lit 2.16 unlit 0.40, 02: lit 2.25 unlit 0.14. a=0.15,c=.25,s=.1: fresh 1.33,
  near .55 / farDry .55 near .42; a=.25: fresh 2.66 (fresh atlas much paler: own pivot needed); pivot fresh .1 dry .3, a .2/.25, c .25:
  .87 .93 .83 1.34 / .78 .72 .72 1.08 .70. Chosen: dry .19, fresh .25, specKeep .1, contrast .25, pivot fresh .12 dry .3.
- Final `night-fix/after/`: 22:00 lit 1.04 unlit 0.87 (others 1.05, 0.79, 1.24); 02:00 lit 0.74 unlit 0.67 (others 0.66, 1.01, fresh 0.85).
  Surface ground median 0.235 / 0.281 (first pass 0.234 / 0.282). Noon leaf boxes equal to the neutral variant within wind motion.
- nightLeaf.test.ts red with first-pass numbers (2.16, 2.25 > 1.3); uniform + shader tests red with source stashed; green after.
## 06:33 findings 2, 3, 4
- lineageRecordId.test.ts: red with the fix reverted ('c1-loyw3v28' vs 'c1-0'), green restored. catalogue.ts import moved.
- README + harness README: wall-time script list ("run with --real-clock until checked"), not run.
## 06:38 finding 5
- frametime.mjs logs the GPU string; short run test-output/app-qa/gpu-renderer: ANGLE NVIDIA RTX 4070 Laptop GPU D3D11.
- Report corrected (sections 2, 5, 7, 8, 10, 12-16).

## 06:42-07:10 finding 1 reworked after a self-check
- A dark leaf at the bottom centre (box patch 420 610 520 690, a near fresh leaf partly under the dry one) still read 0.42 / 0.31 x the soil
  with the 06:29 values. Ruled out for it: contact shadow (discarding the fringe), occlusion dither, a night light floor (unshadowed flat
  share of the moonlight, up to 2 x; code tried and removed), night desaturation (tried and removed). Cause: the fresh pivot had been tuned on
  a far fresh leaf that the 0.1 specular remnant (grazing sheen) still lifted; near fresh leaves sat at half the dry target.
- Sweeps (deleted), leaf/soil: specKeep 0, equal pivots, c .15: fresh far 1.59, patch .89/.68; pivot fresh .21, c .1, a .2/.21: all
  .53-1.49. Final: specKeep 0, contrast 0.1, pivot fresh 0.21 dry 0.3, nightAlbedo fresh 0.21 dry 0.18.
- night-fix/before = same staging on the first-pass tree (4 source files stashed, popped; stash list empty), night-fix/after = fixed tree.
  22:00 lit 1.08 unlit 1.04 darkest .72; 02:00 lit .65 unlit .84 darkest .53; surface leaf under the ant 1.16 / .77 (were .12 / 1.40).
  Noon before/after identical but 12 pixels at one leaf margin. Ground median 0.234 / 0.281 both.
- nightLeaf.test.ts now checks lit, unlit and darkest per hour; red with first-pass numbers (2.16, 2.25), green with the final ones.
- DEVIATIONS D-APPQA-3 updated; README lists gained onboarding, portable (harness wait(ms)).
## 07:12 checks
- typecheck clean; decor 12/50, epitaph 4/8, overlays 3/20, tests/docs 1/8 green. Harness processes: 0. Not committed.

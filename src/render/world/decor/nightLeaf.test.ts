import { describe, expect, it } from 'vitest';
import { DECOR_LEAF, NIGHT_LEAF_MEASURE } from './tuning';

// app-qa item 7 (app-seams-4 report §8 item 2): pale leaf litter at night was 2.5 to 4.4 x the soil's luminance at ant height. The leaf is
// the draped decor material (hiding it or setting its night albedo to 0.01 removes it from the measured frame); its luminance follows the
// night albedo about linearly from the measured point.
describe('leaf litter at night', () => {
  it('a cream fresh leaf reads at most maxRatio x the soil beside it (measured 22:00 clear, observer low, medium)', () => {
    const m = NIGHT_LEAF_MEASURE;
    const leaf = (m.leaf * DECOR_LEAF.nightAlbedo.fresh) / m.at;
    expect(leaf / m.soil).toBeLessThanOrEqual(m.maxRatio);
  });

  it('is still a leaf: not darker than half the soil (a black hole in the litter reads as wrong as a pale one)', () => {
    const m = NIGHT_LEAF_MEASURE;
    expect((m.leaf * DECOR_LEAF.nightAlbedo.fresh) / m.at / m.soil).toBeGreaterThanOrEqual(0.5);
    expect(DECOR_LEAF.nightAlbedo.dry).toBeLessThan(DECOR_LEAF.nightAlbedo.fresh);
  });
});

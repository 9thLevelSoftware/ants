// app-qa item 7 and its fix pass (app-seams-4 report §8 item 2): leaf litter at night. The draped leaf is the material (hiding it removes the
// pale and the black leaves from the frame). Measured on rendered frames (NIGHT_LEAF_MEASURE, tuning.ts): with the albedo factor alone the
// leaf the moon lit read about 2.2 x the soil (its specular sheen, which the albedo factor does not touch) and an unlit leaf 0.11 to 0.4 x
// (its diffuse x 0.045). The night term (DECOR_LEAF.night: specular cut, albedo luminance pulled toward a pivot) brings them into the band.
import { DataTexture, PerspectiveCamera, Scene, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';
import { getPreset } from '@/render/app';
import { createWorldUniforms } from '../materials/uniforms';
import { DecorRenderer } from './DecorRenderer';
import { createDrapedMaterial } from './drapedMaterial';
import { createDecorShared } from './shared';
import { buildTestWorld } from './testWorld';
import { DECOR_LEAF, NIGHT_LEAF_MEASURE } from './tuning';

describe('leaf litter at night', () => {
  it('the measured frames were taken with the current night look (re-measure after any change of DECOR_LEAF night values)', () => {
    // Arrange
    const at = NIGHT_LEAF_MEASURE.at, cur = DECOR_LEAF;
    // Act / Assert
    expect({ dry: cur.nightAlbedo.dry, fresh: cur.nightAlbedo.fresh, ...cur.night }).toEqual({ ...at });
  });

  for (const hour of ['h22', 'h2'] as const) {
    it(`${hour === 'h22' ? '22:00' : '02:00'}: the moonlit, the unlit and the darkest leaf all read between 0.5 x and 1.3 x the soil beside them`, () => {
      // Arrange
      const m = NIGHT_LEAF_MEASURE[hour], [lo, hi] = NIGHT_LEAF_MEASURE.band;
      for (const [name, [leaf, soil]] of Object.entries(m)) {
        // Act
        const ratio = leaf / soil;
        // Assert
        expect(ratio, `${name} leaf / soil`).toBeGreaterThanOrEqual(lo);
        expect(ratio, `${name} leaf / soil`).toBeLessThanOrEqual(hi);
      }
    });
  }

  it('the night term is zero by day and full at night (uniforms)', async () => {
    // Arrange
    const camera = new PerspectiveCamera(50, 16 / 9, 0.5, 40000);
    const d = new DecorRenderer();
    await d.init({ renderer: {} as WebGLRenderer, scene: new Scene(), camera, quality: getPreset('medium'), assets: null });
    d.setWorld(buildTestWorld(), null);
    camera.position.set(600, 12, 600); camera.lookAt(650, 0, 600); camera.updateMatrixWorld();
    const u = d.shared.decor;
    // Act / Assert: day (absent and 0)
    for (const nightW of [undefined, 0]) {
      d.update({ dt: 0, time: 0, nightW });
      expect(u.uDcNight.value.toArray(), `nightW ${nightW}`).toEqual([0, 0, 0, 0]);
      expect(u.uDcNightSpec.value).toBe(1);
    }
    // Act / Assert: full night
    d.update({ dt: 0, time: 0, nightW: 1 });
    const ln = DECOR_LEAF.night;
    expect(u.uDcNight.value.x).toBe(1);
    expect(u.uDcNight.value.y).toBeCloseTo(1 - ln.contrast, 6);
    expect(u.uDcNight.value.z).toBeCloseTo(ln.pivot.fresh * DECOR_LEAF.nightAlbedo.fresh, 6);
    expect(u.uDcNight.value.w).toBeCloseTo(ln.pivot.dry * DECOR_LEAF.nightAlbedo.dry, 6);
    expect(u.uDcNightSpec.value).toBeCloseTo(ln.specKeep, 6);
    // dusk: the contrast cut and the specular cut ramp with the night weight
    d.update({ dt: 0, time: 0, nightW: 0.5 });
    expect(u.uDcNight.value.y).toBeCloseTo(0.5 * (1 - ln.contrast), 6);
    expect(u.uDcNightSpec.value).toBeCloseTo(1 + 0.5 * (ln.specKeep - 1), 6);
  });

  it('the shader applies the night term to leaf pixels only, and skips it when the uniforms are neutral (day)', () => {
    // Arrange
    const tex = () => new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    const mat = createDrapedMaterial(createDecorShared(createWorldUniforms()), { freshAlbedo: tex(), freshAlpha: tex(), dryAlbedo: tex(), dryAlpha: tex(), moss: tex() });
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\n#include <beginnormal_vertex>\n#include <begin_vertex>\n#include <project_vertex>',
      fragmentShader: '#include <common>\n#include <clipping_planes_fragment>\n#include <map_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>\n#include <lights_fragment_begin>\n#include <aomap_fragment>',
    } as unknown as WebGLProgramParametersWithUniforms;
    // Act
    mat.onBeforeCompile(shader, undefined as never);
    const frag = shader.fragmentShader;
    // Assert
    expect(shader.uniforms.uDcNight).toBeDefined();
    expect(shader.uniforms.uDcNightSpec).toBeDefined();
    expect(frag).toContain('if (uDcNight.x > 0.0) col *= pow(');
    expect(frag).toMatch(/if \(dcLeaf && uDcNightSpec < 1\.0\) \{ reflectedLight\.directSpecular \*= uDcNightSpec; reflectedLight\.indirectSpecular \*= uDcNightSpec; \}\n#include <aomap_fragment>/);
    // dcLeaf is set in the leaf branch only (reset for every item)
    expect(frag).toContain('dcShade = 0.0; dcLeaf = false;');
    expect((frag.match(/dcLeaf = true;/g) ?? []).length).toBe(1);
  });
});

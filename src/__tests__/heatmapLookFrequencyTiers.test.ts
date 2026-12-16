/**
 * HeatmapLook paints the Population heatmap in frequency tiers (CONTEXT.md, #207):
 * every node falls in one of six tiers, and each tier takes one evenly spaced
 * position t on the ramp. A node with no frequency entry gets no tier at all.
 *
 * Expected t values come from the tier table in issue #207.
 */

import { describe, expect, it } from 'vitest'
import HeatmapLook from '../looks/heatmapLook.ts'

describe('HeatmapLook.frequencyTierRampPosition — frequency → ramp position', () => {

    it.each([
        [0, 0.0],          // absent
        [1e-9, 0.2],       // just above 0
        [0.0499, 0.2],
        [0.05, 0.4],
        [0.0999, 0.4],
        [0.10, 0.6],
        [0.2999, 0.6],
        [0.30, 0.8],
        [0.999999, 0.8],   // just below 1
        [1, 1.0],          // everyone
    ])('frequency %s → t %s', (frequency, t) => {
        expect(HeatmapLook.frequencyTierRampPosition(frequency)).toBeCloseTo(t, 10)
    })

    it('a missing frequency has no tier', () => {
        expect(HeatmapLook.frequencyTierRampPosition(undefined)).toBeUndefined()
    })
})

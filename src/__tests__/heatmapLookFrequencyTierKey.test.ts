// @vitest-environment jsdom
/**
 * The frequency-tier key (#208): six swatches, 0% to 100%, each labeled with its
 * tier's range. Labels and colors come from HeatmapLook's tier table, the same
 * table that paints the nodes.
 *
 * Expected labels are the intervals in issue #205 (item 2).
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as THREE from 'three'
import HeatmapLook from '../looks/heatmapLook.ts'
import { cetL12 } from '../utils/color/color-ramps.js'
import eventBus from '../utils/eventBus.ts'

describe('HeatmapLook.frequencyTierKeyEntries — the key built from the tier table', () => {

    it('labels the six tiers with their ranges, lowest first', () => {
        expect(HeatmapLook.frequencyTierKeyEntries().map(entry => entry.label)).toEqual([
            '0%',
            '0 – 5%',
            '5 – 10%',
            '10 – 30%',
            '30 – 100%',
            '100%',
        ])
    })

    it('gives each swatch its tier\'s shade: evenly spaced along the ramp, as the nodes are painted (#207)', () => {
        expect(HeatmapLook.frequencyTierKeyEntries().map(entry => entry.color.getHexString())).toEqual(
            [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => cetL12.color(t).getHexString()))
    })
})

describe('HeatmapLook — one tier table drives both the key and the painting', () => {

    const original = HeatmapLook.FREQUENCY_TIERS
    afterEach(() => { HeatmapLook.FREQUENCY_TIERS = original })

    it('moving a cutoff moves the key label and the painted tier together', () => {
        HeatmapLook.FREQUENCY_TIERS = [
            { exactly: 0 },
            { below: 0.05 },
            { below: 0.10 },
            { below: 0.50 },   // was 0.30
            { below: 1 },
            { exactly: 1 },
        ]

        expect(HeatmapLook.frequencyTierKeyEntries().map(entry => entry.label).slice(3)).toEqual([
            '10 – 50%', '50 – 100%', '100%',
        ])
        expect(HeatmapLook.frequencyTierRampPosition(0.40)).toBeCloseTo(0.6, 10)
    })
})

describe('HeatmapLook — the frequency-tier key in the Population panel footer', () => {

    let look: HeatmapLook
    let footer: HTMLElement

    const keys = () => document.querySelectorAll('.frequency-tier-key')
    const texts = (selector: string) => [...footer.querySelectorAll(selector)].map(cell => cell.textContent)

    beforeEach(() => {
        footer = document.createElement('div')
        document.body.appendChild(footer)
        look = new HeatmapLook('heatmapLook', { genomicService: { nodeMetadata: new Map() }, tierKeyContainer: footer })
        look.activate(new THREE.Scene())
    })

    afterEach(() => {
        look.dispose()
        document.body.innerHTML = ''
    })

    it('is in the footer, titled Key, as soon as the Look is active, with nothing selected', () => {
        expect(keys()).toHaveLength(1)
        expect(texts('.frequency-tier-key__title')).toEqual(['Key'])
        expect(texts('.frequency-tier-key__label')).toEqual(
            HeatmapLook.frequencyTierKeyEntries().map(entry => entry.label))
    })

    it('stays, as one key, through selection, deselection and reopening the panel', () => {
        eventBus.publish('population:selected', { acronym: 'CHS' })
        eventBus.publish('population:deselected', { population: {}, acronym: 'CHS' })
        eventBus.publish('superpopulation:selected', { acronym: 'AFR' })
        expect(keys()).toHaveLength(1)

        look.deactivate()
        look.activate(new THREE.Scene())
        expect(keys()).toHaveLength(1)
        expect(footer.contains(keys()[0])).toBe(true)
    })

    it('is removed when the Look is disposed', () => {
        look.dispose()
        expect(keys()).toHaveLength(0)
    })
})

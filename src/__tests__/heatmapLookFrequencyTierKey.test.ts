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
            '>0 – <5%',
            '5 – <10%',
            '10 – <30%',
            '30 – <100%',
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
            '10 – <50%', '50 – <100%', '100%',
        ])
        expect(HeatmapLook.frequencyTierRampPosition(0.40)).toBeCloseTo(0.6, 10)
    })
})

describe('HeatmapLook — the frequency-tier key on screen', () => {

    let look: HeatmapLook

    const key = () => document.querySelector('.frequency-tier-key') as HTMLElement | null
    const isShown = () => key() !== null && key()!.style.display !== 'none'
    const labels = () => [...key()!.querySelectorAll('.frequency-tier-key__label')].map(cell => cell.textContent)

    beforeEach(() => {
        const scene = new THREE.Scene()
        const genomicService = { nodeMetadata: new Map() }
        look = new HeatmapLook('heatmapLook', { genomicService })
        look.activate(scene)
    })

    afterEach(() => {
        look.dispose()
        document.body.innerHTML = ''
    })

    it('is hidden while nothing is selected', () => {
        expect(isShown()).toBe(false)
    })

    it('shows the six tiers, lowest first, while a population is selected', () => {
        eventBus.publish('population:selected', { acronym: 'CHS' })

        expect(isShown()).toBe(true)
        expect(labels()).toEqual(HeatmapLook.frequencyTierKeyEntries().map(entry => entry.label))
        expect(labels()[0]).toBe('0%')
    })

    it('shows while a superpopulation is selected', () => {
        eventBus.publish('superpopulation:selected', { acronym: 'AFR' })
        expect(isShown()).toBe(true)
    })

    it('hides on deselection, and comes back on the next selection', () => {
        eventBus.publish('population:selected', { acronym: 'CHS' })
        eventBus.publish('population:deselected', { population: {}, acronym: 'CHS' })
        expect(isShown()).toBe(false)

        eventBus.publish('superpopulation:selected', { acronym: 'AFR' })
        eventBus.publish('superpopulation:deselected', { superpopulation: {}, acronym: 'AFR' })
        expect(isShown()).toBe(false)

        eventBus.publish('population:selected', { acronym: 'YRI' })
        expect(isShown()).toBe(true)
    })

    it('hides when the Look deactivates (leaving the Population widget), and comes back on the next selection', () => {
        eventBus.publish('population:selected', { acronym: 'CHS' })

        look.deactivate()
        expect(isShown()).toBe(false)

        look.activate(new THREE.Scene())
        eventBus.publish('population:selected', { acronym: 'CHS' })
        expect(isShown()).toBe(true)
    })

    it('is one key, however many selections come and go', () => {
        eventBus.publish('population:selected', { acronym: 'CHS' })
        eventBus.publish('population:selected', { acronym: 'YRI' })
        eventBus.publish('superpopulation:selected', { acronym: 'AFR' })
        expect(document.querySelectorAll('.frequency-tier-key')).toHaveLength(1)
    })
})

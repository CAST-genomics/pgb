// @vitest-environment jsdom
/**
 * Selecting a population or superpopulation paints each node the shade of its
 * frequency tier (#207); a node with no entry for the selection wears the
 * default node color, never the "absent" shade. Deselection returns every node
 * to the default. Driven through the event bus, as the Population widget does.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as THREE from 'three'
import HeatmapLook from '../looks/heatmapLook.ts'
import Look from '../looks/look.ts'
import eventBus from '../utils/eventBus.ts'
import { cetL12 } from '../utils/color/color-ramps.js'

const FREQUENCIES: Record<string, { population: Record<string, number>; superpopulation: Record<string, number> }> = {
    core:   { population: { YRI: 1 },    superpopulation: { AFR: 1 } },
    rare:   { population: { YRI: 0.02 }, superpopulation: { AFR: 0.07 } },
    absent: { population: { YRI: 0 },    superpopulation: { AFR: 0 } },
    noData: { population: {},            superpopulation: {} },
}

let scene: THREE.Scene
let look: HeatmapLook
const meshes = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>()

const colorOf = (nodeName: string) => meshes.get(nodeName)!.material.color.getHexString()
const hex = (color: THREE.Color) => color.getHexString()
const defaultHex = () => new THREE.Color(Look.DEFAULT_NODE_COLOR).getHexString()

beforeEach(() => {
    scene = new THREE.Scene()
    const group = new THREE.Group()
    group.name = 'NodeMeshGroup'
    meshes.clear()
    for (const nodeName of Object.keys(FREQUENCIES)) {
        const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial())
        mesh.userData = { nodeName, type: 'node' }
        group.add(mesh)
        meshes.set(nodeName, mesh)
    }
    scene.add(group)

    const genomicService = {
        nodeMetadata: new Map(Object.entries(FREQUENCIES).map(([name, frequency]) => [name, { length: 1, frequency }])),
    }
    look = new HeatmapLook('heatmapLook', { genomicService })
    look.activate(scene)
})

afterEach(() => {
    look.dispose()
})

describe('HeatmapLook — painting frequency tiers', () => {

    it('a population selection paints each node its tier shade', () => {
        eventBus.publish('population:selected', { acronym: 'YRI' })

        expect(colorOf('core')).toBe(hex(cetL12.color(1.0)))
        expect(colorOf('rare')).toBe(hex(cetL12.color(0.2)))
        expect(colorOf('absent')).toBe(hex(cetL12.color(0.0)))
    })

    it('a superpopulation selection paints each node its tier shade', () => {
        eventBus.publish('superpopulation:selected', { acronym: 'AFR' })

        expect(colorOf('core')).toBe(hex(cetL12.color(1.0)))
        expect(colorOf('rare')).toBe(hex(cetL12.color(0.4)))
        expect(colorOf('absent')).toBe(hex(cetL12.color(0.0)))
    })

    it('a node with no frequency for the selection wears the default color, not the absent shade', () => {
        eventBus.publish('population:selected', { acronym: 'YRI' })

        expect(colorOf('noData')).toBe(defaultHex())
        expect(colorOf('noData')).not.toBe(hex(cetL12.color(0.0)))
    })

    it('deselection returns every node to the default color', () => {
        eventBus.publish('superpopulation:selected', { acronym: 'AFR' })
        eventBus.publish('superpopulation:deselected', { superpopulation: {}, acronym: 'AFR' })

        for (const nodeName of meshes.keys()) expect(colorOf(nodeName)).toBe(defaultHex())
    })
})

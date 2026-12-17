import * as THREE from 'three';
import Look from "./look.ts"
import {assemblyMetadataService } from "../assemblyMetadataService.ts"
import {frequencyAnalysisService} from "../frequencyAnalysisService.js"
import { cetL12 } from "../utils/color/color-ramps.js"
import RibbonMaterialFactory from "../ribbonMaterialFactory.js"
import { PopulationBreakdown } from "../populationBreakdown.ts"
import { FrequencyTierKey, type FrequencyTierKeyEntry } from "../frequencyTierKey.ts"

/**
 * Parameter-binding events (the Look's "shader uniforms" — inputs that drive
 * its appearance while active). Subscribed in `activate()`, drained in
 * `Look.deactivate()`.
 *
 *   superpopulation:selected    — color nodes by frequency within the chosen
 *                                 superpopulation (from PopulationWidget).
 *                                 Payload: { acronym }.
 *   superpopulation:deselected  — clear superpopulation heatmap colors.
 *                                 Payload: {}.
 *   population:selected         — color nodes by frequency within the chosen
 *                                 population (from PopulationWidget).
 *                                 Payload: { acronym }.
 *   population:deselected       — clear population heatmap colors.
 *                                 Payload: {}.
 *   graph:clearing              — the graph is being rebuilt: close the
 *                                 population breakdown.
 *   node click (RaycastService) — left-click on a node opens the population
 *                                 breakdown for it (#174). Not an event-bus
 *                                 event; registered through the raycaster's
 *                                 click hook, released with the bus
 *                                 subscriptions on deactivate.
 *
 * HeatmapLook is active for as long as the Population widget is up, selection
 * or not: with nothing selected the nodes wear the default color.
 *
 * Population breakdown (CONTEXT.md). One at a time; clicking the node already
 * shown is a no-op; background clicks leave it open. While open, the node it
 * describes carries a halo of its own — deliberately not the cyan
 * track-pointer dot, which follows the annotation track and moves while the
 * user scrubs; the halo stays put. The selected population's row is bold and
 * follows the selection live; a superpopulation selection bolds none.
 */
/**
 * Narrows a scene child to a mesh carrying exactly one material — the shape
 * every node mesh in NodeMeshGroup has. Non-mesh children (helpers, feedback
 * dots) and multi-material meshes are skipped rather than blindly cast.
 */
/**
 * The slice of RaycastService HeatmapLook binds to: its click hook. Left-click
 * arrives as a `pointerup` with button 0; right-click arrives both as a
 * `pointerup` with button 2 and as a `contextmenu`. `intersection` is null on
 * a background click.
 */
interface NodeClickSource {
    registerClickHandler(handler: (intersection: NodeClickIntersection | null, event: { type: string; button: number }) => void): () => void
}

interface NodeClickIntersection {
    object: THREE.Object3D
}

/** The halo on the node the breakdown describes, and what to restore on removal. */
interface BreakdownMark {
    mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
    node: THREE.Mesh
    nodeRenderOrder: number
}

/**
 * One row of the frequency-tier table: a single exact frequency, or every
 * frequency below `below` that an earlier row has not already claimed.
 */
type FrequencyTier = { exactly: number } | { below: number }

function tierHolds(tier: FrequencyTier, frequency: number): boolean {
    return 'exactly' in tier ? frequency === tier.exactly : frequency < tier.below
}

/** A frequency (0–1) as a percentage number, free of float noise: 0.3 → "30". */
function percent(frequency: number): string {
    return String(Number((frequency * 100).toFixed(4)))
}

/**
 * A tier's range as the key shows it: an exact tier is its value ("100%"); a
 * cutoff tier runs from where the tier before it ends to its cutoff ("5 – 10%").
 * No < or > signs: the key orders the tiers, and the exact 0% and 100% tiers
 * sit at either end, which says where each boundary falls.
 */
function tierLabel(tier: FrequencyTier, previous: FrequencyTier | undefined): string {
    if ('exactly' in tier) return `${percent(tier.exactly)}%`
    const lower = previous === undefined ? 0 : 'exactly' in previous ? previous.exactly : previous.below
    return `${percent(lower)} – ${percent(tier.below)}%`
}

function isSingleMaterialMesh(object: THREE.Object3D): object is THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
    return (object as THREE.Mesh).isMesh === true && !Array.isArray((object as THREE.Mesh).material)
}

class HeatmapLook extends Look {

    static BREAKDOWN_MARK_NAME = 'PopulationBreakdownMark'
    // Bright red: stands out against the single-hue blue heatmap ramp and the
    // ivory background, and is distinct from the cyan track-pointer dot.
    static BREAKDOWN_MARK_COLOR = '#ff0000'
    // Total on-screen width of the halo; the node ribbon sits centered in it.
    static BREAKDOWN_MARK_WIDTH_PIXELS = Look.NODE_LINE_WIDTH_PIXELS + 3
    static BREAKDOWN_MARGIN_PX = 12

    /**
     * Frequency tiers (CONTEXT.md), lowest first. A tier is either one exact
     * frequency or everything below a cutoff (and at or above the tier before
     * it); a frequency belongs to the first tier that holds it, so the order of
     * the rows matters. Each tier paints one shade: tiers are spaced evenly along
     * the ramp (t = position ÷ (count − 1)), not placed at their cutoffs, so
     * neighbouring tiers stay distinguishable. Rationale:
     * notes/ui/color/frequency-tier-shades.html. The frequency-tier key is built
     * from this table too, so moving a cutoff is a one-line edit here that
     * changes the painting and the key together.
     */
    static FREQUENCY_TIERS: ReadonlyArray<FrequencyTier> = [
        { exactly: 0 },     // in no one
        { below: 0.05 },
        { below: 0.10 },
        { below: 0.30 },
        { below: 1 },
        { exactly: 1 },     // in everyone
    ]

    /**
     * Ramp position t ∈ [0, 1] of the frequency tier `frequency` falls in, or
     * undefined when there is no frequency (or it lies outside every tier).
     */
    static frequencyTierRampPosition(frequency: number | undefined): number | undefined {
        if (frequency === undefined) return undefined
        const tiers = HeatmapLook.FREQUENCY_TIERS
        const position = tiers.findIndex(tier => tierHolds(tier, frequency))
        return position < 0 ? undefined : HeatmapLook.rampPositionOfTierAt(position)
    }

    /** The shade of the tier at `position` in FREQUENCY_TIERS. */
    private static rampPositionOfTierAt(position: number): number {
        return position / (HeatmapLook.FREQUENCY_TIERS.length - 1)
    }

    /**
     * The frequency-tier key: one entry per tier, lowest first, each with its
     * range as a label ("30 – 100%") and the color its nodes are painted.
     */
    static frequencyTierKeyEntries(): FrequencyTierKeyEntry[] {
        const tiers = HeatmapLook.FREQUENCY_TIERS
        return tiers.map((tier, position) => ({
            label: tierLabel(tier, tiers[position - 1]),
            color: cetL12.color(HeatmapLook.rampPositionOfTierAt(position)),
        }))
    }

    raycastService: NodeClickSource | undefined
    graphContainer: HTMLElement | null
    private breakdown: PopulationBreakdown | null = null
    private breakdownMark: BreakdownMark | null = null
    private tierKeyContainer: HTMLElement | null
    private tierKey: FrequencyTierKey | null = null
    private selectedPopulationAcronym: string | null = null

    constructor(name: string, config: any) {
        super(name, config)
        this.raycastService = config.raycastService
        this.graphContainer = config.graphContainer ?? null
        this.tierKeyContainer = config.tierKeyContainer ?? null
    }

    static createHeatmapLook(name: string, config: any): HeatmapLook {
        return new HeatmapLook(name, config);
    }

    /** Node and Length. No State row: under HeatmapLook it would always read "normal". */
    createNodeTooltipContent(nodeObject: THREE.Object3D): string {
        return this.createNodeDetailsTooltip(nodeObject, { showState: false })
    }

    handleSelectionEvent(data: { acronym: string }, eventType: string): void {
        const { acronym } = data

        this.selectedPopulationAcronym = eventType === 'population' ? acronym : null
        this.breakdown?.setSelectedPopulation(this.selectedPopulationAcronym)

        const defaultColor = new THREE.Color(Look.DEFAULT_NODE_COLOR)
        this.paintNodes(nodeName => {
            const { frequency } = this.genomicService.nodeMetadata.get(nodeName)

            let rawFrequency: number | undefined
            if (eventType === 'superpopulation') {
                rawFrequency = frequency.superpopulation[ acronym ]
            } else if (eventType === 'population') {
                rawFrequency = frequency.population[ acronym ]
            }

            // No frequency is not 0%: the 0% tier claims the node is in no one,
            // so a node without an entry wears the default color, not that shade.
            const t = HeatmapLook.frequencyTierRampPosition(rawFrequency)
            return t === undefined ? defaultColor : cetL12.color(t)
        })
    }

    /**
     * Nothing selected: every node back to the default color. The Population
     * widget stays up (and this Look active) through a deselection.
     */
    handleDeselectionEvent(): void {
        this.selectedPopulationAcronym = null
        this.breakdown?.setSelectedPopulation(null)

        const defaultColor = new THREE.Color(Look.DEFAULT_NODE_COLOR)
        this.paintNodes(() => defaultColor)
    }

    /**
     * The key, built once from the same tier table that paints the nodes, into the
     * Population panel's footer. The panel is up exactly while this Look is active,
     * so the key needs no showing or hiding: it comes and goes with the panel.
     */
    private mountTierKey(): void {
        if (this.tierKey || !this.tierKeyContainer) return
        this.tierKey = new FrequencyTierKey(HeatmapLook.frequencyTierKeyEntries(), this.tierKeyContainer)
    }

    private paintNodes(colorForNode: (nodeName: string) => THREE.Color): void {

        if (!this.activeScene) return
        const nodeMeshGroup = this.activeScene.getObjectByName('NodeMeshGroup')
        if (!nodeMeshGroup) return

        for (const child of nodeMeshGroup.children) {
            if (!isSingleMaterialMesh(child)) continue

            const nodeName = child.userData?.nodeName
            if (!nodeName) continue

            const mesh = child
            const color = colorForNode(nodeName)

            // Ribbon nodes carry a ShaderMaterial whose color lives in a uniform;
            // any other material exposes .color directly.
            const { material } = mesh
            const diffuse = material instanceof THREE.ShaderMaterial ? material.uniforms.diffuse : undefined
            if (diffuse) {
                diffuse.value.copy(color)
            } else if ('color' in material) {
                (material.color as THREE.Color).copy(color)
            }
            material.needsUpdate = true
        }
    }

    activate(activeScene: THREE.Scene): void {
        super.activate(activeScene);

        this.mountTierKey()

        this.subscribe('superpopulation:deselected', () => {
            this.handleDeselectionEvent()
        });

        this.subscribe('population:deselected', () => {
            this.handleDeselectionEvent()
        });

        this.subscribe('superpopulation:selected', data => {
            this.handleSelectionEvent(data, 'superpopulation');
        });

        this.subscribe('population:selected', data => {
            this.handleSelectionEvent(data, 'population');
        });

        this.subscribe('graph:clearing', () => {
            this.closeBreakdown()
        });

        if (this.raycastService) {
            this.unsubs.push(this.raycastService.registerClickHandler(
                (intersection, event) => this.onNodeClick(intersection, event)))
        }
    }

    deactivate(): void {
        this.closeBreakdown()
        this.selectedPopulationAcronym = null
        super.deactivate()
    }

    dispose(): void {

        super.dispose()

        this.breakdown?.destroy()
        this.breakdown = null

        this.tierKey?.destroy()
        this.tierKey = null
    }

    /**
     * Left-click on a node opens the breakdown for it. Everything else — right
     * button (which also arrives here, as a pointerup and as a contextmenu),
     * edges, empty background — leaves the breakdown as it is.
     */
    private onNodeClick(intersection: NodeClickIntersection | null, event: { type: string; button: number }): void {
        if (event.type !== 'pointerup' || event.button !== 0) return

        const node = intersection?.object
        if (!(node instanceof THREE.Mesh) || node.userData.type !== 'node') return

        const nodeName: string = node.userData.nodeName
        if (this.breakdown?.nodeName === nodeName) return

        this.openBreakdown(nodeName, node)
    }

    private openBreakdown(nodeName: string, nodeMesh: THREE.Mesh): void {
        if (!this.breakdown) {
            this.breakdown = new PopulationBreakdown({
                defaultPosition: panel => this.breakdownDefaultPosition(panel),
                onClose: () => this.removeBreakdownMark(),
            })
        }

        this.breakdown.show(
            nodeName,
            assemblyMetadataService.getPopulationBreakdownRows(nodeName),
            this.selectedPopulationAcronym)

        this.removeBreakdownMark()
        this.addBreakdownMark(nodeMesh)
    }

    private closeBreakdown(): void {
        this.breakdown?.close()
        this.removeBreakdownMark()
    }

    /** Upper right of the graph area, below the locus caption at its top. */
    private breakdownDefaultPosition(panel: HTMLElement): { left: number; top: number } {
        const margin = HeatmapLook.BREAKDOWN_MARGIN_PX
        const container = this.graphContainer
        if (!container) {
            return { left: margin, top: margin }
        }

        const area = container.getBoundingClientRect()
        const caption = container.querySelector('.pgb-locus-display')
        const below = caption ? caption.getBoundingClientRect().bottom : area.top
        return {
            left: Math.max(area.left + margin, area.right - panel.offsetWidth - margin),
            top: below + margin,
        }
    }

    /**
     * The halo: a wider ribbon over the node's own geometry, drawn just under
     * the marked node and over every other one. Lives outside NodeMeshGroup so
     * the raycaster never sees it, and sizes itself per frame rather than
     * joining the ribbon registry's tick.
     */
    private addBreakdownMark(nodeMesh: THREE.Mesh): void {
        if (!this.activeScene) return

        const material = RibbonMaterialFactory.createMaterial(HeatmapLook.BREAKDOWN_MARK_COLOR)
        material.depthWrite = false

        const mark = new THREE.Mesh(nodeMesh.geometry, material)
        mark.name = HeatmapLook.BREAKDOWN_MARK_NAME
        mark.renderOrder = 1
        mark.matrixAutoUpdate = false
        nodeMesh.updateWorldMatrix(true, false)
        mark.matrix.copy(nodeMesh.matrixWorld)
        mark.onBeforeRender = (renderer, _scene, camera) => {
            // The graph camera is orthographic, as for the node ribbons.
            material.uniforms.halfWidth.value = RibbonMaterialFactory.computeHalfWidth(
                camera as THREE.OrthographicCamera, HeatmapLook.BREAKDOWN_MARK_WIDTH_PIXELS, renderer.domElement)
        }

        this.breakdownMark = { mesh: mark, node: nodeMesh, nodeRenderOrder: nodeMesh.renderOrder }
        nodeMesh.renderOrder = 2
        this.activeScene.add(mark)
    }

    private removeBreakdownMark(): void {
        if (!this.breakdownMark) return
        const { mesh, node, nodeRenderOrder } = this.breakdownMark

        node.renderOrder = nodeRenderOrder
        mesh.removeFromParent()
        mesh.material.dispose()
        this.breakdownMark = null
    }

}

export default HeatmapLook

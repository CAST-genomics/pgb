import type * as THREE from 'three'

/** One swatch of the frequency-tier key: a tier's range and the color its nodes wear. */
export interface FrequencyTierKeyEntry {
    label: string
    color: THREE.Color
}

/**
 * The frequency-tier key (#208): one swatch per frequency tier, lowest first, each
 * labeled with its tier's range. Once the heatmap shades in tiers, a shade stands
 * for a named range that can't be read off the color alone.
 *
 * It draws the entries HeatmapLook gives it into `parent`, the Population panel's
 * footer. It has no visibility of its own: it is on screen whenever the panel is.
 */
export class FrequencyTierKey {

    readonly element: HTMLElement

    constructor(entries: FrequencyTierKeyEntry[], parent: HTMLElement) {
        this.element = document.createElement('div')
        this.element.className = 'frequency-tier-key'

        const title = document.createElement('div')
        title.className = 'frequency-tier-key__title'
        title.textContent = 'Key'

        const tiers = document.createElement('div')
        tiers.className = 'frequency-tier-key__tiers'

        for (const { label, color } of entries) {
            const tier = document.createElement('div')
            tier.className = 'frequency-tier-key__tier'

            const text = document.createElement('span')
            text.className = 'frequency-tier-key__label'
            text.textContent = label

            const swatch = document.createElement('span')
            swatch.className = 'frequency-tier-key__swatch'
            swatch.style.backgroundColor = `#${color.getHexString()}`

            tier.append(text, swatch)
            tiers.appendChild(tier)
        }

        this.element.append(title, tiers)
        parent.appendChild(this.element)
    }

    destroy(): void {
        this.element.remove()
    }
}

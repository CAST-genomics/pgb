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
 * HeatmapLook's panel, like the population breakdown: it draws the entries it is
 * given and holds no opinion about when to show — HeatmapLook decides that. Like
 * the breakdown it lives on `document.body`, outside the 3D container, so pointer
 * events on it never reach the raycaster.
 */
export class FrequencyTierKey {

    readonly element: HTMLElement

    constructor(entries: FrequencyTierKeyEntry[], parent: HTMLElement = document.body) {
        this.element = document.createElement('div')
        this.element.className = 'frequency-tier-key'
        this.element.style.display = 'none'

        const title = document.createElement('div')
        title.className = 'frequency-tier-key__title'
        title.textContent = 'Frequency'
        this.element.appendChild(title)

        for (const { label, color } of entries) {
            const row = document.createElement('div')
            row.className = 'frequency-tier-key__row'

            const swatch = document.createElement('span')
            swatch.className = 'frequency-tier-key__swatch'
            swatch.style.backgroundColor = `#${color.getHexString()}`

            const text = document.createElement('span')
            text.className = 'frequency-tier-key__label'
            text.textContent = label

            row.append(swatch, text)
            this.element.appendChild(row)
        }

        parent.appendChild(this.element)
    }

    show(): void {
        this.element.style.display = ''
    }

    hide(): void {
        this.element.style.display = 'none'
    }

    destroy(): void {
        this.element.remove()
    }
}

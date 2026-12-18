// @vitest-environment jsdom

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

// PopulationOnlyWidget imports `globals` from the entry point, which would boot
// the whole app. Nothing on the show/hide path uses it.
vi.mock('../main.js', () => ({ globals: {} }))

import AssemblyWidget from '../widgets/assemblyWidget.ts'
import PopulationOnlyWidget from '../widgets/populationOnlyWidget.ts'
import PCLAIWidget from '../widgets/pclaiWidget.ts'
import { pclaiCoordinateService } from '../widgets/pclaiCoordinateService.js'

/**
 * A panel hides in two steps: `show` comes off at once, then `display: none`
 * lands when the 200ms fade is over. Reopening it inside that window has to win
 * over the pending `display: none` (#215).
 */
interface Card {
    showCard(): void
    hideCard(): void
    destroy(): void
}

const FADE_MS = 200

const panels: Array<[string, (container: HTMLElement) => Card]> = [
    [ 'Assembly', container => new AssemblyWidget(container, {}, {}) ],
    [ 'Population', container => new PopulationOnlyWidget(container) ],
    [ 'PCLAI', container => new PCLAIWidget(container, {}, {}) ],
]

describe.each(panels)('%s panel', (_name, createPanel) => {

    let container: HTMLElement
    let panel: Card

    beforeEach(() => {
        vi.useFakeTimers()
        document.body.innerHTML = `
            <div id="panel">
                <input id="assembly-search"><input id="pclai-search">
                <div class="list-group"></div>
            </div>`
        container = document.getElementById('panel')!
        panel = createPanel(container)
        panel.showCard()
        vi.runAllTimers()
    })

    afterEach(() => {
        panel.destroy()
        vi.useRealTimers()
    })

    function expectVisible() {
        expect(container.style.display).toBe('')
        expect(container.classList.contains('show')).toBe(true)
    }

    it('stays visible when shown again before the fade-out ends', () => {
        panel.hideCard()
        vi.advanceTimersByTime(FADE_MS / 2)
        panel.showCard()
        vi.runAllTimers()

        expectVisible()
    })

    it('stays visible when hidden twice, then shown before the fade-out ends', () => {
        panel.hideCard()
        vi.advanceTimersByTime(FADE_MS / 2)
        panel.hideCard()
        panel.showCard()
        vi.runAllTimers()

        expectVisible()
    })

    it('is removed from display only once the fade-out ends', () => {
        panel.hideCard()
        expect(container.classList.contains('show')).toBe(false)

        vi.advanceTimersByTime(FADE_MS - 1)
        expect(container.style.display).toBe('')

        vi.advanceTimersByTime(1)
        expect(container.style.display).toBe('none')
    })
})

const KEYS = [ 'HG00097#1#CM089203.1', 'HG00099#2#CM089999.1' ]

const searchablePanels: Array<[string, string, (container: HTMLElement) => Card & { configure(): void }]> = [
    [ 'Assembly', 'assembly-search', container => new AssemblyWidget(container, { assemblySet: new Set(KEYS) }, {}) ],
    [ 'PCLAI', 'pclai-search', container => new PCLAIWidget(container, {}, {}) ],
]

describe.each(searchablePanels)('%s panel search', (_name, searchId, createPanel) => {

    let panel: Card & { configure(): void }

    beforeEach(() => {
        vi.useFakeTimers()
        vi.spyOn(pclaiCoordinateService, 'getAllCoordinateKeys').mockReturnValue(KEYS)
        document.body.innerHTML = `
            <div id="panel">
                <input id="${ searchId }">
                <div class="list-group"></div>
            </div>`
        panel = createPanel(document.getElementById('panel')!)
        panel.configure()
        panel.showCard()
        vi.runAllTimers()
    })

    afterEach(() => {
        panel.destroy()
        vi.restoreAllMocks()
        vi.useRealTimers()
    })

    it('starts empty, with every row listed, when reopened before the fade-out ends', () => {
        const search = document.getElementById(searchId) as HTMLInputElement
        const hiddenRows = () => document.querySelectorAll('.list-group-item.d-none').length

        search.value = 'HG00097'
        search.dispatchEvent(new Event('input'))
        expect(hiddenRows()).toBe(1)

        panel.hideCard()
        vi.advanceTimersByTime(FADE_MS / 2)
        panel.showCard()
        vi.runAllTimers()

        expect(search.value).toBe('')
        expect(hiddenRows()).toBe(0)
    })
})

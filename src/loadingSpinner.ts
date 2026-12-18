/**
 * The spinner shown, centred on the viewport, while a dataset is fetched and built (#223).
 *
 * App chrome, not graph appearance — it says a load is under way and nothing about what
 * the graph looks like, so it is no Look's business. What the view shows *behind* it
 * during a load is a separate question (#216).
 *
 * Loads can overlap: a second locus can be submitted while the first is in flight. Each
 * `begin()` returns its own `end`, and only the most recently begun load can hide the
 * spinner — otherwise the first load finishing would hide it while the second still runs.
 */

import { formatLocusString } from './mountLocusDisplay.ts'

export interface LoadingSpinner {
    /** Show the spinner with `caption`; call the returned function when this load ends. */
    begin(caption: string): () => void
    dispose(): void
}

export function mountLoadingSpinner(container: HTMLElement): LoadingSpinner {
    const element = document.createElement('div')
    element.className = 'pgb-loading-spinner'
    element.style.display = 'none'
    element.setAttribute('role', 'status')
    element.innerHTML =
        '<div class="spinner-border text-secondary" aria-hidden="true"></div>' +
        '<div class="pgb-loading-spinner__caption"></div>'
    container.appendChild(element)

    const captionElement = element.querySelector('.pgb-loading-spinner__caption') as HTMLElement
    let latest = 0

    return {
        begin(caption) {
            const generation = ++latest
            captionElement.textContent = caption
            element.style.display = ''
            return () => {
                if (generation === latest) {
                    element.style.display = 'none'
                }
            }
        },
        dispose() {
            element.remove()
        },
    }
}

/** `Loading chr1:25,240,000-25,460,000…` for a locus; `Loading…` for anything else. */
export function loadingCaption(locus?: { chr: string; startBP: number; endBP: number }): string {
    if (!locus) return 'Loading…'
    return `Loading ${formatLocusString(`${locus.chr}:${locus.startBP}-${locus.endBP}`)}…`
}

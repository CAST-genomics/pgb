// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { mountLoadingSpinner, loadingCaption, type LoadingSpinner } from '../loadingSpinner.ts'

describe('mountLoadingSpinner', () => {
    let container: HTMLElement
    let spinner: LoadingSpinner

    const overlay = () => container.querySelector('.pgb-loading-spinner') as HTMLElement
    const visible = () => overlay().style.display !== 'none'
    const caption = () => overlay().querySelector('.pgb-loading-spinner__caption')!.textContent

    beforeEach(() => {
        container = document.createElement('div')
        spinner = mountLoadingSpinner(container)
    })

    it('starts hidden', () => {
        expect(visible()).toBe(false)
    })

    it('shows with its caption while a load runs, and hides when it ends', () => {
        const end = spinner.begin('Loading chr1:1-2…')
        expect(visible()).toBe(true)
        expect(caption()).toBe('Loading chr1:1-2…')

        end()
        expect(visible()).toBe(false)
    })

    it('stays up when an earlier load ends before a later one', () => {
        const endFirst = spinner.begin('first')
        const endSecond = spinner.begin('second')
        expect(caption()).toBe('second')

        endFirst()
        expect(visible()).toBe(true)

        endSecond()
        expect(visible()).toBe(false)
    })

    it('ignores ending the same load twice', () => {
        const endFirst = spinner.begin('first')
        endFirst()
        const endSecond = spinner.begin('second')
        endFirst()
        expect(visible()).toBe(true)
        endSecond()
        expect(visible()).toBe(false)
    })

    it('removes its element on dispose', () => {
        spinner.dispose()
        expect(overlay()).toBeNull()
    })
})

describe('loadingCaption', () => {
    it('names the locus, with thousands separators', () => {
        expect(loadingCaption({ chr: 'chr1', startBP: 25240000, endBP: 25460000 }))
            .toBe('Loading chr1:25,240,000-25,460,000…')
    })

    it('is generic when there is no locus', () => {
        expect(loadingCaption()).toBe('Loading…')
    })
})

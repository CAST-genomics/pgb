import { describe, it, expect } from 'vitest'
import { oversizedQueryAlert } from '../querySizeLimit.ts'

describe('oversizedQueryAlert', () => {
    it('allows a locus of exactly 1,000,000 bp', () => {
        expect(oversizedQueryAlert({ chr: 'chr1', startBP: 25_000_000, endBP: 26_000_000 })).toBeNull()
    })
    it('refuses a locus one base pair over', () => {
        expect(oversizedQueryAlert({ chr: 'chr1', startBP: 25_000_000, endBP: 26_000_001 })?.detail)
            .toBe('chr1:25,000,000-26,000,001 spans 1,000,001 bp. The maximum is 1,000,000 bp.')
    })
    it('names the gene and its locus when the query was a gene', () => {
        expect(oversizedQueryAlert({ chr: 'chrX', startBP: 31_119_221, endBP: 33_211_549 }, 'DMD')).toEqual({
            headline: 'This region is too large to load.',
            detail: 'DMD (chrX:31,119,221-33,211,549) spans 2,092,328 bp. The maximum is 1,000,000 bp. Try entering part of it as a locus.'
        })
    })
})

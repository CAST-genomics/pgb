import { describe, it, expect } from 'vitest'
import { orderAssemblyKeys } from '../widgets/orderAssemblyKeys.ts'

describe('orderAssemblyKeys', () => {
    const keys = [
        'HG00408#1#chr1',
        'HG00597#1#chr1',
        'CHM13#0#chr1',
        'HG01192#1#chr1',
        'GRCh38#0#chr1',
    ]

    it('moves pinned assemblies to the top in pinned order', () => {
        expect(orderAssemblyKeys(keys, ['GRCh38', 'CHM13'])).toEqual([
            'GRCh38#0#chr1',
            'CHM13#0#chr1',
            'HG00408#1#chr1',
            'HG00597#1#chr1',
            'HG01192#1#chr1',
        ])
    })

    it('leaves the order untouched when nothing is pinned', () => {
        expect(orderAssemblyKeys(keys, [])).toEqual(keys)
    })

    it('skips a pinned name the dataset does not contain', () => {
        expect(orderAssemblyKeys(['HG00408#1#chr1', 'GRCh38#0#chr1'], ['GRCh38', 'CHM13'])).toEqual([
            'GRCh38#0#chr1',
            'HG00408#1#chr1',
        ])
    })

    it('moves every key of a pinned assembly, keeping their relative order', () => {
        const multi = ['HG00408#1#chr1', 'GRCh38#0#chr1_KI270706v1_random', 'HG00597#1#chr1', 'GRCh38#0#chr1']
        expect(orderAssemblyKeys(multi, ['GRCh38'])).toEqual([
            'GRCh38#0#chr1_KI270706v1_random',
            'GRCh38#0#chr1',
            'HG00408#1#chr1',
            'HG00597#1#chr1',
        ])
    })

    it('matches the assembly name exactly, not by prefix', () => {
        expect(orderAssemblyKeys(['HG00408#1#chr1', 'GRCh38p14#0#chr1'], ['GRCh38'])).toEqual([
            'HG00408#1#chr1',
            'GRCh38p14#0#chr1',
        ])
    })

    it('accepts two-part assembly-haplotype keys', () => {
        expect(orderAssemblyKeys(['HG00408#1', 'CHM13#0'], ['GRCh38', 'CHM13'])).toEqual(['CHM13#0', 'HG00408#1'])
    })

    it('accepts any iterable, such as a Set', () => {
        expect(orderAssemblyKeys(new Set(keys), ['CHM13'])[0]).toBe('CHM13#0#chr1')
    })
})

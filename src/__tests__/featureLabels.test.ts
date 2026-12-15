import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { gzipSync } from 'node:zlib'
import { enstKey } from '../featureLabels'

type Feature = { name: string, transcriptId?: string }

const TABLE_TSV = '327669\tFAM110C\n141510\tTP53\n'

function stubTableFetch(body: string = TABLE_TSV, ok = true) {
    const fetchMock = vi.fn(async () =>
        new Response(ok ? gzipSync(body) : 'not found', { status: ok ? 200 : 404 }))
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
}

function sourceOf(names: string[]) {
    return {
        getFeatures: vi.fn(async (_args: unknown): Promise<Feature[]> => names.map(name => ({ name }))),
    }
}

// The table cache lives for the session (module scope): give every test a fresh module.
async function freshModule() {
    vi.resetModules()
    return import('../featureLabels')
}

beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => {}))
afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

describe('enstKey', () => {
    it('normalizes versioned, CAT-copy-suffixed and bare ENST names to the same key', () => {
        expect(enstKey('ENST00000327669.5')).toBe('327669')
        expect(enstKey('ENST00000327669.1_14')).toBe('327669')
        expect(enstKey('ENST00000327669')).toBe('327669')
    })

    it('gives no key for CAT-novel and other non-ENST names', () => {
        expect(enstKey('HG01081_pat_T0000123')).toBeUndefined()
        expect(enstKey('NM_000546.6')).toBeUndefined()
        expect(enstKey('ENSG00000141510')).toBeUndefined()
    })
})

describe('withFeatureLabels', () => {
    const query = { chr: 'chr1', start: 0, end: 1000 }

    it('replaces ENST names with gene symbols and keeps the original as transcriptId', async () => {
        const fetchMock = stubTableFetch()
        const { withFeatureLabels } = await freshModule()
        const source = withFeatureLabels(sourceOf(['ENST00000327669.5', 'ENST00000327669.1_14']), 'gencode-v48')

        const features = await source.getFeatures(query)

        expect(features).toEqual([
            { name: 'FAM110C', transcriptId: 'ENST00000327669.5' },
            { name: 'FAM110C', transcriptId: 'ENST00000327669.1_14' },
        ])
        expect(fetchMock).toHaveBeenCalledWith('/feature-labels/gencode-v48-enst-symbol.tsv.gz')
    })

    it('reads the table when the server already decoded it (Content-Encoding: gzip)', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => new Response(TABLE_TSV, { status: 200 })))
        const { withFeatureLabels } = await freshModule()
        const source = withFeatureLabels(sourceOf(['ENST00000327669.5']), 'gencode-v48')

        expect(await source.getFeatures(query)).toEqual([{ name: 'FAM110C', transcriptId: 'ENST00000327669.5' }])
    })

    it('keeps the original name for CAT-novel transcripts and ENSTs the table has no symbol for', async () => {
        stubTableFetch()
        const { withFeatureLabels } = await freshModule()
        const source = withFeatureLabels(sourceOf(['HG01081_pat_T0000123', 'ENST00000999999.1']), 'gencode-v48')

        expect(await source.getFeatures(query)).toEqual([
            { name: 'HG01081_pat_T0000123', transcriptId: 'HG01081_pat_T0000123' },
            { name: 'ENST00000999999.1', transcriptId: 'ENST00000999999.1' },
        ])
    })

    it('is idempotent when the underlying source returns the same feature objects again', async () => {
        stubTableFetch()
        const { withFeatureLabels } = await freshModule()
        const shared = [{ name: 'ENST00000327669.5' }]
        const source = withFeatureLabels({ getFeatures: async (_args: unknown) => shared }, 'gencode-v48')

        await source.getFeatures(query)
        const features = await source.getFeatures(query)

        expect(features).toEqual([{ name: 'FAM110C', transcriptId: 'ENST00000327669.5' }])
    })

    it('loads the table once for the session, however many tracks use it', async () => {
        const fetchMock = stubTableFetch()
        const { withFeatureLabels } = await freshModule()
        await withFeatureLabels(sourceOf(['ENST00000327669.5']), 'gencode-v48').getFeatures(query)
        await withFeatureLabels(sourceOf(['ENST00000141510.2']), 'gencode-v48').getFeatures(query)

        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('falls back to the original names, with a warning, when the table fails to load', async () => {
        stubTableFetch('', false)
        const { withFeatureLabels } = await freshModule()
        const source = withFeatureLabels(sourceOf(['ENST00000327669.5']), 'gencode-v48')

        expect(await source.getFeatures(query)).toEqual([{ name: 'ENST00000327669.5' }])
        expect(console.warn).toHaveBeenCalled()
    })

    it('after a failed load, warns once and does not fetch again for the session', async () => {
        const fetchMock = stubTableFetch('', false)
        const { withFeatureLabels } = await freshModule()
        const source = withFeatureLabels(sourceOf(['ENST00000327669.5']), 'gencode-v48')

        await source.getFeatures(query)
        await source.getFeatures(query)

        expect(fetchMock).toHaveBeenCalledTimes(1)
        expect(console.warn).toHaveBeenCalledTimes(1)
    })

    it('falls back to the original names, with a warning, when fetch itself rejects', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('network down') }))
        const { withFeatureLabels } = await freshModule()
        const source = withFeatureLabels(sourceOf(['ENST00000327669.5']), 'gencode-v48')

        expect(await source.getFeatures(query)).toEqual([{ name: 'ENST00000327669.5' }])
        expect(console.warn).toHaveBeenCalled()
    })

    it('rejects an unknown table name: the source is returned unwrapped and nothing is fetched', async () => {
        const fetchMock = stubTableFetch()
        vi.spyOn(console, 'error').mockImplementation(() => {})
        const { withFeatureLabels } = await freshModule()
        const raw = sourceOf(['ENST00000327669.5'])

        const source = withFeatureLabels(raw, 'gencode-v99')

        expect(source).toBe(raw)
        expect(console.error).toHaveBeenCalled()
        expect(fetchMock).not.toHaveBeenCalled()
    })
})

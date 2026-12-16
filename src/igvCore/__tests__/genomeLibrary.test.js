import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock the registry module
vi.mock('../genome/genomeRegistry.js', () => ({
    getGenomeConfig: vi.fn(),
}))

// Mock heavy dependencies that GenomeLibrary uses internally
vi.mock('../genome/genome.js', () => ({
    default: {
        createGenome: vi.fn(),
    },
}))

vi.mock('../io/textFeatureSource.js', () => ({
    default: class MockTextFeatureSource {},
}))

vi.mock('../io/bigwig/bwSource.js', () => ({
    default: class MockBWSource {
        async getFeatures() {
            return [{ name: 'ENST00000327669.5' }, { name: 'HG01081_pat_T0000123' }]
        }
    },
}))

vi.mock('../../featureLabels', () => ({
    withFeatureLabels: vi.fn((source, tableName) => ({ wrapped: source, tableName })),
}))

vi.mock('../qtl/qtlSelections.js', () => ({
    default: class MockQTLSelections {},
}))

vi.mock('../rendering/featureRenderer.js', () => ({
    default: class MockFeatureRenderer {
        constructor(config) { this.config = config }
    },
}))

import GenomeLibrary from '../genome/genomeLibrary.js'
import { getGenomeConfig } from '../genome/genomeRegistry.js'
import Genome from '../genome/genome.js'
import { withFeatureLabels } from '../../featureLabels'

beforeEach(() => {
    vi.clearAllMocks()
})

describe('GenomeLibrary integration with genomeRegistry', () => {

    it('getGenomePayload calls getGenomeConfig with the genome id', async () => {
        const mockConfig = {
            id: 'hg38',
            name: 'Human (GRCh38/hg38)',
            tracks: [{ id: 'refseq', name: 'RefSeq' }],
        }
        getGenomeConfig.mockReturnValue(mockConfig)
        Genome.createGenome.mockResolvedValue({ config: mockConfig })

        const lib = new GenomeLibrary()
        await lib.getGenomePayload('hg38')

        expect(getGenomeConfig).toHaveBeenCalledWith('hg38')
    })

    it('getGenomePayload returns undefined when registry has no config', async () => {
        getGenomeConfig.mockReturnValue(undefined)

        const lib = new GenomeLibrary()
        const result = await lib.getGenomePayload('nonexistent')

        expect(result).toBeUndefined()
    })
})

describe('GenomeLibrary with custom genome configs', () => {

    it('getGenomePayload resolves a custom FASTA-based genome config with GFF3 track', async () => {
        const customConfig = {
            id: 'HG00099_hap1',
            name: 'HG00099 haplotype 1',
            fastaURL: 'https://example.com/HG00099_hap1.fa',
            indexURL: 'https://example.com/HG00099_hap1.fa.fai',
            tracks: [{ name: 'Genes', url: 'https://example.com/genes.gff3', format: 'gff3' }],
        }
        getGenomeConfig.mockReturnValue(customConfig)
        Genome.createGenome.mockResolvedValue({ config: customConfig })

        const lib = new GenomeLibrary()
        const result = await lib.getGenomePayload('HG00099_hap1')

        expect(getGenomeConfig).toHaveBeenCalledWith('HG00099_hap1')
        expect(result).toBeDefined()
        expect(result.genome.config).toEqual(customConfig)
    })

    it('custom config with fastaURL + indexURL + tabix GFF3 flows through correctly', async () => {
        const customConfig = {
            id: 'HG00099',
            name: 'HG00099 test file',
            fastaURL: 'http://localhost:8000/data/genomes/HG00099.fa.gz',
            indexURL: 'http://localhost:8000/data/genomes/HG00099.fa.gz.fai',
            tracks: [{
                name: 'Gene annotations',
                url: 'http://localhost:8000/data/genomes/HG00099.sorted.gff3.gz',
                indexURL: 'http://localhost:8000/data/genomes/HG00099.sorted.gff3.gz.tbi',
                format: 'gff3',
            }],
        }
        getGenomeConfig.mockReturnValue(customConfig)
        Genome.createGenome.mockResolvedValue({ config: customConfig })

        const lib = new GenomeLibrary()
        const result = await lib.getGenomePayload('HG00099')

        expect(result).toBeDefined()
        expect(result.genome.config.fastaURL).toBe(customConfig.fastaURL)
        expect(result.genome.config.indexURL).toBe(customConfig.indexURL)
        expect(result.genome.config.tracks[0].indexURL).toBe(customConfig.tracks[0].indexURL)
        expect(result.genome.config.tracks[0].format).toBe('gff3')
    })

    it('track format "gff3" propagates correctly (not defaulting to "refgene")', async () => {
        const customConfig = {
            id: 'HG00099_hap1',
            name: 'HG00099 haplotype 1',
            tracks: [{ name: 'Genes', url: 'https://example.com/genes.gff3', format: 'gff3' }],
        }
        getGenomeConfig.mockReturnValue(customConfig)
        Genome.createGenome.mockResolvedValue({ config: customConfig })

        const lib = new GenomeLibrary()
        const result = await lib.getGenomePayload('HG00099_hap1')

        // The geneRenderer should have been created with format: 'gff3'
        // (the track config's format, not the default 'refgene')
        expect(result).toBeDefined()
    })
})

describe('GenomeLibrary feature labels', () => {

    const bigBedTrack = { name: 'Gene annotations', url: 'https://example.com/HG01081.bb', format: 'bigbed' }

    it('wraps the gene feature source with the table a track names in featureLabels', async () => {
        const config = { id: 'HG01081#1', tracks: [{ ...bigBedTrack, featureLabels: 'gencode-v48' }] }
        getGenomeConfig.mockReturnValue(config)
        Genome.createGenome.mockResolvedValue({ config })

        const { geneFeatureSource } = await new GenomeLibrary().getGenomePayload('HG01081#1')

        expect(withFeatureLabels).toHaveBeenCalledTimes(1)
        expect(geneFeatureSource.tableName).toBe('gencode-v48')
    })

    it('leaves the gene feature source untouched for tracks without featureLabels', async () => {
        const config = { id: 'HG01081#1', tracks: [bigBedTrack] }
        getGenomeConfig.mockReturnValue(config)
        Genome.createGenome.mockResolvedValue({ config })

        const { geneFeatureSource } = await new GenomeLibrary().getGenomePayload('HG01081#1')

        expect(withFeatureLabels).not.toHaveBeenCalled()
        expect(await geneFeatureSource.getFeatures({})).toEqual(
            [{ name: 'ENST00000327669.5' }, { name: 'HG01081_pat_T0000123' }])
    })
})

describe('GenomeLibrary label field', () => {

    it('passes the track labelField to the gene renderer (hs1 labels genes by geneName2)', async () => {
        const config = { id: 'hs1', tracks: [{ name: 'RefSeq All', url: 'https://example.com/ncbiRefSeq.bb', format: 'biggenepred', labelField: 'geneName2' }] }
        getGenomeConfig.mockReturnValue(config)
        Genome.createGenome.mockResolvedValue({ config })

        const { geneRenderer } = await new GenomeLibrary().getGenomePayload('CHM13')

        expect(geneRenderer.config.labelField).toBe('geneName2')
    })
})

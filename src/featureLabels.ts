/**
 * Feature labels: replace the transcript ID drawn beside a gene feature on the
 * annotation track with the feature's gene symbol (see CONTEXT.md, "feature label"
 * and "gene symbol"). Issue #198.
 */

const ENST_PATTERN = /^ENST0*(\d+)(\.\d+)?(_\d+)?$/

/**
 * Key of a transcript name in a feature-label table: the ENST number without its
 * prefix, leading zeros, version or CAT copy suffix. `ENST00000327669.1_14` → `327669`.
 * Undefined for anything that is not an Ensembl transcript ID.
 */
export function enstKey(name: string): string | undefined {
    const match = ENST_PATTERN.exec(name)
    return match ? match[1] : undefined
}

/** Named feature-label tables. A track opts in with `"featureLabels": "<table name>"`. */
const TABLE_URLS: Record<string, string> = {
    'gencode-v48': '/feature-labels/gencode-v48-enst-symbol.tsv.gz',
}

/** ENST key → gene symbol. */
type FeatureLabelTable = Map<string, string>

/**
 * Loaded lazily, once per table, for the session. A failed load resolves to undefined
 * and is dropped from the cache, so a later track tries again.
 */
const tables = new Map<string, Promise<FeatureLabelTable | undefined>>()

/**
 * The table's text, whether or not the server already decoded it: servers that send
 * `.gz` files with `Content-Encoding: gzip` (Vite's dev server does) hand fetch the
 * plain TSV, others hand it the gzip bytes. Go by the gzip magic number.
 */
async function tableText(response: Response): Promise<string> {
    const bytes = new Uint8Array(await response.arrayBuffer())
    const isGzip = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b
    if (!isGzip) {
        return new TextDecoder().decode(bytes)
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new Response(stream).text()
}

async function fetchTable(url: string): Promise<FeatureLabelTable> {
    const response = await fetch(url)
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
    }
    const text = await tableText(response)
    const table: FeatureLabelTable = new Map()
    for (const line of text.split('\n')) {
        const tab = line.indexOf('\t')
        if (tab > 0) {
            table.set(line.slice(0, tab), line.slice(tab + 1))
        }
    }
    return table
}

function loadTable(tableName: string): Promise<FeatureLabelTable | undefined> {
    let table = tables.get(tableName)
    if (!table) {
        const url = TABLE_URLS[tableName]
        table = fetchTable(url).catch(error => {
            console.warn(`featureLabels: could not load table "${tableName}" from ${url}; showing transcript IDs.`, error)
            tables.delete(tableName)
            return undefined
        })
        tables.set(tableName, table)
    }
    return table
}

/** A feature as the annotation track draws it: `name` is the feature label. */
export interface LabelledFeature {
    name?: string
    transcriptId?: string
}

export interface FeatureSource<F extends LabelledFeature = LabelledFeature> {
    getFeatures(args: any): Promise<F[]>
}

/**
 * Wrap a feature source so every feature's `name` becomes its gene symbol when the
 * named table has one. The original name is kept as `transcriptId`. If the table
 * cannot be loaded, features come through exactly as the source returned them.
 * An unknown table name is rejected: the source is returned unwrapped.
 */
export function withFeatureLabels<S extends FeatureSource>(source: S, tableName: string): S {
    if (!Object.prototype.hasOwnProperty.call(TABLE_URLS, tableName)) {
        console.error(`featureLabels: unknown table "${tableName}"; known tables: ${Object.keys(TABLE_URLS).join(', ')}.`)
        return source
    }
    const wrapped: S = Object.create(source)
    wrapped.getFeatures = async (args: any) => {
        const features = await source.getFeatures(args)
        const table = await loadTable(tableName)
        if (!table) {
            return features
        }
        for (const feature of features) {
            const transcriptId = feature.transcriptId ?? feature.name
            if (transcriptId === undefined) continue
            feature.transcriptId = transcriptId
            const key = enstKey(transcriptId)
            const symbol = key === undefined ? undefined : table.get(key)
            if (symbol !== undefined) {
                feature.name = symbol
            }
        }
        return features
    }
    return wrapped
}

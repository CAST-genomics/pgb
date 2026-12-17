/**
 * Maximum query size (#205): the largest locus PGB will request from the pangenome API.
 * Applies to every locus, however it was named. Dataset URLs and files are not queries.
 */

export const MAX_QUERY_BP = 1_000_000

export interface QueryLocus {
    chr: string
    startBP: number
    endBP: number
}

export interface OversizedQueryAlert {
    headline: string
    detail: string
}

/**
 * The alert to show for a locus over the limit, or null when the locus may be queried.
 *
 * @param geneName  What the user typed, when the locus came from a gene lookup.
 */
export function oversizedQueryAlert({ chr, startBP, endBP }: QueryLocus, geneName?: string): OversizedQueryAlert | null {
    const extent = endBP - startBP
    if (extent <= MAX_QUERY_BP) return null

    const fmt = (bp: number) => bp.toLocaleString('en-US')
    const locus = `${chr}:${fmt(startBP)}-${fmt(endBP)}`
    const subject = geneName ? `${geneName} (${locus})` : locus
    const advice = geneName ? ' Try entering part of it as a locus.' : ''

    return {
        headline: 'This region is too large to load.',
        detail: `${subject} spans ${fmt(extent)} bp. The maximum is ${fmt(MAX_QUERY_BP)} bp.${advice}`
    }
}

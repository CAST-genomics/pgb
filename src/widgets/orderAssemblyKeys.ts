/**
 * The display order of an assembly list: the keys of each pinned assembly first, in
 * the pinned order, then every other key in the order it arrived.
 *
 * A key is `ASM#HAP#SEQ` or `ASM#HAP`; a pin names the bare assembly, `GRCh38`, and
 * matches the key's first segment exactly — `GRCh38p14` is a different assembly to a
 * person writing a config, whatever the tube map makes of it. A pinned assembly with
 * several keys (haplotypes, contigs) moves up whole, its keys in their arrival order.
 * A pin the dataset lacks is skipped. An empty pin list is the identity.
 *
 * Presentation only: this orders one list on screen and never the shared assembly set.
 */
export function orderAssemblyKeys(keys: Iterable<string>, pinned: readonly string[]): string[] {
    const all = Array.from(keys)
    if (0 === pinned.length) return all

    const rank = new Map(pinned.map((name, i) => [name, i]))
    const buckets: string[][] = pinned.map(() => [])
    const rest: string[] = []

    for (const key of all) {
        const i = rank.get(key.split('#')[0])
        if (undefined === i) {
            rest.push(key)
        } else {
            buckets[i].push(key)
        }
    }

    return [...buckets.flat(), ...rest]
}

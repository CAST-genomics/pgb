const appConfig = {
    // customAssemblyRegistryURL: '/custom-assemblies/custom-assemblies-12-s3-cors-enabled-bigGenePred-s3.json',
    customAssemblyRegistryURL: '/custom-assemblies/custom-assemblies-460-ucsc-fasta-ucsd-bigbed.json',

    preload: {
        enabled: true,
        locus: 'chr1:25240000-25460000'
    },

    // Assemblies listed first in the Assembly widget, in this order, matched
    // by exact assembly name. Names absent from a dataset are skipped; an
    // empty list keeps the dataset's own order.
    pinnedAssemblies: ['GRCh38', 'CHM13'],

    diagnostic: {
        // Paint each node's bp extent on the annotation track with a
        // deterministic color. Used to visually verify that node↔track
        // registration and intra-node arc-length mapping are correct.
        bpBandOverlay: false
    }
}

export default appConfig

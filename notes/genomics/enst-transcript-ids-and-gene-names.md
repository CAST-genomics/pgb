# ENST Transcript IDs and Gene Names

**Status:** Done. Requested in [issue #177](https://github.com/CAST-genomics/pgb/issues/177) (part of [#171](https://github.com/CAST-genomics/pgb/issues/171)) and shipped in [#198](https://github.com/CAST-genomics/pgb/issues/198). The HPRC assembly annotation tracks now label features with **gene symbols** looked up in a static GENCODE v48 table. The terms *gene symbol* and *feature label* are defined in `CONTEXT.md`.

A plain-language explainer for issue #177, written for a developer who isn't a biologist.

## What the issue asked for

The gene annotation track for HPRC **assemblies** labelled each feature with an ENST transcript ID, such as `ENST00000380152`. The **hg38** track shows gene symbols, such as *BRCA2*. Issue #177 asked for the assembly track to show gene symbols too, so it reads like the hg38 track.

In the collaborator's words (#171): *"The assembly gene annotation currently only has the ENST codes. Ideally we'd like to translate them into gene names to make them easier to interpret."*

## Gene vs. transcript

- **A gene** is a stretch of DNA that holds instructions for making something, usually a protein. Genes have short names biologists know: *BRCA2*, *TP53*, *HLA-A*. Think of a gene as a recipe in a cookbook.
- **A transcript** is one particular reading of that recipe. Cells can include or skip different sections (exons) of the same gene, so one gene can produce several versions, the way one recipe can have a "with nuts" and a "without nuts" version. Each version is a transcript.
- **An ENST ID** is the catalog number the Ensembl database gives a transcript. It's precise and machine-friendly, but you can't tell which gene it belongs to just by reading it. It's like a book's ISBN versus its title.

The relationship is one-to-many: one gene symbol can have many ENST IDs. Ensembl also numbers genes, with IDs that start `ENSG`. The usual chain is **ENST (transcript) → ENSG (gene) → gene symbol**.

For background on the annotation databases behind these IDs (Ensembl/GENCODE vs. RefSeq), see [refseq-and-gencode.md](./refseq-and-gencode.md).

## What was built

- **Source.** GENCODE release 48's HGNC metadata file, [`gencode.v48.metadata.HGNC.gz`](https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_48/gencode.v48.metadata.HGNC.gz). It pairs each Ensembl transcript ID with its gene's HGNC-approved symbol.
- **Why v48.** The assembly tracks come from CAT v1.1 annotations, which projected GENCODE v48 onto each HPRC assembly. The transcript IDs on the tracks are v48 IDs, so one v48 table covers all 460 assemblies and no BigBed had to be rebuilt.
- **The table.** `public/feature-labels/gencode-v48-enst-symbol.tsv.gz` holds 289,534 transcripts mapped to 41,075 gene symbols. `scripts/build-feature-label-table.sh` builds it, and its header documents the file format. Rebuilding the same release produces an identical file.
- **Use at runtime.** Each assembly track in the assembly registry opts in with `"featureLabels": "gencode-v48"`. The browser loads the table once per session and relabels features as they load. See `src/featureLabels.ts`.

## How the acceptance criteria were met

1. **Features show a gene symbol, and the ENST ID is still reachable.** The original ID is kept on each feature as `transcriptId`.
2. **The translation source is documented.** It's GENCODE release 48, from the HGNC metadata file above. The table's filename carries the release number.

## Open questions resolved along the way

- **The GFF3 files don't carry usable symbols.** The CAT GFF3 has no `Name` attribute, and its `gene_name` holds an `ENSG…` ID whenever a gene has no symbol. That ruled out simply displaying a different attribute.
- **Static table, not a live API.** A table built once is easy to cite in the paper, works offline, and adds no network dependency to the track.
- **Version suffixes.** Matching ignores the version and CAT's copy suffix, so `ENST00000380152.8` and `ENST00000640911.1_14` both match.

## Known limitations

- **Some features keep their transcript ID.** Genes with no HGNC symbol (many lncRNAs and pseudogenes) aren't in the table, and neither are CAT's novel `HG…_T…` transcripts. If the table fails to load, every feature keeps its ID.
- **Repeated labels.** Overlapping transcripts of one gene now share a label: ENST00000380152 and ENST00000544455 both read *BRCA2*. This interacts with the other #171 request, drawing overlapping genes on separate rows the way IGV does.
- **The bidirectional mapping is unaffected.** Relabelling doesn't change coordinates, so the 1D track ↔ 3D graph mapping (CLAUDE.md) still holds.
- **Moving to a new GENCODE release.** If the assembly annotations move to a newer release, rebuild the table with that release number and point the registry at the new table. The build script's header gives the steps.

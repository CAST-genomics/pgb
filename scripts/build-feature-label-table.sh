#!/bin/bash
# ============================================================================
# build-feature-label-table.sh — Build the ENST → gene symbol lookup table
# ============================================================================
#
# Background (issue #177):
#   The HPRC assembly annotation tracks are bigGenePred BigBeds built from
#   CAT v1.1 GFF3 (see gff3-to-bigbed.sh). Column 4 of every record — the
#   text PGB draws as the feature label — is the GFF3 transcript_id: an
#   Ensembl transcript ID such as ENST00000327669.5, optionally with a CAT
#   copy suffix (ENST00000640911.1_14). CAT projected GENCODE v48 onto each
#   assembly, so one GENCODE-derived table serves all 460 assemblies without
#   rebuilding any BigBed.
#
#   This script turns GENCODE's ENST → HGNC symbol metadata into the table
#   PGB loads at runtime to show gene symbols (FAM110C) in place of ENST IDs.
#   The metadata lists only transcripts whose gene has an HGNC symbol, so
#   unnamed genes (ENSG-only lncRNAs, pseudogenes) and CAT's novel HG…_T…
#   transcripts are absent by construction and keep their transcript ID.
#
# Output format:
#   public/feature-labels/gencode-v<release>-enst-symbol.tsv.gz
#   gzipped TSV, one row per transcript, no header:
#       <ENST number, no prefix, no leading zeros, no version> \t <gene symbol>
#   e.g. ENST00000327669.5 → "327669<TAB>FAM110C". Rows sorted numerically,
#   gzip -n, so rebuilding the same release yields byte-identical output.
#
# Usage:
#   ./scripts/build-feature-label-table.sh [release]     # default release: 48
#
# Moving to a new GENCODE release: run with the new release number, then add
# the matching key to the feature-label table registry in src/ and point the
# assembly registry entries at it. Keep the old table until no entry uses it.
# ============================================================================

set -euo pipefail

RELEASE="${1:-48}"
if ! [[ "$RELEASE" =~ ^[0-9]+$ ]]; then
    echo "Error: release must be a GENCODE release number, e.g. 48" >&2
    exit 1
fi

URL="https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_${RELEASE}/gencode.v${RELEASE}.metadata.HGNC.gz"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_ROOT="$(dirname "$SCRIPT_DIR")"
OUT_DIR="$APP_ROOT/public/feature-labels"
OUT_FILE="$OUT_DIR/gencode-v${RELEASE}-enst-symbol.tsv.gz"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "Downloading GENCODE v${RELEASE} HGNC metadata ..."
echo "  $URL"
# -f: fail on HTTP errors rather than writing an error page to disk.
# --retry-all-errors: EBI's FTP host intermittently refuses connections.
curl -fsSL --retry 5 --retry-all-errors -o "$TMP_DIR/metadata.gz" "$URL"

echo "Building table ..."
# Input rows: ENST00000327669.5 <TAB> FAM110C <TAB> HGNC:33340
# Fail loudly on anything unexpected instead of shipping a silently bad table.
gunzip -c "$TMP_DIR/metadata.gz" | awk -F'\t' '
    $1 !~ /^ENST[0-9]+\.[0-9]+$/ { printf "Error: line %d: unexpected transcript ID \"%s\"\n", NR, $1 > "/dev/stderr"; bad = 1; exit 1 }
    $2 == "" || $2 ~ /^ENSG/     { printf "Error: line %d: \"%s\" is not a gene symbol\n", NR, $2 > "/dev/stderr"; bad = 1; exit 1 }
    {
        key = $1
        sub(/^ENST0*/, "", key)
        sub(/\..*$/, "", key)
        if (key in seen && seen[key] != $2) {
            printf "Error: ENST%s maps to both %s and %s\n", key, seen[key], $2 > "/dev/stderr"; bad = 1; exit 1
        }
        if (!(key in seen)) { seen[key] = $2; print key "\t" $2 }
    }
    END { if (bad) exit 1 }
' | sort -n > "$TMP_DIR/table.tsv"

ROWS=$(wc -l < "$TMP_DIR/table.tsv" | tr -d ' ')
if [ "$ROWS" -lt 100000 ]; then
    echo "Error: only $ROWS rows — expected ~290k. Refusing to write $OUT_FILE" >&2
    exit 1
fi
SYMBOLS=$(cut -f2 "$TMP_DIR/table.tsv" | sort -u | wc -l | tr -d ' ')

mkdir -p "$OUT_DIR"
gzip -n -9 -c "$TMP_DIR/table.tsv" > "$OUT_FILE"

echo ""
echo "Done."
echo "  Rows:     $ROWS transcripts → $SYMBOLS gene symbols"
echo "  Output:   $OUT_FILE ($(ls -lh "$OUT_FILE" | awk '{print $5}'))"
echo "  Spot check: ENST00000327669 → $(awk -F'\t' '$1 == 327669 { print $2 }' "$TMP_DIR/table.tsv")"

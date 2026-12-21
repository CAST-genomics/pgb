# PGB — Context

The vocabulary of this project. When naming a concept in an issue title, a
commit message, a refactor proposal, a hypothesis, or a test name, use the
term as defined here rather than a synonym. Where a term has a deliberate
alias, both are recorded.

Three parts. **Domain vocabulary** is genomics — written for someone fluent
in software but new to the biology, and for me on a future conversation
when I have forgotten. **System vocabulary** is PGB's own architecture: the
words that only mean something inside this codebase. **PCLAI vocabulary** is
everything — biology and machinery alike — that PGB uses only for PCLAI,
kept apart so it never reads as general.

Rules and conventions live in [`CLAUDE.md`](CLAUDE.md); decisions live in
`docs/adr/`. This file defines terms only — it does not tell you what to do.

---

## Domain vocabulary

Terms appearing across the [Assembly](notes/data-format/stories/assembly.md)
and [Population](notes/data-format/stories/population.md) stories, and
underneath everything else. Ancestry terms that PGB uses only for PCLAI
live in **PCLAI vocabulary** below.

### allele

A specific variant at a given location in the genome. In the pangenome
graph, alternative alleles are represented as alternative paths between
the same two anchor nodes.

### assembly

A consensus DNA sequence reconstructed for one individual's genome (or
one of their haplotypes). In PGB datasets, each assembly is identified by
its sample id (e.g. `HG00408`).

### assembly-haplotype

An assembly paired with one of its two haplotypes — for diploid humans,
each individual contributes two. Written as `ASM#HAP`, e.g.
`HG00408#1`. The [Assembly widget](notes/data-format/stories/assembly.md)
lists assembly-haplotypes as its rows.

### contig

A contiguous run of assembled sequence within an assembly. Identified in
PGB datasets by `sequence_id` (e.g. `CM085957.1`).

### core graph

The set of pangenome-graph nodes shared by essentially all assemblies —
the boring, invariant backbone. The opposite of a **rare allele**. In
the [Population widget](notes/data-format/stories/population.md) heatmap, core-graph nodes paint
uniformly bright under every selection.

### edge

A directed link between two nodes in the pangenome graph, representing
"this segment can immediately follow that segment in some assembly."
Stored flat in `dataset.edge[]`.

### gene symbol

The short, human-readable name a gene is approved under by HGNC — `FAM110C`,
`TP53`. Never an Ensembl ID. Not every gene has one: many lncRNAs and
pseudogenes are known only by their Ensembl gene ID (`ENSG…`), and novel
genes predicted on an assembly have neither. All the transcripts of a gene
share its gene symbol.

*Avoid "gene name"* — in HPRC annotations the `gene_name` attribute holds an
`ENSG…` ID whenever there is no symbol. *Avoid "Name"* — that is a GFF3
attribute, absent from the annotations PGB displays.

### GRCh38

The current standard linear human reference genome (Genome Reference
Consortium Human Build 38). PGB datasets often anchor genomic positions
to GRCh38: a node's position on the reference is a **genomic interval** on it.

### CHM13

The T2T-CHM13 human reference: the first complete, telomere-to-telomere
assembly, from the essentially haploid CHM13 cell line. In PGB datasets it
appears alongside **GRCh38** as a single-haplotype assembly (`CHM13#0`).
Unlike GRCh38, it carries PCLAI data in the datasets seen so far.

### genomic interval

A contiguous span of one linear sequence — a GRCh38 chromosome or an
assembly **contig** — given as sequence name, start and end in base pairs,
e.g. `chr1:25240000-25460000`. The term for any purely genomic extent: a
**locus**, a node's span on the reference, an annotation feature. Bare
*interval* is fine where nothing else is in play; say *genomic interval*
wherever PCLAI vocabulary is nearby. A single base-pair location is a
**genomic position**.

Never *coordinate* unqualified: in PGB that word also means a **PCLAI
coordinate**, a point in ancestry space with no genomic meaning at all.

### haplotype

The DNA inherited from one parent. Diploid humans have two haplotypes
per chromosome. PGB datasets carry per-haplotype data because that's the
unit at which ancestry varies — your two copies of a chromosome may have
very different histories.

### locus

A specific region of the genome. Each PGB dataset is one locus,
identified by a `queried_locus` (what was asked for) and an
`actual_locus` (what the graph spans — usually wider, extending to
clean boundary nodes). Each of those is a **genomic interval**.

### node

A vertex in the pangenome graph — one haplotypic segment of DNA. Stored
as a map keyed by oriented node id (e.g. `"141452+"`, where `+`/`−` is
the strand orientation). Each node has a length, a sequence, a list of
assemblies that walk through it.

Also called a **minigraph node** — the deliberate alias, used where the
**sequence tube map** is involved and the word has to be told apart from a
**segment**, the vertices *inside* one node, which that map's SVG calls
"node" too. A node is the container; segments are its contents.

Two ids name it, and they are not interchangeable: PGB keys nodes by the
**oriented** id (`"5519+"`, orientation included), while the tube map
API's `minigraphnode` parameter takes the **bare** id (`5519`). The seam
is where orientation is stripped between the two.

### pangenome graph

A graph data structure representing the genetic variation of many
individuals in one region of the genome. Shared sequence appears as
shared nodes; variation appears as alternative paths. Replaces the
single-reference paradigm (e.g. "the human genome") with a many-genome
paradigm.

### population

A relatively fine-grained ancestry category (e.g. `ACB`, `CHS`,
`YRI`) — typically a single sampled cohort. HPRC datasets carry 28
populations. Rolls up into a **superpopulation**.

### rare allele

A pangenome-graph node walked by only a handful of assemblies — the
opposite of the **core graph**. Visible as a uniformly dark node under
every selection in the [Population widget](notes/data-format/stories/population.md).

### recombination

The biological process by which a child's chromosome is constructed by
splicing together segments from each parent's two homologous
chromosomes. Recombination is the
reason ancestry varies along a single chromosome.

### spine

The single canonical walk of one assembly through the pangenome graph —
the actual sequence of nodes that assembly traverses end-to-end. A
subset of the assembly's full **subgraph**. In Walk mode the
[Assembly widget](notes/data-format/stories/assembly.md) emphasizes the spine and greys out the
rest of the subgraph.

### subgraph (per-assembly)

The set of all graph nodes one assembly touches *anywhere* — broader
than its spine, since an assembly can visit a node without that node
being on its main walk. Default emphasis target for the
[Assembly widget](notes/data-format/stories/assembly.md).

### superpopulation

A coarse-grained ancestry category (e.g. `AFR`, `AMR`, `EAS`, `EUR`,
`SAS`) — typically continental-scale. HPRC datasets carry 6
superpopulations, each containing several **populations**.

### walk

The path one assembly takes through the pangenome graph — an ordered
sequence of nodes. See **spine**.

---

## System vocabulary

Terms that mean something specific inside PGB. Architecture rationale lives
in [`notes/architecture/`](notes/architecture/); the binding rules are in
[`CLAUDE.md`](CLAUDE.md).

### Look

The complete visual appearance of the graph in one scene — materials, color
schemes, emphasis states, tooltips, and per-frame animation. The central
abstraction of the app, modeled on RenderMan-era shade trees: a Look is a
"shader" in the conceptual sense, allowed to grow rich so the rest of the
pipeline stays simple. Base class in `src/looks/look.ts`.

### NodeEmphasisLook / HeatmapLook

The two concrete Looks. `NodeEmphasisLook` owns the emphasized /
de-emphasized partitioning driven by the Assembly and PCLAI widgets,
and the PCLAI view's third state, **absent**. `HeatmapLook` owns **frequency tier** coloring for the
Population widget.

### one Look per Scene

The design rule that each Three.js `Scene` is paired with exactly one Look.
Switching visualization mode means switching the active scene, which
activates the paired Look and deactivates every other. Meshes are
pre-created for all scenes at data-load time, so the swap is instant.

### LookManager / SceneManager

`LookManager` is the registry mapping scene names to Look instances; it
hands the scene in via `Look.activate(scene)`. `SceneManager` owns scene
lifecycle and delegates to it.

### scene swap

The heavyweight operation — changing the *kind of question* being asked
(assembly emphasis vs. population heatmap). Distinct from **state changes
within a Look**, the lightweight operation that alters individual node
appearance while the question stays the same.

### emphasized / de-emphasized

The two visual states a node occupies under a selection. *Emphasized*
matches the selection (saturated, figure against ground). *De-emphasized*
lives in the same data space but doesn't match (muted, same chromatic
family — it could match under a different selection). Both are
interaction-time states. The PCLAI view adds a third, **absent**, defined
in **PCLAI vocabulary**.

### widget

An event producer. Widgets translate user interaction into events that
drive a Look; they own no visual semantics of their own. Widgets are free
to invent their own events and payload shapes, and Look reuse across
widgets is opportunistic rather than symmetric. The three are Assembly,
Population, and PCLAI.

### population breakdown

One **node**'s count and frequency in every **population**, opened by
clicking the node while the Population widget is up. It stands on its own
above the graph and stays until closed, naming the node it describes, which
stays marked in the graph while it is open; one is open at a time, and
clicking another node changes which node it describes. The selected
population's row stands out. Hovering a node never shows it.
_Avoid_: population tooltip, population table

### frequency tier

One of the fixed frequency ranges the Population widget heatmap paints in a
single shade, such as "present in everyone" (100%) or "absent" (0%). The
tiers are ordered, and neighbouring tiers get neighbouring shades of one
ramp. A shade says which tier a node is in, not its exact frequency.
_Avoid_: band (a tube-map term), bin, bucket, chunk, interval

### frequency-tier key

The key to the **frequency tier** shades: one swatch per tier, lowest
first, each labeled with its tier's range ("30 – 100%"). It is built from
the same tier table that paints the nodes. It sits in the Population
panel's footer, titled "Key", and shows whenever that panel is open,
selection or not.
_Avoid_: legend, color bar, scale

### Walk mode / Subgraph mode

The Assembly widget's two emphasis targets. *Subgraph* (the default)
emphasizes every node the assembly touches anywhere; *Walk* emphasizes only
its **spine** and greys out the remainder of the subgraph.

### RibbonNode

The mesh type used to draw nodes — a `THREE.Mesh` subclass carrying a
custom triangle-strip geometry and GLSL shaders, which replaced the
Three.js `Line2` / `LineMaterial` pipeline. Owns its own geometry build,
coarse-to-fine spline-proximity raycast, and per-frame `halfWidth` uniform
service. Single source of truth for `NODE_Z_OFFSET`. In `src/ribbonNode.ts`.

In the ribbon shaders, **u** runs along the node's arc length (the long
axis) and **v** runs across the ribbon's width (the short axis).

### annotation track

The 2D canvas strip below the 3D graph, showing gene annotations for the
selected assembly — or node-boundary tick marks when no annotations are
available. Split into a pure coordinate kernel
(`AnnotationCoordinateIndex`), a view (`AnnotationCanvas`), and event
wiring (`AnnotationTrackController`) behind the `mountAnnotationTrack`
facade.

The track has a fixed height. Content taller than the track scrolls
vertically inside it; the track never grows, and the user cannot resize it.

### feature row

One horizontal row of the **annotation track** in which gene features
are laid out. Features that overlap in genomic coordinates go on separate
feature rows; features that don't overlap share one. Distinct from the
haplotype rows of the widgets and band labels.

### feature label

The text drawn beside a gene feature on the **annotation track**: the
feature's **gene symbol** when it has one, otherwise the feature's own
transcript ID. Sibling transcripts of one gene therefore share a feature
label.

### display mode

How the **annotation track** arranges **feature rows**, inherited from
IGV.js:

- **Collapsed** — every feature drawn on a single row, overlaps and all.
- **Expanded** — one feature row per lane of non-overlapping features, with
  gene labels.
- **Squished** — the same feature rows as Expanded, drawn shorter and
  without labels, so more of them fit in view.

Expanded and Squished scroll when their feature rows exceed the track
height. Display mode applies only to gene annotations, not to the
node-boundary tick marks drawn when no annotation is available.

### bidirectional mapping

The 1:1 correspondence between a position on the **annotation track** (1D
genomic space) and a node in the 3D graph — hovering either one produces
feedback in the other. A design constraint rather than a feature; see
[`CLAUDE.md`](CLAUDE.md).

### dataset

One JSON file describing the pangenome graph for a single **locus**: the
alternative paths through a stretch of genome, which assemblies take which
path, and where each piece sits in 3D layout space. Population counts,
PCLAI coordinates, and sequence hang off that backbone. Illustrated in
[`notes/data-format/dataset-anatomy.md`](notes/data-format/dataset-anatomy.md).

### PangenomeAPI

The server every **dataset** comes from: `pangenome-api.ucsd.edu:8000`,
built by the Melissa Gymrek Lab (source repo `CAST-genomics/PangenomeAPI`).
Not a store of finished datasets. For each request, `/bandage` cuts the
**locus** out of a whole-genome HPRC graph file, annotates each **node** from
lookup files the lab built, lays the result out in 2D, and returns it as
JSON. What follows for PGB:

- **GRCh38 only.** The server takes a chromosome, start and end on GRCh38.
  Gene names and other assemblies are resolved in the browser first.
- **The server owns layout; Looks own appearance.** Where a node sits is
  computed server-side. Moving nodes around is a change to the API, not a Look.
- **Population and PCLAI data come from the lab's lookup files**, not from the
  HPRC graph. Suspect data is checked there.
- **Two endpoints, two graphs.** `/bandage` reads the minigraph graph;
  `/seqtubemap`, behind the **tube map panel**, reads the minigraph-cactus graph.

Long form, with a diagram:
[`notes/pangenome/where-the-data-comes-from.html`](notes/pangenome/where-the-data-comes-from.html).

### event bus

The typed pub/sub in `src/utils/eventBus.ts` connecting widgets to Looks.
A Look's subscribed events are its parameter-binding interface — the
analogue of the uniforms a shader declares.

### band

The atomic drawable of a **sequence tube map**: one **strand** crossing one
x-interval — a single `<path>` or `<rect>` in the server's `g.track`. A strand
is made of many bands, so a band count is a count of shapes, not of haplotypes.
*Avoid "ribbon" for a band* — a ribbon reads as the whole strand.

### band direction

Which way a **band** runs along the **sequence tube map**'s x-axis: *rightward* or
*leftward*. It is read per band and is document-relative — a fact about the picture,
carrying no biological claim, and defined whether or not the document contains a
reference. Band geometry is stored normalized (always a positive width), so direction
travels beside the geometry rather than as the sign of a coordinate.

A band drawn **flat** — a `<rect>`, one **strand**'s passage through a **segment** —
runs rightward by construction and therefore *observes* no direction. Aggregating a
strand's or a **route**'s direction reads flat bands as the absence of an observation,
never as a rightward one: an **inverted** haplotype's flat bands are rightward and its
connectors are leftward, so counting the flat ones would make every inverted haplotype
look **mixed**.

*Avoid "orientation"* — that is the **node**'s `+`/`-` in an oriented id like `5519+`.
*Avoid "strand"* for this sense — that is the ± DNA strand, and it already means a
haplotype's ribbon here.

### band payload

What `/seqtubemap?format=bands` returns: the same picture as the SVG document, said as
the numbers themselves — a JSON header carrying the frame, the **strand** table and the
**segment** boxes, then a columnar body of six `Float32`s, a `Uint16` and a `Uint8` per
**band**. Specified in the API repo's `docs/band-format.md`; read by
`parseBandPayload.ts` into the same `ParsedMap` the document parser produces, so nothing
downstream learns which arrived. Chosen by an explicit flag — `TUBE_MAP_ENCODING`,
which the host reads once to spell the request *and* to read the response — never by a
probe or a fallback (ADR `0005`). The flag has read `'bands'` since 2026-09-02, when the
format reached the server this viewer talks to; `parseBands.ts` stays, for the older
documents committed as fixtures and for a deployment that has not taken the format.

Roughly 8× smaller than the document at every size that matters, because the per-strand
values are said once rather than once per band, and because the body needs no parse: the
geometry column is a `Float32Array` view over the bytes that arrived, which is the
instance buffer.

*Avoid "the binary format"* — that names how it is spelled rather than what it carries,
and the header is JSON. *Avoid calling the document "the SVG version" of it*: the payload
is canonical and the document is a rendering of it.

### reversal

The shape a **strand** doubling back on itself draws: a pair of **corners** — quarter
turns built from quadratics — and a **vertical connector**, a rectangle as tall as the
reversal is deep rather than **thickness** tall. Outside the six-value **band** grammar,
so neither reader can draw one, and a **band payload** carrying any is refused whole.
No production response has contained one.

**Not an inverted haplotype.** *Reversal* is a fact about the drawing — a shape, with
parts; **inverted** is a fact about a **route**, read from its **band direction** against
the **reference direction**. An inverted haplotype in every document in this corpus is
drawn entirely out of ordinary bands and no reversals at all. Two words a letter apart
for different things, and both are live here.

### segment

A stretch of genomic sequence *inside* a **sequence tube map** — one vertex of the
minigraph-cactus subgraph the **node** collapses, carrying an id, a length and that
sequence. Typically tiny: median 1 bp, most being single-base variants.

**Every strand passing through a segment carries that sequence.** That is what passing
through *means*, and it is the whole content of the term: a segment is an assertion about
DNA — these haplotypes have these bases here — and a **route**, being a set of
segments, is therefore an assertion about a haplotype's sequence across the window, not
about how the picture happened to be drawn. Two strands through the same segment agree
over its extent; two strands through sibling segments at the same locus carry different
**alleles**.

The tube map draws a segment as a vertical box, and the parser reads it back out of that
box (`parseSegmentBoxes.ts`), but the box is the depiction. Anything true of a segment is
true of the sequence, not of the rectangle: *avoid defining it as a box*, which names the
rendering and leaves the genomics unsaid.

Called *node* by the SVG and by upstream sequence-tube-map. The alias is renamed on our
side to keep the two scales distinct: **node** is the graph vertex PGB draws in 3D,
**segment** is what is found inside one.

### sequence tube map

A base-level picture of what is *inside* one **node** — the minigraph-cactus
subgraph it collapses: **segments** of sequence, with every haplotype's
**strand** threaded through them. Where the 3D graph draws a node as
one collapsed summary, this is the magnifying glass on it, and the SNVs, indels,
duplications and inversions are what it shows. Laid out server-side by the UCSD
API, which returns an SVG whose drawing primitives PGB parses and rasterizes
itself.

The x-axis is a **layout order**, not a genomic coordinate: it is the server's
arrangement of the subgraph and need not agree with any reference. A strand may
run either way along it (see **band direction**), and in a document containing an
inversion GRCh38 itself may be the one running right-to-left.

### strand

One haplotype's path through a **sequence tube map**, drawn as a coloured ribbon,
and coloured by the same shipped PCLAI RGB the 3D graph and the PCLAI chart use.
Which way the ribbon runs is its **band direction**.

A strand's **name** is `#`-separated and starts `sample#haplotype`, but the
number of components is **not fixed** and the name is parsed as an opaque
string. `stm-chr1-25331046-25331646.svg` spells all 369 of its names with three
(`NA21309#2#CM092097.1`); `stm-chr8-78771162-78771252.svg` spells 463 of its 464
with four (`NA21309#2#CM092102.1#0`) and one with three. Anything wanting to
address a strand from PGB's side — which speaks
**assembly-haplotype** — has to bridge that, and the bridge is harder than
[ADR 0001](docs/adr/0001-sequence-tube-map-panel.md) records; see
[ADR 0003](docs/adr/0003-passive-pclai-inset.md) §4.

The deliberate alias, recorded because the collision is the reason for the
rename: upstream sequence-tube-map and the SVG itself call this a *track*
(`g.track`, `trackID`, `class="track<N>"`), which is unrelated to PGB's
**annotation track**. *Strand* is the term to use; *track* survives only in code
quoting the server's document.

**In the interface, say *haplotype*.** `strand` is the word for code and for these
docs, where the drawn ribbon has to stay distinct from the thing it draws. The
interface needs no such distinction — on screen one ribbon *is* one haplotype — and it
has the opposite problem: *strand* already means the ± DNA strand to a reader of this
app, including inside PGB itself (`nodeStrand` in `annotationCoordinateIndex.ts`,
`feature.strand` in the annotation renderer, and the **node** entry's own strand
orientation). A label reading *464 strands* asks a researcher to suppress that reading,
against a picture where nothing is oriented. So: identifiers, types and prose here say
`strand`; anything a researcher reads says *haplotype*. Where a count of them appears
beside **routes**, prefer the route entry's allele vocabulary — *464 haplotypes, 112
routes, the commonest carrying 44* — because population genetics spends *haplotype* on
the type, and the route column is what disambiguates it back to the token.

### route

The **segments** one **strand** passes through in a **sequence tube map**, taken
as a *set* together with the **band direction** they were walked in, and with the
identity of the haplotype walking it stripped off. Two strands with the same route
crossed the same segments the same way round, so over that window there is nothing
to tell them apart and no picture could.

The set is deliberate: a route is *not* an ordered traversal, because the layout
reorders position at every branch and an order-sensitive identity would make every
reshuffle a new route. Direction is the one ordering fact that survives, and it is
part of the identity because an inversion is an allele — a route and its **inverted**
twin cross the same segments and are not the same assertion.

Routes are therefore the distinct assertions a document makes, and there
are far fewer of them than there are strands: `5520+` draws 464 strands over 274
segments and holds 112 routes, three of which carry 238 of the strands and
seventy of which carry one each.

How many routes a locus has is itself a finding, not a constant — six loci
surveyed run from 6 routes over 466 strands to 198. A locus where grouping buys
nothing is a hypervariable one, and that is worth handing to the researcher
rather than making them squint at a wall of ribbons.

The word is PGB's, kept because genomics has no unambiguous one. The
translations, for reading the literature or talking to a collaborator:

- Population genetics says **haplotype**, in the *type* rather than the token
  sense — "12 haplotypes among 466 chromosomes" counts routes, not strands. PGB
  spends **haplotype** on the token (see the domain entry), so it cannot also
  carry the type.
- Graph genomics says **snarl traversal**; `vg deconstruct` turns the distinct
  traversals of a snarl into the ALT column of a VCF.
- Biologically a route is an **allele** of the whole window — the joint choice
  of allele at every variable site in it, rather than at one. PGB's domain
  **allele** entry is the single-site sense, which is why *route* is not spelled
  *allele* here.

A route's strand count is its **allele count**, its share its **allele
frequency**, and a one-strand route a **singleton** — a term that carries a
reading with it, since a singleton is a recent mutation or an assembly error.

Where an interface says *allele frequency* it means this window-scale sense — the
frequency of a whole route — and never the single-site sense of the domain **allele**
entry. The two scales sit two entries apart and the label has to say which one it is.

Long form: [`notes/sequence-tube-map/routes-not-ribbons.html`](notes/sequence-tube-map/routes-not-ribbons.html)
(the six-locus survey) and
[`notes/sequence-tube-map/route-layers.html`](notes/sequence-tube-map/route-layers.html)
(one document taken apart along route boundaries).

### reference direction

The **band direction** GRCh38 takes in a given **sequence tube map**. Derived per
document rather than stored, and a document with no GRCh38 strand has none — which
costs only the ability to say which side is **inverted**.

### inverted

A **route** whose **band direction** opposes the **reference direction** — the
haplotypes carrying it traverse the window the other way round from GRCh38. This is
the biological reading, and the only one of these terms a researcher is shown. An
inverted route and its non-inverted twin cross the same **segments** and are two
distinct routes, so the count of haplotypes on one is an **allele count** like any
other.

**In the interface, say *inverted haplotype***, following the **strand** entry's rule
that `strand` is a word for code. The document-level statement is a count out of the
total — *166 of 463 haplotypes inverted* — read against GRCh38's own direction and not
against the x-axis, which in that document would say 297 and mean nothing biological.
A document with no **reference direction** says nothing about inversion at all.

Beside a *single* haplotype's name the word is *inverted*, and **there is no word for the
other case**: the tag marks the exceptions and its absence is the ordinary reading. Every
surface that names a haplotype carries it — the feeler's label and the `?pick` readout.
Not the **segment** tooltip, which names a segment and no haplotype: the two cards stack
under one cursor, so a haplotype row there is the label's own sentence said twice. So one
silence covers three unrelated
things, all of them ordinary: the haplotype runs with the reference; the document has no
**reference direction** to read against; or every **band** it draws is flat, so the
document did not say. *Not inverted* is deliberately not spelled out — it is 297 of the
chr8 document's 463 rows and every row of the four documents with no inversion in them,
and in a details table it is two rows saying nothing happened. **mixed** is the one other
word, and it follows the caption's rule: stated wherever such a haplotype is named, with
a reference or without one.

### mixed

A **strand** whose own **bands** disagree about **band direction** — one that turns
around mid-traversal. Zero of the chr8p23.1 document's 463 do it, and it is *reported*
rather than refused for exactly that reason: a document breaking the pattern is worth
surfacing, and nothing asserts against it. Neither *inverted* nor *forward*, and never
folded into either. A mixed strand needs no **reference direction** to be read, so it is
stated even in a document that has none.

### feeler

The held-`Shift` mode over a **sequence tube map**: while the key is down, one
**strand** under the cursor is drawn in the document's own colour and at no
less than the **thickness floor**, every other strand recedes to a ghost of
itself, and a label following the cursor names the whole **pick set**. A mode
that is *held* rather than toggled, and one that does not accumulate — moving
on hands the emphasis to the next strand, and the floor goes with it. Entered
only while the pointer is over the surface, since `Shift` is a key the rest of
PGB and the OS also use. Plain hover does none of it.

**The label names the set; the emphasis and the floor stay on exactly one.**
Flooring six strands at 2 css px each is a blob that follows nothing, which is
the opposite of what the floor is for — so one strand carries them and the label
shows the others, so nothing found is hidden. Which one: see **thickness
floor**. The label marks that strand's row at full strength and recedes the
rest, matching the map, so a name at full strength always refers to the strand
currently emphasized.

### pick set

Every **strand** inside the cursor's one css pixel, in the vertical order they
appear on screen. About six at fit on `5520+`, where a **band** is 0.19 css px
tall; **exactly one** at any zoom where every band exceeds a pixel, which is
what makes reporting the set need no mode and no threshold.

The pick pass frames that same one css pixel and photographs it into a `1 × 32`
column rather than a single texel, so it answers with the set instead of with
whichever band was drawn last. The window is a css pixel at every sample count;
only the resolution inside it moves, and `uPad` is quoted against the sample
cell so that a strand outside the cursor's pixel is never reported. 32 is a
measurement, not a guess:
[`measurements/2026-08-21-how-finely-to-sample-a-pick.md`](notes/sequence-tube-map/measurements/2026-08-21-how-finely-to-sample-a-pick.md).

**All three panels report the same set**, in the idiom each of them already
has. The map lights one **strand**; the label lists the set, one name per row,
each with a filled swatch in that strand's own colour and a ring on the lit
one; the **PCLAI inset** marks every **placed** member of the set at one size
and rings the same lit one. Nowhere may two of them state different counts of
what is under the cursor — that is the whole of #120, and the reason the inset
was changed with the label rather than after it.

The cloud's third tier is **greyed as well as faded**, and this is the one
place desaturation is allowed: a dot sits on the ramp's own rendering of its
coordinate, so fading a colour over the colour it matches subtracts almost
nothing, and an unplaced haplotype is never drawn in that plot at all — so
grey collides with nothing there, where in the map it means `pclaiX="None"`.

The **label's colour is on the swatch and never on the text.** Every one of the
464 strand colours on `5520+` is a pastel: against the label's white card the
best reaches 2.74:1 and the median is 1.88:1, so none clears even the 3:1 that
large text asks for. Legibility is the hard constraint; the swatch is where the
colour goes. Both judgements, and the spread measurement that says marking the
set is worth anything at all:
[`measurements/2026-08-21-the-pick-set-in-the-cloud.md`](notes/sequence-tube-map/measurements/2026-08-21-the-pick-set-in-the-cloud.md).

### thickness floor

The minimum screen-space thickness the **feeler** draws its **strand** at — 2
css px, grown symmetrically about the band's own centreline, so the strand's
*position* stays exactly truthful while its extent does not. Carried as a
per-strand byte in the appearance table beside the emphasis byte, so a set of
strands could be floored later without another upload path.

It exists because at fit a band is 0.19 css px tall and 2.6 strands share every
device pixel row: receding the crowd does not change how much of a row the
focused band owns. **Self-annulling** — above the floor the clamp does nothing
and the map is byte-identical to what it was, and below it is exactly the
regime where the overdrawn neighbours were never resolvable anyway. Not applied
to picking, which answers off the document's own geometry.

Carried by exactly one strand at a time, out of the **pick set**: the one
holding the sample nearest the cursor's own y. Not quite *nearest centreline* —
a centreline is not something the pick pass has, and recovering one would mean
per-band geometry on the CPU, which is what the pass exists to avoid. The two
differ only inside a thirty-second of a css pixel, and both strands are named
either way.

### tube map panel

The floating, draggable, resizable card that hosts a **sequence tube map**,
opened from a node's context menu. Not a **Look**: it owns its own WebGL scene,
camera and render loop, and the surface it wraps has an input surface of one
call, `open(url, encoding)`: the host says which URL and whether to read the
response as a **band payload** or as a document, and the viewer never builds a
URL, inspects one, or probes for what the server supports.
Why the Look rule does not reach it, and what that costs — including the panel
adding a third representation of the locus with no **bidirectional mapping** to
the other two — is
[`docs/adr/0001-sequence-tube-map-panel.md`](docs/adr/0001-sequence-tube-map-panel.md).

---

## PCLAI vocabulary

These terms belong to PCLAI functionality and stop there. The rule is
one-way: a PCLAI entry may cite any general term, but no Domain or System
entry is defined in PCLAI terms. Where a general entry names a PCLAI one —
the **sequence tube map** shares its screen with the **PCLAI inset** — it is a
cross-reference, not a dependency. A word used only for PCLAI is defined
here, so it cannot be mistaken for a property of every dataset.

**The biology.** Ancestry concepts PGB meets only through PCLAI.

### PCLAI (Point Cloud Local Ancestry Inference)

A continuous, coordinate-based approach to local ancestry inference.
Each haplotype is represented as a **point cloud** of per-window
**PCLAI coordinates** in a genetic embedding space (PCA by default; UMAP also
supported). **Ancestry breakpoints** emerge as discrete junctions
where the PCLAI coordinate changes abruptly. See [`pclai.md`](notes/data-format/stories/pclai.md) for
how PGB visualizes this.

> Geleta, Bu, Turner, et al. *Point cloud local ancestry inference
> (PCLAI): continuous coordinate-based ancestry along the genome.*
> Nature Genetics, 2026.

### local ancestry inference (LAI)

The task of labeling each genomic window of a haplotype with the
ancestry it traces back to. Classical LAI produces discrete labels (a
finite set like AFR/EUR/EAS); PCLAI replaces these with **continuous
coordinates** in a learned embedding space.

### PCLAI coordinate

A point in PCLAI's embedding space — `(x, y)` in the PCA space by default.
It locates *ancestry*, not sequence: it has no genomic meaning, and two
PCLAI coordinates near each other say two segments share ancestry, not
that they sit near each other on any genome. Contrast **genomic
position** and **genomic interval**.

### point cloud

A set of points in some coordinate space. In PCLAI, an individual
haplotype's point cloud is its set of per-window PCLAI coordinates — one
point per genomic window. The *shape* of this cloud is the admixture
signal: tight cluster = single ancestry; spread / multi-modal = admixed.

### admixture

The mixture of ancestries within a single individual's genome, produced by
matings between members of historically separate populations. An admixed
genome is a mosaic of segments that trace back to different ancestral
sources. PCLAI quantifies admixture as the spread of a haplotype's
**point cloud** in PCA space.

### ancestry breakpoint

A point along a haplotype where two adjacent segments trace to different
ancestries — the trace a **recombination** event leaves in that
haplotype's history. In PGB, the boundaries between graph nodes are the
candidate ancestry breakpoints PCLAI's continuous model regresses between.

Always qualified: a bare *breakpoint*, in pangenome and structural-variant
work, means a genomic event, which this is not.

### lobe

One of the five clusters the PCLAI coordinates fall into. k-means finds
k=5 in all six surveyed datasets at silhouette 0.89–0.93, and **99.5–99.8%**
of the PCLAI coordinate's variance lies *between* lobes against 0.2–0.5% within
them. So the lobe is the thing a PCLAI coordinate individuates: it answers
*which ancestry group*, and cannot answer *which haplotype* — the
information is not in the PCLAI coordinate. See
[ADR 0003](docs/adr/0003-passive-pclai-inset.md).

### F₂

A statistic from population genetics measuring accumulated genetic drift
(or branch length) between two populations. Equal to the expected squared
distance between their allele-frequency vectors. PCLAI's PCA space is
constructed so that Euclidean distance approximates F₂, which is what
makes the visual proximity of two dots in the chart biologically
meaningful.

### PCA (principal component analysis)

A linear projection of high-dimensional data onto its directions of
maximum variance. Applied to genetic data, PCA's top components
typically recapitulate broad geographic ancestry structure. PCLAI's
default embedding space is the PCA space of a labeled reference panel.

### UMAP

A non-linear dimensionality reduction technique that preserves local
neighborhood structure better than PCA at the cost of distorting global
distances. PCLAI supports UMAP as an alternative embedding space; PGB
datasets currently ship PCA placements.

### reference panel

A labeled dataset of known-ancestry haplotypes used to *define* an
embedding space (for PCA fitting) and to *visually anchor* the
[PCLAI chart](notes/data-format/stories/pclai.md) (drawn as colored regions for AFR / EUR / EAS /
AMR / WAS). In PGB the reference panel comes from
`hprc-reference-pca.tsv`.

**In PGB.** How PCLAI data is named, read and drawn in the app.

### coordinate key

How PCLAI data names a haplotype: `ASM#HAP`, e.g. `HG00408#1` — the keys of
each node's `pclai_hg38` / `pclai_asm` block, and the rows of the **PCLAI
widget**. It looks like an **assembly-haplotype** but belongs to PCLAI, and
the two do not interchange: a coordinate key may name a haplotype with no
**walk** in the current locus, and the rest of the app keys assemblies by
three parts, `ASM#HAP#sequenceId`. The two cross at exactly one point,
`genomicService.resolveAssemblyKey`, which may answer nothing.

### PCLAI frame

The genome a PCLAI inference was run against: the **GRCh38 frame** or the
**assembly frame** (the haplotype's own assembly). v3 datasets carry both
per node, as `pclai_hg38` and `pclai_asm`. One frame is active at a time —
GRCh38 when the dataset has it — and there is no UI to switch yet. A
placement only means anything within its frame.

The code calls this a *coordinate system* (`PclaiCoordSystem`,
`pclai_coord_system`). Don't in prose: *coordinate* is ambiguous here, and
*PCLAI coordinate system* reads as PCA vs. **UMAP**, which is the embedding
space, not the frame.

### placement

A haplotype's **PCLAI coordinate** at one **node** — PCLAI is per
(haplotype, node). In the 3D graph it is read
from the active **PCLAI frame**; in a **sequence tube map** document it is
carried on every **band** as `pclaiX` / `pclaiY`, or is missing — spelled
`pclaiX="None"`, which the renderer already draws grey.

Not a genomic term. Where a node sits on a genome is a **genomic interval**.

How many strands are unplaced is a property of the document and never a
constant: 6 in `stm-chr1-25331046-25331646`, 12 in
`stm-chr8-78771162-78771252`, 99 in `5520+`. A strand has one placement per
document because each document covers one **node** — that is a property of
the window, not of the haplotype, since PCLAI is per (haplotype, node).

### unplaced

A haplotype is unplaced at a **node** when it passes through the node but
the dataset carries no **placement** for it there. A fact about the data,
not a way of drawing it — the visual consequence in the 3D graph is
**absent**. Observed only in PCLAI data; nothing outside PCLAI has an
equivalent.

### absent

The PCLAI view's third visual state, alongside **emphasized** and
**de-emphasized**: the node lacks the relevant data for the selection, and
must read as a difference of *kind*, not degree. A node is absent when the
selected **coordinate key** passes through it **unplaced**. Nodes the
selection does not touch are de-emphasized, never absent — absence is only
asked of nodes in the selection's subgraph.

The PCLAI widget is the only widget with an absent state. It carries the
difference by value — absent is dark, de-emphasized is light — because
PCLAI emphasis colors already span every hue, leaving no temperature free
to carry it.

### PCLAI widget

The **widget** that lists **coordinate key**s. Selecting one emphasizes the
nodes that haplotype is placed on, marks the ones it passes through
**unplaced** as **absent**, and steers the **PCLAI chart**. Story:
[`pclai.md`](notes/data-format/stories/pclai.md).

### PCLAI chart

The 2D scatter card paired with the **PCLAI widget**: hovering a **node** in
the 3D graph plots that node's **placement**s over the **reference panel**.
With a **coordinate key** selected, the chart shows that haplotype's
placements. Hovering a node where it is placed narrows the chart to that one
dot. Hovering any other node changes nothing. Not to be confused with the **PCLAI inset**.

### PCLAI inset

The passive chart over a **sequence tube map**, plotting one dot per placed
**strand** in the open document over the ancestry colour ramp. Holding the
**feeler** over a strand recedes the crowd and rings that haplotype's dot.

Distinct from the [PCLAI chart](notes/data-format/stories/pclai.md), the
**widget** card that indexes **node**s in the 3D graph: the two share an
embedding space and a ramp and nothing else. The inset takes no pointer input
at all — why, and what that costs, is
[ADR 0003](docs/adr/0003-passive-pclai-inset.md).

---

## Reading suggestions

- New to pangenomes? Start with **pangenome graph**, **node**, **edge**,
  **walk**.
- New to ancestry? Start with **haplotype**, **recombination**,
  **superpopulation** / **population**.
- New to PCLAI? Read **local ancestry inference**, **PCA**, **point cloud**,
  **ancestry breakpoint** in that order, then **placement** / **unplaced** /
  **absent**, then the [PCLAI story](notes/data-format/stories/pclai.md).
- New to the codebase? Read **Look**, **one Look per Scene**, **widget**,
  and **emphasized / de-emphasized**, then
  [`notes/architecture/look/`](notes/architecture/look/).

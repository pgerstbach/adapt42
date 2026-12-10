# adapt42

**arc42 and req42 templates for your spec-driven tooling.**

Spec-driven development tools each have their own document structures. adapt42 brings
[arc42](https://arc42.org) architecture and [req42](https://req42.de) requirements guidance into
those workflows. Depending on the tool, an adapter provides templates, adds sections to existing
templates, supplies agent guidance, or adds traceability sections to pull requests.

Each tool has its own, incompatible extension mechanism. adapt42 keeps one tool-agnostic core and
generates a native bundle per tool: an OpenSpec *schema*, a Spec Kit *preset*, and so on.

> **Status: early.** Five adapters exist; three are verified against the real tools and two are noted
> in the table. A manual test with an agent is under way for OpenSpec only, and there is no
> installer — install by copying a folder, as described below. What is still open is listed under
> [Open points](docs/roadmap.md).

## Supported tools

| Tool | Extension mechanism | Tool check | Manual test | Fine-tuning |
| --- | --- | --- | --- | --- |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec) | Schema (`openspec/schemas/<name>/`) | ✅ verified with `openspec schema validate` | 🔄 in progress — schema is picked up and `proposal` / `design` follow req42 / arc42; archive and delta specs untested | ⏳ open |
| [GitHub Spec Kit](https://github.com/github/spec-kit) | Preset (`specify preset add`) | ✅ verified with `specify preset resolve` | ⏳ not started | ⏳ open |
| [BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD) | Sparse TOML override (`_bmad/custom/<skill>.toml`) | ✅ verified with BMAD's `resolve_customization.py` | ⏳ not started | ⏳ open |
| [Kiro](https://kiro.dev) | Power + steering (`dev.kiro/steering/`) — guidance only | ⚠️ built; manifest validates against the Agent Plugins schema, not yet run inside Kiro | ⏳ not started | ⏳ open |
| [GSD](https://github.com/open-gsd/gsd-core) | `ship.pr_body_sections` in `.planning/config.json` — pull-request sections only | ⚠️ built; PR traceability, **not** document structure | ⏳ not started | ⏳ open |

**Tool check** — the tool itself loads and accepts the adapter. **Manual test** — an agent writes real
documents with it; see [Manual end-to-end tests](docs/roadmap.md#manual-end-to-end-tests). **Fine-tuning** — which
arc42 / req42 section goes where and how the guidance is worded; see [Fine-tuning](docs/roadmap.md#fine-tuning).

## Install

You need Git and an existing project with the relevant tool installed and initialized. Clone adapt42
and set the two paths below; replace `/path/to/your-project` with your project's absolute path:

```bash
git clone https://github.com/pgerstbach/adapt42.git
ADAPT42="$(cd adapt42 && pwd)"
PROJECT="/path/to/your-project"
```

Run the following commands in the same shell. Choose one adapter. Review existing files before
copying: these commands can overwrite files with the same names. The examples install the style with
guidance; see [Styles](#styles) for the alternative.

**OpenSpec**

```bash
mkdir -p "$PROJECT/openspec/schemas"
cp -r "$ADAPT42/adapters/openspec/arc42-req42" "$PROJECT/openspec/schemas/"
```

Set `schema: arc42-req42` in `$PROJECT/openspec/config.yaml`, preserving any existing settings.
Then validate from the target project:

```bash
cd "$PROJECT"
openspec schema validate
```

**Spec Kit** — run from the target project, using the absolute path to the cloned preset:

```bash
cd "$PROJECT"
specify preset add --dev "$ADAPT42/adapters/speckit/arc42-req42"
specify preset resolve spec-template
```

**BMAD**

```bash
cp -r "$ADAPT42/adapters/bmad/arc42-req42/_bmad/." "$PROJECT/_bmad/"
```

**Kiro** — steering guidance only:

```bash
mkdir -p "$PROJECT/.kiro/steering"
cp "$ADAPT42"/adapters/kiro/arc42-req42/dev.kiro/steering/*.md "$PROJECT/.kiro/steering/"
```

If you use OpenSpec inside Kiro, prefer the OpenSpec adapter: its schema supplies templates.

**GSD** — pull-request sections only; planning documents keep their own structure:

```bash
cd "$PROJECT"
gsd-tools query config-set ship.pr_body_sections \
  "$(cat "$ADAPT42/adapters/gsd/arc42-req42/pr-body-sections.json")"
```

The adapters contain material derived from arc42 and req42, licensed under CC BY-SA 4.0. When
copying files or sections into a project, keep the corresponding adapter README's attribution and
change notice with them, together with a link to the [licence text](https://creativecommons.org/licenses/by-sa/4.0/).
For example, copy the relevant adapter README into your project as `adapt42-attribution.md` and
retain it when redistributing the adapted material. See [Licence and attribution](#licence-and-attribution).
Each adapter README also has tool-specific installation and verification details.

## Styles

The four structural adapters are built in two styles, mirroring arc42's own `plain` / `with-help`
distinction:

| Style | Carries | Use when |
| --- | --- | --- |
| `arc42-req42` | arc42 and req42's own guidance for every section | the team is new to arc42 |
| `arc42-req42-plain` | structure only | the team knows arc42, or the context window is tight — for example with a local model |

Both produce the same document structure; only one explains it. For OpenSpec the plain style cuts
`schema.yaml` from 21.8 kB to 2.6 kB, which matters because the guidance is injected into the prompt
on every artifact run.

The GSD adapter has no styles. Everywhere else the guidance is read by an agent; there it lands in a
pull request that people read, so it stays terse in either case.

## How it works

```
vendor/          upstream arc42 + req42 AsciiDoc, pinned to a commit, never edited
   ↓  npm run build:core
core/            one normalised JSON model per template family
   ↓  npm run build:adapters
adapters/        native bundles, committed so they can be copied without a build
```

The parser reads upstream's AsciiDoc golden master and keeps two things apart that every target tool
wants separately: the **heading skeleton** and the **guidance** that upstream writes inside
`ifdef::arc42help[]` blocks. Guidance keeps its upstream labels (`Contents`, `Form`, `Motivation`, …)
so each adapter can use only the parts that help an agent — `Motivation` explains to a human why a
section exists, and `Further Information` is only links back to the docs site, so both are dropped.

Why not use upstream's pre-generated Markdown? Because it is not dependable: arc42's multi-page
Markdown split loses the help text (whole sections come out as 27-byte stubs), and req42's generated
Markdown bundle contains no Markdown at all. The AsciiDoc golden master is the reliable source.

## Configuration

The methodology decisions live in `mappings/`, not in code:

```yaml
# mappings/openspec.yaml
artifacts:
  - id: design
    instruction: openspec/instructions/design.md
    structure: [arc42:3, arc42:4, arc42:5, arc42:6, arc42:7, arc42:8, arc42:9]
    guidanceOnly: [arc42:2, arc42:11]
```

`arc42:5` means arc42 section 5, in upstream numbering. `structure` becomes headings; `guidanceOnly`
reaches the agent as background without adding headings. Editing these files needs no TypeScript.

What the agent is told lives next to the mapping, as Markdown. For OpenSpec, each artifact's
`instruction` is a file such as `mappings/openspec/instructions/design.md`, and `{{structure}}` and
`{{guidanceOnly}}` mark where upstream's guidance is inserted. When there is nothing to insert — always
in the `plain` style — the paragraph holding the placeholder is dropped along with its lead-in. The
build fails if an artifact lists sections whose placeholder is missing, so guidance cannot be lost
silently.

**One constraint shapes every adapter:** a tool that *parses* an artifact dictates its shape. What
each tool reads mechanically is what the adapter has to leave alone — and every tool draws that line
somewhere else:

- **OpenSpec** parses the artifact *body*. Delta specs drive archiving and spec sync, task checkboxes
  drive apply progress, so those two keep OpenSpec's own format and receive arc42/req42 as guidance
  only. `proposal` and `design` are free, and are restructured fully.
- **Spec Kit** parses nothing — its scripts only check that files exist. Structure is carried by the
  `speckit.*` command prompts instead, so the preset `append`s everywhere and overrides no command.
  That keeps the core templates coherent with the commands that drive them.
- **BMAD** binds through YAML frontmatter rather than through the body: skills link documents by
  `type`, `binds` and `companions`. The adapter keeps that frontmatter and restructures what sits
  below it. `bmad-spec` is left alone entirely, because its five-field kernel is what other skills
  read through `companions`.
- **Kiro** fixes the structure inside the product, and its documentation is explicit that steering
  informs the agent without templating the artifacts. That adapter ships guidance instead of
  templates, scoped with `inclusion: fileMatch` so each file reaches the agent only while the
  matching artifact is being written.
- **GSD** goes furthest: its templates sit in the runtime's global install directory —
  `~/.claude/gsd-core/templates/` for Claude Code, rewritten per runtime by GSD's installer — and are
  referenced literally by its workflows, with no resolution stack or config key reaching them. Its documents cannot be restructured at all. What it does offer is
  `ship.pr_body_sections`, so that adapter buys traceability instead — the pull request records which
  parts of arc42 and req42 a change touched.

## Open points

The adapters are experimental. End-to-end tests, fine-tuning, an installer and audience guides are
still open; the OpenSpec manual test is only partially complete. See the [roadmap](docs/roadmap.md)
for the current checks and limitations.

## Development

```bash
npm install
npm run sync            # pinned arc42 / req42 sources → .upstream/ → vendor/
npm run build:core      # vendor/ → core/
npm run build:adapters  # core/ + mappings/ → adapters/
npm test
npm run typecheck
npm run sync:refs       # optional: pinned target-tool sources → .upstream/, for analysis and verification
```

Upstream commits are pinned in two places: `upstream.json` for the template sources, which the build
reads, and `references.json` for the target tools, which the build never reads — they are there to
study each tool's extension mechanism and to verify adapters against. Both land in `.upstream/`, which
is gitignored.

Every checkout is shallow, blobless and sparse: git fetches one commit, and only the paths listed under
`sparse`. That matters more than it sounds — arc42-template is 162 MB in full, almost all of it
pre-built ZIPs and PDF fonts, while its sources are 0.4 MB. `sync` verifies the SHA after fetching, and
`build:core` fails loudly if a template family stops parsing into 12 sections with guidance — so an
upstream change surfaces as a build error rather than as silently empty templates.

## Contributing

Issues and pull requests are welcome, especially reports from trying an adapter on a real project.
`core/` and `adapters/` are generated, so change `src/` or `mappings/` instead, rebuild as described
under [Development](#development), and include the regenerated files in the same pull request.

## Licence and attribution

adapt42 is dual-licensed, because the two halves of this repository have different origins:

| Part | Licence | Why |
| --- | --- | --- |
| `src/`, `tools/`, `test/`, `mappings/` | MIT | our own work |
| `vendor/`, `core/`, `adapters/` | CC BY-SA 4.0 | upstream arc42 / req42 content and everything derived from it |

The template licence is an obligation rather than a choice: arc42 and req42 are CC BY-SA 4.0, and
ShareAlike carries over to derivatives. The code licence *is* a choice — Creative Commons advises
against applying CC licences to software, and CC BY-SA is not OSI-approved, which would make the
generator and the future CLI awkward for anyone to depend on. MIT also matches how arc42 licenses its
own tooling: [arc42-generator](https://github.com/arc42/arc42-generator) is MIT.

The split is machine-readable rather than only described here. `LICENSE` in the root carries the code
licence, which is what GitHub displays; `REUSE.toml` maps every path to its licence and copyright
holder, with the full texts in `LICENSES/`. It follows the [REUSE](https://reuse.software)
specification, so it can be checked:

```bash
uvx --from "reuse[charset-normalizer]" reuse lint
```

arc42 is the work of Gernot Starke and Peter Hruschka. req42 is the work of Peter Hruschka and
Markus Meuten. Changes were made: the AsciiDoc sources were converted to Markdown and regrouped into
each tool's artifacts.

adapt42 is an independent project. It is not affiliated with or endorsed by the authors of arc42 or
req42.

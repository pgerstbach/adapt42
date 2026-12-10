# adapt42

**arc42 and req42 templates for your spec-driven tooling.**

Spec-driven development tools — OpenSpec, GitHub Spec Kit, BMAD, Kiro — each ship their own document
structure. adapt42 replaces that structure with [arc42](https://arc42.org) for architecture and
[req42](https://req42.de) for requirements, so the artifacts your AI agent produces follow templates
your organisation already knows.

Each tool has its own, incompatible extension mechanism. adapt42 keeps one tool-agnostic core and
generates a native bundle per tool: an OpenSpec *schema*, a Spec Kit *preset*, and so on.

> **Status: early.** Five adapters exist; three are verified against the real tools and two are noted
> in the table. A manual test with an agent is under way for OpenSpec only, and there is no
> installer — install by copying a folder, as described below. What is still open is listed under
> [Open points](#open-points).

## Supported tools

| Tool | Extension mechanism | Tool check | Manual test | Fine-tuning |
| --- | --- | --- | --- | --- |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec) | Schema (`openspec/schemas/<name>/`) | ✅ verified with `openspec schema validate` | 🔄 in progress — schema is picked up and `proposal` / `design` follow req42 / arc42; archive and delta specs untested | ⏳ open |
| [GitHub Spec Kit](https://github.com/github/spec-kit) | Preset (`specify preset add`) | ✅ verified with `specify preset resolve` | ⏳ not started | ⏳ open |
| [BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD) | Sparse TOML override (`_bmad/custom/<skill>.toml`) | ✅ verified with BMAD's `resolve_customization.py` | ⏳ not started | ⏳ open |
| [Kiro](https://kiro.dev) | Power + steering (`dev.kiro/steering/`) — guidance only | ⚠️ built; manifest validates against the Agent Plugins schema, not yet run inside Kiro | ⏳ not started | ⏳ open |
| [GSD](https://github.com/open-gsd/gsd-core) | `ship.pr_body_sections` in `.planning/config.json` — pull-request sections only | ⚠️ built; PR traceability, **not** document structure | ⏳ not started | ⏳ open |

**Tool check** — the tool itself loads and accepts the adapter. **Manual test** — an agent writes real
documents with it; see [Manual end-to-end tests](#manual-end-to-end-tests). **Fine-tuning** — which
arc42 / req42 section goes where and how the guidance is worded; see [Fine-tuning](#fine-tuning).

## Install

Copy the adapter folder for your tool into your project.

**OpenSpec**

```bash
mkdir -p <your-project>/openspec/schemas
cp -r adapters/openspec/arc42-req42 <your-project>/openspec/schemas/
```

```yaml
# openspec/config.yaml
schema: arc42-req42
```

```bash
openspec schema validate
```

**Spec Kit**

```bash
specify preset add --dev adapters/speckit/arc42-req42
```

**BMAD**

```bash
cp -r adapters/bmad/arc42-req42/_bmad/. <your-project>/_bmad/
```

**Kiro**

```bash
mkdir -p <your-project>/.kiro/steering
cp adapters/kiro/arc42-req42/dev.kiro/steering/*.md <your-project>/.kiro/steering/
```

If you use OpenSpec inside Kiro, prefer the OpenSpec adapter: Kiro is one of the harnesses OpenSpec
supports, and there the schema supplies real templates rather than guidance.

**GSD** — pull-request sections only; GSD's planning documents keep their own structure.

```bash
gsd-tools query config-set ship.pr_body_sections \
  "$(cat adapters/gsd/arc42-req42/pr-body-sections.json)"
```

Each adapter folder has its own README with the exact steps and a verification command.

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

### Manual end-to-end tests

The tool check in the table above shows that a tool accepts an adapter, as far as such a check
exists. Whether the documents an agent writes actually follow arc42 and req42 is only being
observed for OpenSpec so far. These tests answer that.

- [ ] **OpenSpec** *(in progress)* — install the schema, create a change and let the agent write
  `proposal` and `design`. Check they follow req42 and arc42 *(confirmed)*, and that
  `openspec validate` and `openspec archive` still work, since delta specs and tasks keep OpenSpec's
  own format *(not yet checked)*. Test through the *propose* or
  *continue* workflow, not *onboard*: the onboarding tutorial drafts its proposal from built-in text
  and shows OpenSpec's default sections whatever the schema says. `openspec instructions proposal
  --change <name> --json` shows exactly what reaches the agent, whichever AI tool runs it.
- [ ] **Spec Kit** — `specify preset add`, then `/speckit.specify` and `/speckit.plan`. Check the
  req42 and arc42 blocks are appended and filled in, and that `/speckit.tasks` is unaffected.
- [ ] **BMAD** — copy the overrides and run `bmad-architecture` and `bmad-prd`. Check the spine follows
  arc42 while keeping its frontmatter and `AD` blocks, and that later skills still find the documents
  through `companions`.
- [ ] **Kiro** — the one adapter not yet run inside its tool. Install it as a Power *and* by copying
  the steering files. Check each file loads only while its artifact is being written, and that
  acceptance criteria stay in EARS.
- [ ] **GSD** — `config-set` the sections and run `/gsd-ship`. Check enabled sections appear, disabled
  ones do not, and `source` carries real content over when the heading exists.
- [ ] **Styles** — compare `plain` with `with-help` on the same change, including with a local model on
  a small context window, which is the case `plain` exists for.

### Fine-tuning

The manual tests show whether an adapter works; they do not yet show whether the result is good.
That is a methodology question, and most of it lives in `mappings/` rather than in code:

- **What goes where** — which arc42 / req42 sections become headings in which artifact, and which
  only reach the agent as guidance.
- **Guidance wording** — which upstream labels reach the agent, and what adapt42 adds around them,
  such as asking the user for stakeholders or metrics instead of inventing them.
- **Depth per artifact** — how much of a section a single change should fill, rather than a full
  arc42 or req42 document every time.

Not started for any adapter. OpenSpec comes first, because its manual test is furthest along.

### Installer

Deliberately not built yet. Every target tool already needs a terminal to install, so an installer
would not lower the barrier for anyone able to use the tool at all. And the adapters are committed
project files: installed once per project, usually by a developer, after which the whole team —
analysts included — works with them without installing anything.

What copying cannot do is edit files, and that is where an installer would earn its place:

- detect which supported tools a project uses
- merge into existing configuration safely — `schema:` into OpenSpec's `config.yaml`,
  `ship.pr_body_sections` into GSD's `.planning/config.json` — instead of asking people to hand-edit it
- update an installed adapter when upstream arc42 / req42 or a mapping changes
- pick a style without knowing which folder it lives in

If it is built, it should run as `npx adapt42` rather than a global install, keep the committed
folders as the fallback, and follow the manual tests — so that it automates a flow people have
actually walked rather than one we imagine.

### Guides for the target audiences

The adapter READMEs cover installation, which is a developer's one-off task. Nothing covers the work
that follows yet, and that is where most of the intended audience sits.

- **Business analysts and requirements engineers** — how to write a req42 goal, stakeholder list or
  quality requirement inside each tool so the agent picks it up. This is where arc42 and req42
  knowledge meets the tool, and it matters more than any installer.
- **Architects** — how to keep arc42 decisions, building blocks and risks current through a
  spec-driven workflow, including what the GSD pull-request sections ask for.
- **Developers setting it up** — one page comparing the tools and what each adapter can and cannot
  change, so a team picks the right one before installing anything.

### German

Both upstreams maintain German, and the parser already copes with it: the help attributes
(`arc42help`, `req42help`) are the same in both languages. Adding DE starts with one entry in
`upstream.json`, but it does not end there, because upstream translates its guidance labels. Each
mapping's `instructionLabels` has to learn the German ones — otherwise the German guidance is dropped
without an error, and `build:core` does not notice, since it only checks that guidance exists:

| English | German | Reaches the agent |
| --- | --- | --- |
| `Contents`, `Content` | `Inhalt` | yes |
| `Form` | `Form` | yes |
| `Structure` | `Struktur` | yes |
| `Examples` | `Beispiele` | yes |
| `Notations/Tools` (req42) | `Notationen/Tools` | yes |
| `Motivation` | `Motivation` | no |
| `Further Information` | `Weiterführende Informationen`, once `Weitere Informationen` | no |

arc42's German sources use the same filenames as the English ones; req42's are named in German
(`01_Visionen-Ziele.adoc`). That changes the section ids derived from filenames, but not the
mappings, which refer to sections by number.

### Further

- **GSD upstream** — propose a template resolution stack to gsd-core, citing OpenSpec's and Spec
  Kit's, with GSD's own `ship.pr_body_sections` as evidence that project-level templating fits its
  design.
- **Upstream licence detection** — `arc42-template` and `req42-framework` state their licence in their
  own words, so GitHub shows `NOASSERTION`. Adding the verbatim CC BY-SA 4.0 text would fix that.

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

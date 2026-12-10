# Open points

### Manual end-to-end tests

The tool check in the [supported tools table](../README.md#supported-tools) shows that a tool accepts an adapter, as far as such a check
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


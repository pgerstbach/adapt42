# adapt42

arc42 and req42 templates for spec-driven development tools. A tool-agnostic core is generated from
upstream's AsciiDoc and rendered into one native adapter per tool: OpenSpec, Spec Kit, BMAD, Kiro and
GSD. `README.md` explains the design and why each adapter looks the way it does — read the relevant
part before changing an adapter.

## Commands

```bash
npm run sync            # arc42 / req42 at the commits pinned in upstream.json → .upstream/ → vendor/
npm run sync:refs       # target tools pinned in references.json → .upstream/ (analysis, verification)
npm run build:core      # vendor/ → core/*.json
npm run build:adapters  # core/ + mappings/ → adapters/
npm test
npm run typecheck
uvx --from "reuse[charset-normalizer]" reuse lint
```

After changing `src/`, `mappings/` or a pin, rebuild, and keep the regenerated `core/` and `adapters/`
together with the change.

## Where things live

- `vendor/` — upstream sources, copied by `npm run sync`. Never edit by hand.
- `core/`, `adapters/` — generated. Change `src/` or `mappings/` instead, then rebuild.
- `mappings/*.yaml` — the methodology decisions: which arc42 / req42 section goes where, referenced as
  `arc42:5`. Quote any value containing ` #`: YAML reads the rest as a comment and truncates the value
  silently.
- `mappings/<tool>/` — the text an adapter adds around upstream's guidance: instructions, fixed
  templates, preambles. Prompt wording belongs here, not in string literals in `src/`.
- `.upstream/` — gitignored sparse checkouts, one per entry in `upstream.json` and `references.json`.

## Reading upstream code

Look in `.upstream/<name>` first; if it is missing, run `npm run sync` or `npm run sync:refs <name>`.
If you need a path the checkout leaves out, add it to that entry's `sparse` list and re-sync instead
of cloning ad hoc.

**Never clone `arc42-template` in full.** It is 162 MB: 106 MB of pre-built ZIPs in `dist/`, 40 MB of
Chinese PDF fonts and 9 MB of Enterprise Architect files, against 0.4 MB of sources. For a one-off
lookup, use the GitHub trees API, or pipe `raw.githubusercontent.com` into `grep` rather than writing
files.

Kiro is closed source; its documentation lives at kiro.dev. `.upstream/agent-plugins` holds the Agent
Plugins specification that the Kiro adapter's `plugin.json` has to satisfy.

## Verifying adapters

Unit tests cover what adapt42 generates. An adapter counts as verified only when the tool itself
accepts it:

- **OpenSpec** — in a scratch project, `npx @fission-ai/openspec@latest schema validate arc42-req42`
- **Spec Kit** — in a scratch directory, run each step through `uvx --from <repo>/.upstream/speckit specify`:
  `init --here --force --non-interactive --ignore-agent-tools --script sh --integration claude`, then
  `preset add --dev <repo>/adapters/speckit/arc42-req42`, then `preset resolve <template>`.
  `.specify/scripts/bash/resolve-template.sh <template>` prints the composed result. The build
  force-includes paths from `pyproject.toml` such as `workflows/speckit` and `bundles/`; if it reports
  "Forced include not found", add that path to the `speckit` entry's `sparse` list and re-sync.
- **BMAD** — `.upstream/bmad/skills/bmad/scripts/resolve_customization.py`. The `--skill` folder must be
  named after the skill, because the resolver derives the skill name from it.
- **Kiro** — validate `plugin.json` against `.upstream/agent-plugins/schemas/1.0.0/plugin.schema.json`
- **GSD** — no CLI check exists; `/gsd-ship` is the real test

Do scratch work outside the repository, and remove it afterwards.

## Conventions

- Code, README and generated files are in English, with British spelling in prose ("licence").
- Licensing is split and machine-readable: MIT for code, CC BY-SA 4.0 for `vendor/`, `core/` and
  `adapters/`. Every new file must be covered by `REUSE.toml`, or `reuse lint` fails.
- Section titles and numbers reach users through `core/`, so they stay correct if upstream changes.
  Do not hard-code them in renderers.

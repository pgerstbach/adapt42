import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { TemplateDoc, TemplateNode, TemplateSection } from '../src/core/model.js';
import type { Style } from '../src/mapping/shared.js';
import { loadBmadMapping, TEMPLATE_FIELDS, type BmadTarget } from '../src/mapping/bmad.js';
import { renderTemplate, renderToml, templatePathFor, tomlPathFor } from '../src/adapters/bmad/render.js';
import { validateTargets } from '../src/adapters/bmad/validate.js';
import type { Docs } from '../src/render/sections.js';

const mapping = loadBmadMapping(join(import.meta.dirname, '..', 'mappings', 'bmad.yaml'));
const LABELS = mapping.instructionLabels;

const WITH_HELP: Style = { name: 'with-help', id: 'demo', description: 'd', features: ['help'] };
const PLAIN: Style = { name: 'plain', id: 'demo-plain', description: 'd', features: [] };

const work = mkdtempSync(join(tmpdir(), 'adapt42-bmad-'));
afterAll(() => rmSync(work, { recursive: true, force: true }));

mkdirSync(join(work, 'bmad'), { recursive: true });
writeFileSync(join(work, 'bmad', 'preamble.md'), '---\ntype: architecture-spine\n---\n\n# Spine\n');

let counter = 0;
const write = (yaml: string): string => {
  const file = join(work, `bmad-${counter++}.yaml`);
  writeFileSync(file, yaml);
  return file;
};

const VALID = `
styles:
  - name: with-help
    folder: demo
    description: d
    features: [help]
instructionLabels: [Contents]
targets:
  - skill: bmad-architecture
    file: spine-template.md
    preamble: bmad/preamble.md
    structure: [arc42:5]
`;

const node = (level: number, title: string, extra: Partial<TemplateNode> = {}): TemplateNode => ({
  level,
  id: title.toLowerCase().replace(/\s+/g, '-'),
  title,
  anchor: null,
  guidance: [],
  body: [],
  children: [],
  ...extra,
});

const section = (number: number, title: string, extra: Partial<TemplateSection> = {}): TemplateSection => ({
  ...node(2, title),
  number,
  sourceFile: `0${number}_x.adoc`,
  ...extra,
});

const docs = (sections: TemplateSection[]): Docs => {
  const doc: TemplateDoc = {
    family: 'arc42',
    language: 'EN',
    upstream: { repo: 'r', ref: 'abcdef1234', refDate: '2026-01-01' },
    license: 'CC-BY-SA-4.0',
    attribution: 'arc42',
    sections,
  };
  return { arc42: doc, req42: { ...doc, family: 'req42' } };
};

const target = (overrides: Partial<BmadTarget> = {}): BmadTarget => ({
  skill: 'bmad-architecture',
  field: 'spine_template',
  file: 'spine-template.md',
  preamble: '---\ntype: architecture-spine\n---\n\n# Spine\n',
  structure: [{ family: 'arc42', number: 5 }],
  guidanceOnly: [],
  facts: [],
  ...overrides,
});

describe('loadBmadMapping', () => {
  it('reads the shipped BMAD mapping', () => {
    expect(mapping.styles.map((style) => style.id)).toEqual(['arc42-req42', 'arc42-req42-plain']);
    expect(mapping.targets.map((item) => item.skill)).toEqual(['bmad-architecture', 'bmad-prd']);
  });

  it('derives the template field from the skill rather than trusting the file', () => {
    expect(mapping.targets.map((item) => item.field)).toEqual(['spine_template', 'prd_template']);
  });

  it('leaves bmad-spec alone, whose kernel other skills consume', () => {
    expect(mapping.targets.map((item) => item.skill)).not.toContain('bmad-spec');
  });

  it('rejects a skill with no template field', () => {
    expect(() => loadBmadMapping(write(VALID.replace('bmad-architecture', 'bmad-code-review')))).toThrow(
      /has no template field/,
    );
  });

  it('rejects overriding the same skill twice, since one TOML holds one skill', () => {
    expect(() =>
      loadBmadMapping(
        write(`${VALID}
  - skill: bmad-architecture
    file: other.md
    preamble: bmad/preamble.md
    structure: [arc42:6]
`),
      ),
    ).toThrow(/only be overridden once/);
  });

  it('requires a preamble, which carries the frontmatter contract', () => {
    expect(() => loadBmadMapping(write(VALID.replace('    preamble: bmad/preamble.md\n', '')))).toThrow(
      /preamble: required/,
    );
  });
});

describe('renderToml', () => {
  it('writes a sparse override with only the template field', () => {
    const toml = renderToml(target(), WITH_HELP);

    expect(toml).toContain('[workflow]');
    expect(toml).toContain('spine_template = "{project-root}/_bmad/custom/demo/spine-template.md"');
    expect(toml).not.toContain('spine_output_path');
    expect(toml).not.toContain('run_folder_pattern');
  });

  it('appends persistent_facts when the mapping supplies them', () => {
    const toml = renderToml(target({ facts: ['Follow arc42.'] }), WITH_HELP);

    expect(toml).toContain('persistent_facts = [');
    expect(toml).toContain('"Follow arc42.",');
  });

  it('omits persistent_facts entirely when there are none', () => {
    expect(renderToml(target(), WITH_HELP)).not.toContain('persistent_facts');
  });

  it('places files where BMAD expects them', () => {
    expect(tomlPathFor(target())).toBe('_bmad/custom/bmad-architecture.toml');
    expect(templatePathFor(target(), WITH_HELP)).toBe('_bmad/custom/demo/spine-template.md');
  });
});

describe('renderTemplate', () => {
  const model = docs([
    section(5, 'Building Block View', {
      body: ['| Name | Responsibility |'],
      guidance: [
        { label: 'Contents', markdown: ['What belongs here.'], images: [] },
        { label: 'Motivation', markdown: ['Why a human should care.'], images: [] },
      ],
    }),
  ]);

  it('keeps the frontmatter contract at the top', () => {
    const rendered = renderTemplate(target(), model, WITH_HELP, LABELS);
    expect(rendered.startsWith('---\ntype: architecture-spine\n---')).toBe(true);
  });

  it('writes the guidance inline, which BMAD tells the agent to act on and strip', () => {
    const rendered = renderTemplate(target(), model, WITH_HELP, LABELS);

    expect(rendered).toContain('## 5. Building Block View');
    expect(rendered).toContain('Contents: What belongs here.');
    expect(rendered).not.toContain('Why a human should care.');
  });

  it('keeps a postamble and strips its comments in the plain style', () => {
    const postamble = '<!-- guidance -->\n\n### AD-1 — {decision}\n';

    expect(renderTemplate(target({ postamble }), model, WITH_HELP, LABELS)).toContain('<!-- guidance -->');
    const plain = renderTemplate(target({ postamble }), model, PLAIN, LABELS);
    expect(plain).toContain('### AD-1 — {decision}');
    expect(plain).not.toContain('<!-- guidance -->');
  });

  it('drops guidance but keeps structure and body in the plain style', () => {
    const rendered = renderTemplate(target(), model, PLAIN, LABELS);

    expect(rendered).toContain('## 5. Building Block View');
    expect(rendered).toContain('| Name | Responsibility |');
    expect(rendered).not.toContain('What belongs here.');
  });
});

describe('validateTargets', () => {
  const exists = () => true;

  it('accepts the shipped targets', () => {
    for (const style of mapping.styles) {
      expect(validateTargets(mapping.targets, style, exists)).toEqual([]);
    }
  });

  it('rejects a field that is not the skill\'s template field', () => {
    const problems = validateTargets([target({ field: 'prd_template' })], WITH_HELP, exists);
    expect(problems[0]).toContain('is not the template field');
  });

  it('rejects a preamble without frontmatter', () => {
    const problems = validateTargets([target({ preamble: '# Spine\n' })], WITH_HELP, exists);
    expect(problems.some((problem) => problem.includes('frontmatter'))).toBe(true);
  });

  it('reports missing output files', () => {
    expect(validateTargets([target()], WITH_HELP, () => false)).toHaveLength(2);
  });
});

describe('generated adapters', () => {
  const dirFor = (id: string) => join(import.meta.dirname, '..', 'adapters', 'bmad', id);

  it.each(mapping.styles.map((style) => style.id))('%s lands in the layout BMAD expects', (id) => {
    for (const item of mapping.targets) {
      expect(existsSync(join(dirFor(id), tomlPathFor(item))), tomlPathFor(item)).toBe(true);
      const style = mapping.styles.find((candidate) => candidate.id === id)!;
      expect(existsSync(join(dirFor(id), templatePathFor(item, style))), item.file).toBe(true);
    }
  });

  it.each(mapping.styles.map((style) => style.id))('%s points each TOML at its own template', (id) => {
    const style = mapping.styles.find((candidate) => candidate.id === id)!;
    for (const item of mapping.targets) {
      const toml = readFileSync(join(dirFor(id), tomlPathFor(item)), 'utf8');
      expect(toml).toContain(`${item.field} = "{project-root}/${templatePathFor(item, style)}"`);
    }
  });

  it('nests the AD blocks under arc42 section 9, keeping what the skill relies on', () => {
    const spine = readFileSync(join(dirFor('arc42-req42'), '_bmad/custom/arc42-req42/spine-template.md'), 'utf8');
    const headings = spine.split('\n').filter((line) => line.startsWith('#'));

    expect(headings).toContain('## 9. Architecture Decisions');
    expect(headings.indexOf('### AD-1 — {decision}')).toBeGreaterThan(headings.indexOf('## 9. Architecture Decisions'));
    expect(headings).toContain('## Deferred');
  });

  it('knows which BMAD skills expose a template field', () => {
    expect(TEMPLATE_FIELDS['bmad-architecture']).toBe('spine_template');
    expect(TEMPLATE_FIELDS['bmad-prd']).toBe('prd_template');
    expect(TEMPLATE_FIELDS['bmad-code-review']).toBeUndefined();
  });

  it('makes the plain style markedly smaller', () => {
    const size = (id: string) => {
      const style = mapping.styles.find((candidate) => candidate.id === id)!;
      return mapping.targets.reduce(
        (sum, item) => sum + readFileSync(join(dirFor(id), templatePathFor(item, style)), 'utf8').length,
        0,
      );
    };
    expect(size('arc42-req42-plain')).toBeLessThan(size('arc42-req42') / 2);
  });
});

import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';
import { afterAll, describe, expect, it } from 'vitest';
import type { TemplateDoc, TemplateNode, TemplateSection } from '../src/core/model.js';
import { MappingError, type Style } from '../src/mapping/shared.js';
import { loadSpecKitMapping, type TargetPlan } from '../src/mapping/speckit.js';
import { renderTargetTemplate, templateFileFor } from '../src/adapters/speckit/render.js';
import { KNOWN_TEMPLATES, validateTargets } from '../src/adapters/speckit/validate.js';
import type { Docs } from '../src/render/sections.js';

const mapping = loadSpecKitMapping(join(import.meta.dirname, '..', 'mappings', 'speckit.yaml'));
const LABELS = mapping.instructionLabels;

const WITH_HELP: Style = { name: 'with-help', id: 'demo', description: 'd', features: ['help'] };
const PLAIN: Style = { name: 'plain', id: 'demo-plain', description: 'd', features: [] };

const work = mkdtempSync(join(tmpdir(), 'adapt42-speckit-'));
afterAll(() => rmSync(work, { recursive: true, force: true }));

let counter = 0;
const write = (yaml: string): string => {
  const file = join(work, `speckit-${counter++}.yaml`);
  writeFileSync(file, yaml);
  return file;
};

const VALID = `
preset:
  version: "0.1.0"
  author: adapt42
  repository: https://example.invalid/adapt42
  speckitVersion: ">=0.6.0"
styles:
  - name: with-help
    preset: demo
    description: d
    features: [help]
instructionLabels: [Contents]
targets:
  - template: plan-template
    strategy: append
    heading: arc42 Architecture
    description: d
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

const target = (overrides: Partial<TargetPlan> = {}): TargetPlan => ({
  template: 'plan-template',
  strategy: 'append',
  description: 'd',
  heading: 'arc42 Architecture',
  structure: [{ family: 'arc42', number: 5 }],
  guidanceOnly: [],
  ...overrides,
});

describe('loadSpecKitMapping', () => {
  it('reads the shipped Spec Kit mapping', () => {
    expect(mapping.styles.map((style) => style.id)).toEqual(['arc42-req42', 'arc42-req42-plain']);
    expect(mapping.targets.map((item) => item.template)).toEqual([
      'spec-template',
      'plan-template',
      'constitution-template',
    ]);
  });

  it('composes rather than replaces, so the speckit commands stay coherent', () => {
    expect(mapping.targets.every((item) => item.strategy === 'append')).toBe(true);
  });

  it('rejects the wrap strategy, which needs a placeholder adapt42 does not emit', () => {
    expect(() => loadSpecKitMapping(write(VALID.replace('strategy: append', 'strategy: wrap')))).toThrow(
      /expected one of replace, prepend, append/,
    );
  });

  it('rejects composing with the same template twice', () => {
    expect(() =>
      loadSpecKitMapping(
        write(`${VALID}
  - template: plan-template
    strategy: append
    heading: Again
    description: d
    structure: [arc42:6]
`),
      ),
    ).toThrow(/only be composed with once/);
  });

  it('requires the preset metadata Spec Kit needs', () => {
    expect(() => loadSpecKitMapping(write(VALID.replace('  author: adapt42\n', '')))).toThrow(MappingError);
  });
});

describe('validateTargets', () => {
  const exists = () => true;

  it('accepts the shipped targets', () => {
    expect(validateTargets(mapping.targets, exists)).toEqual([]);
  });

  it('rejects a template Spec Kit does not have', () => {
    const problems = validateTargets([target({ template: 'design-template' })], exists);
    expect(problems[0]).toContain('not a Spec Kit template');
  });

  it('reports a missing template file', () => {
    expect(validateTargets([target()], () => false)).toEqual(['plan-template: templates/plan-template.md missing']);
  });

  it('knows the five templates Spec Kit ships', () => {
    expect(KNOWN_TEMPLATES).toContain('spec-template');
    expect(KNOWN_TEMPLATES).toContain('constitution-template');
    expect(KNOWN_TEMPLATES).not.toContain('design-template');
  });
});

describe('renderTargetTemplate', () => {
  const model = docs([
    section(5, 'Building Block View', {
      body: ['| Name | Responsibility |'],
      guidance: [
        { label: 'Contents', markdown: ['What belongs here.'], images: [] },
        { label: 'Motivation', markdown: ['Why a human should care.'], images: [] },
      ],
      children: [node(3, 'Whitebox Overall System')],
    }),
  ]);

  it('nests the sections one level under the preset heading', () => {
    const rendered = renderTargetTemplate(target(), model, WITH_HELP, LABELS);

    expect(rendered).toContain('## arc42 Architecture');
    expect(rendered).toContain('### 5. Building Block View');
    expect(rendered).toContain('#### 5.1 Whitebox Overall System');
  });

  it('marks the block as preset-contributed', () => {
    expect(renderTargetTemplate(target(), model, WITH_HELP, LABELS)).toContain('Added by the demo preset');
  });

  it('writes the full guidance inline, since a preset has no instruction channel', () => {
    const rendered = renderTargetTemplate(target(), model, WITH_HELP, LABELS);

    expect(rendered).toContain('Contents: What belongs here.');
    expect(rendered).not.toContain('Why a human should care.');
  });

  it('drops all guidance in the plain style but keeps structure and body', () => {
    const rendered = renderTargetTemplate(target(), model, PLAIN, LABELS);

    expect(rendered).toContain('### 5. Building Block View');
    expect(rendered).toContain('| Name | Responsibility |');
    expect(rendered).not.toContain('What belongs here.');
  });

  it('groups background guidance under its section once', () => {
    const rendered = renderTargetTemplate(
      target({ guidanceOnly: [{ family: 'arc42', number: 5 }] }),
      model,
      WITH_HELP,
      LABELS,
    );

    const background = rendered.split('Also consider:')[1]!.split('-->')[0]!;
    expect(background.match(/5\. Building Block View/g)?.length).toBe(1);
    expect(background).toContain('What belongs here.');
  });
});

describe('generated presets', () => {
  const dirFor = (id: string) => join(import.meta.dirname, '..', 'adapters', 'speckit', id);

  it.each(mapping.styles.map((style) => style.id))('%s emits a preset.yml Spec Kit can read', (id) => {
    const preset = parse(readFileSync(join(dirFor(id), 'preset.yml'), 'utf8')) as {
      schema_version: string;
      preset: { id: string; license: string };
      requires: { speckit_version: string };
      provides: { templates: { type: string; name: string; file: string; strategy: string }[] };
    };

    expect(preset.schema_version).toBe('1.0');
    expect(preset.preset.id).toBe(id);
    expect(preset.preset.license).toBe('CC-BY-SA-4.0');
    expect(preset.requires.speckit_version).toBe(mapping.requiresSpeckit);

    for (const entry of preset.provides.templates) {
      expect(entry.type).toBe('template');
      expect(KNOWN_TEMPLATES).toContain(entry.name);
      expect(existsSync(join(dirFor(id), entry.file)), entry.file).toBe(true);
    }
  });

  it('leaves tasks-template alone', () => {
    expect(mapping.targets.map((item) => item.template)).not.toContain('tasks-template');
    expect(existsSync(join(dirFor('arc42-req42'), 'templates', 'tasks-template.md'))).toBe(false);
  });

  it('produces the same headings in both styles', () => {
    const headings = (id: string) =>
      readFileSync(join(dirFor(id), 'templates', 'plan-template.md'), 'utf8')
        .split('\n')
        .filter((line) => line.startsWith('#'));

    expect(headings('arc42-req42-plain')).toEqual(headings('arc42-req42'));
  });

  it('makes the plain preset markedly smaller', () => {
    const size = (id: string) =>
      mapping.targets.reduce(
        (sum, item) => sum + readFileSync(join(dirFor(id), templateFileFor(item)), 'utf8').length,
        0,
      );
    expect(size('arc42-req42-plain')).toBeLessThan(size('arc42-req42') / 2);
  });
});

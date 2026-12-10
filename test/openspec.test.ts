import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import type { TemplateDoc, TemplateNode, TemplateSection } from '../src/core/model.js';
import { type Style } from '../src/mapping/shared.js';
import { loadOpenSpecMapping, type ArtifactPlan } from '../src/mapping/openspec.js';
import { renderInstruction, renderTemplate, templateFileFor, type Docs } from '../src/adapters/openspec/render.js';
import { validateArtifacts } from '../src/adapters/openspec/validate.js';

const mapping = loadOpenSpecMapping(join(import.meta.dirname, '..', 'mappings', 'openspec.yaml'));
const LABELS = mapping.instructionLabels;

const WITH_HELP: Style = { name: 'with-help', id: 'demo', description: 'd', features: ['help'] };
const PLAIN: Style = { name: 'plain', id: 'demo-plain', description: 'd', features: [] };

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

const INSTRUCTION = [
  'Summary line.',
  'Follow the structure of the template exactly.',
  'Guidance for each heading follows.\n{{structure}}',
  'Additional input to take into account:\n{{guidanceOnly}}',
].join('\n\n');

const plan = (overrides: Partial<ArtifactPlan> = {}): ArtifactPlan => ({
  id: 'design',
  generates: 'design.md',
  description: 'd',
  requires: [],
  structure: [{ family: 'arc42', number: 5 }],
  guidanceOnly: [],
  instruction: INSTRUCTION,
  ...overrides,
});

describe('renderTemplate', () => {
  it('numbers sections arc42-style and nests subsections', () => {
    const model = docs([
      section(5, 'Building Block View', {
        children: [node(3, 'Whitebox Overall System', { children: [node(4, 'Black Box 1')] })],
      }),
    ]);

    expect(renderTemplate(plan(), model, WITH_HELP)).toBe(
      ['## 5. Building Block View', '', '### 5.1 Whitebox Overall System', '', '#### 5.1.1 Black Box 1', ''].join('\n'),
    );
  });

  it('carries the skeleton body through', () => {
    const model = docs([section(5, 'Building Block View', { body: ['| Name | Responsibility |'] })]);
    expect(renderTemplate(plan(), model, WITH_HELP)).toContain('| Name | Responsibility |');
  });

  it('adds a one-sentence hint, not the whole guidance block', () => {
    const model = docs([
      section(5, 'Building Block View', {
        guidance: [{ label: 'Contents', markdown: ['First sentence. Second sentence that is dropped.'], images: [] }],
      }),
    ]);

    const rendered = renderTemplate(plan(), model, WITH_HELP);
    expect(rendered).toContain('<!-- First sentence. -->');
    expect(rendered).not.toContain('Second sentence');
  });

  it('returns a fixed template verbatim', () => {
    const fixed = '## Purpose\n';
    expect(renderTemplate(plan({ fixedTemplate: fixed, structure: [] }), docs([]), WITH_HELP)).toBe(fixed);
  });
});

describe('plain style', () => {
  const model = docs([
    section(5, 'Building Block View', {
      body: ['| Name | Responsibility |'],
      guidance: [{ label: 'Contents', markdown: ['What belongs here.'], images: [] }],
    }),
  ]);

  it('keeps the structure but drops the template hints', () => {
    const rendered = renderTemplate(plan(), model, PLAIN);

    expect(rendered).toContain('## 5. Building Block View');
    expect(rendered).toContain('| Name | Responsibility |');
    expect(rendered).not.toContain('<!--');
  });

  it('leaves the instruction with the directive but no upstream guidance', () => {
    const instruction = renderInstruction(plan({ guidanceOnly: [{ family: 'arc42', number: 5 }] }), model, LABELS, PLAIN);

    expect(instruction).toContain('Summary line.');
    expect(instruction).toContain('Follow the structure of the template exactly');
    expect(instruction).not.toContain('What belongs here.');
    expect(instruction).not.toContain('Additional input');
  });

  it('is substantially smaller than with-help', () => {
    const withHelp = renderInstruction(plan(), model, LABELS, WITH_HELP).length;
    const plainSize = renderInstruction(plan(), model, LABELS, PLAIN).length;
    expect(plainSize).toBeLessThan(withHelp);
  });
});

describe('renderInstruction', () => {
  const model = docs([
    section(5, 'Building Block View', {
      guidance: [
        { label: 'Contents', markdown: ['What belongs here.'], images: [] },
        { label: 'Motivation', markdown: ['Why a human should care.'], images: [] },
        { label: 'Further Information', markdown: ['See [docs](https://docs.arc42.org).'], images: [] },
        { label: 'Form', markdown: ['How to write it.'], images: [] },
      ],
    }),
  ]);

  it('keeps actionable guidance and drops motivation and link sections', () => {
    const instruction = renderInstruction(plan(), model, LABELS, WITH_HELP);
    expect(instruction).toContain('What belongs here.');
    expect(instruction).toContain('How to write it.');
    expect(instruction).not.toContain('Why a human should care.');
    expect(instruction).not.toContain('docs.arc42.org');
  });

  it('inserts the guidance where the placeholder stands, after its lead-in', () => {
    const instruction = renderInstruction(plan(), model, LABELS, WITH_HELP);
    expect(instruction).toContain('Guidance for each heading follows.\n\n## 5. Building Block View\n\nWhat belongs here.');
    expect(instruction).not.toContain('{{');
  });

  it('drops a placeholder paragraph, lead-in included, when there is nothing to insert', () => {
    const instruction = renderInstruction(plan({ guidanceOnly: [] }), model, LABELS, WITH_HELP);
    expect(instruction).not.toContain('Additional input');
    expect(instruction).not.toContain('{{guidanceOnly}}');
  });

  it('keeps the instruction text around the guidance unchanged', () => {
    const instruction = renderInstruction(plan(), model, LABELS, WITH_HELP);
    expect(instruction.startsWith('Summary line.\n\nFollow the structure of the template exactly.\n\n')).toBe(true);
  });
});

describe('validateArtifacts', () => {
  const exists = () => true;

  it('accepts the shipped mapping', () => {
    expect(validateArtifacts(mapping.artifacts, exists)).toEqual([]);
  });

  it('reports a missing template', () => {
    expect(validateArtifacts([plan()], () => false)).toEqual(['design: template design.md missing']);
  });

  it('reports an unknown dependency', () => {
    expect(validateArtifacts([plan({ requires: ['ghost'] })], exists)).toEqual([
      'design: requires unknown artifact "ghost"',
    ]);
  });

  it('reports a dependency cycle', () => {
    const problems = validateArtifacts(
      [plan({ id: 'a', requires: ['b'] }), plan({ id: 'b', requires: ['a'] })],
      exists,
    );
    expect(problems.some((problem) => problem.startsWith('dependency cycle'))).toBe(true);
  });
});

describe('generated adapters', () => {
  const dirFor = (schema: string) => join(import.meta.dirname, '..', 'adapters', 'openspec', schema);

  it.each(mapping.styles.map((style) => style.id))('%s has been built', (schema) => {
    expect(existsSync(join(dirFor(schema), 'schema.yaml'))).toBe(true);
  });

  it.each(mapping.styles.map((style) => style.id))(
    '%s emits a schema OpenSpec can load, with every template present',
    (schema) => {
      const dir = dirFor(schema);
      const parsed = parse(readFileSync(join(dir, 'schema.yaml'), 'utf8')) as {
        name: string;
        artifacts: { id: string; template: string; instruction: string }[];
        apply: { requires: string[]; tracks: string };
      };

      expect(parsed.name).toBe(schema);
      expect(parsed.artifacts.map((artifact) => artifact.id)).toEqual(mapping.artifacts.map((item) => item.id));
      expect(parsed.apply.tracks).toBe('tasks.md');

      for (const artifact of parsed.artifacts) {
        expect(existsSync(join(dir, 'templates', artifact.template)), artifact.template).toBe(true);
        expect(artifact.instruction.length).toBeGreaterThan(0);
        expect(artifact.instruction, artifact.id).not.toContain('{{');
      }
    },
  );

  it.each(mapping.styles.map((style) => style.id))(
    '%s keeps the delta-spec and checkbox formats OpenSpec parses',
    (schema) => {
      const dir = dirFor(schema);
      const spec = readFileSync(join(dir, 'templates', 'spec.md'), 'utf8');
      const tasks = readFileSync(join(dir, 'templates', 'tasks.md'), 'utf8');

      expect(spec).toContain('## ADDED Requirements');
      expect(spec).toContain('### Requirement:');
      expect(spec).toContain('#### Scenario:');
      expect(tasks).toMatch(/- \[ ] 1\.1/);
    },
  );

  it.each(mapping.styles.map((style) => style.id))('%s credits both upstreams', (schema) => {
    const text = readFileSync(join(dirFor(schema), 'schema.yaml'), 'utf8');
    expect(text).toContain('arc42.org');
    expect(text).toContain('req42.de');
    expect(text).toContain('CC-BY-SA-4.0');
  });

  it('produces the same document structure in both styles', () => {
    const headings = (schema: string) =>
      readFileSync(join(dirFor(schema), 'templates', 'design.md'), 'utf8')
        .split('\n')
        .filter((line) => line.startsWith('#'));

    expect(headings('arc42-req42-plain')).toEqual(headings('arc42-req42'));
  });

  it('makes the plain schema markedly smaller', () => {
    const size = (schema: string) => readFileSync(join(dirFor(schema), 'schema.yaml'), 'utf8').length;
    expect(size('arc42-req42-plain')).toBeLessThan(size('arc42-req42') / 2);
  });

  it('names a template file per artifact without collisions', () => {
    const files = mapping.artifacts.map(templateFileFor);
    expect(new Set(files).size).toBe(files.length);
  });
});

import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { TemplateDoc, TemplateNode, TemplateSection } from '../src/core/model.js';
import type { Style } from '../src/mapping/shared.js';
import { isValidPluginName, loadKiroMapping, type SteeringPlan } from '../src/mapping/kiro.js';
import { PLUGIN_SCHEMA, renderPlugin, renderSteering, steeringPathFor } from '../src/adapters/kiro/render.js';
import { PLUGIN_FIELDS, steeringLoads, validateKiro } from '../src/adapters/kiro/validate.js';
import type { Docs } from '../src/render/sections.js';

const mapping = loadKiroMapping(join(import.meta.dirname, '..', 'mappings', 'kiro.yaml'));
const LABELS = mapping.instructionLabels;

const WITH_HELP: Style = { name: 'with-help', id: 'demo', description: 'd', features: ['help'] };
const PLAIN: Style = { name: 'plain', id: 'demo-plain', description: 'd', features: [] };

const work = mkdtempSync(join(tmpdir(), 'adapt42-kiro-'));
afterAll(() => rmSync(work, { recursive: true, force: true }));

let counter = 0;
const write = (yaml: string): string => {
  const file = join(work, `kiro-${counter++}.yaml`);
  writeFileSync(file, yaml);
  return file;
};

const VALID = `
plugin:
  version: "0.1.0"
  author: adapt42
  repository: https://example.invalid/adapt42
  license: CC-BY-SA-4.0
styles:
  - name: with-help
    plugin: demo
    description: d
    features: [help]
instructionLabels: [Contents]
steering:
  - file: arc42-design.md
    title: design.md follows arc42
    inclusion: fileMatch
    fileMatchPattern: ".kiro/specs/**/design.md"
    intro: Keep the purpose, take the structure.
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

const plan = (overrides: Partial<SteeringPlan> = {}): SteeringPlan => ({
  file: 'arc42-design.md',
  title: 'design.md follows arc42',
  inclusion: 'fileMatch',
  fileMatchPattern: '.kiro/specs/**/design.md',
  intro: 'Keep the purpose, take the structure.',
  structure: [{ family: 'arc42', number: 5 }],
  guidanceOnly: [],
  ...overrides,
});

describe('loadKiroMapping', () => {
  it('reads the shipped Kiro mapping', () => {
    expect(mapping.styles.map((style) => style.id)).toEqual(['arc42-req42', 'arc42-req42-plain']);
    expect(mapping.steering.map((item) => item.file)).toEqual(['arc42-design.md', 'req42-requirements.md']);
  });

  it('loads each steering file only for its own artifact', () => {
    expect(mapping.steering.map((item) => item.fileMatchPattern)).toEqual([
      '.kiro/specs/**/design.md',
      '.kiro/specs/**/requirements.md',
    ]);
  });

  it('steers nothing towards tasks.md', () => {
    expect(mapping.steering.some((item) => item.fileMatchPattern?.includes('tasks'))).toBe(false);
  });

  it('rejects fileMatch without a pattern, which would never load', () => {
    expect(() =>
      loadKiroMapping(write(VALID.replace('    fileMatchPattern: ".kiro/specs/**/design.md"\n', ''))),
    ).toThrow(/needs a fileMatchPattern/);
  });

  it('rejects an inclusion mode Kiro does not have', () => {
    expect(() => loadKiroMapping(write(VALID.replace('inclusion: fileMatch', 'inclusion: sometimes')))).toThrow(
      /expected one of always, fileMatch, manual/,
    );
  });

  it('rejects a plugin name the Agent Plugins spec forbids', () => {
    expect(() => loadKiroMapping(write(VALID.replace('plugin: demo', 'plugin: Demo--Plugin')))).toThrow(
      /not a valid Agent Plugins name/,
    );
  });
});

describe('isValidPluginName', () => {
  it('accepts the spec\'s examples', () => {
    for (const name of ['my-plugin', 'acme.tools', 'lint3r', 'a']) expect(isValidPluginName(name)).toBe(true);
  });

  it('rejects the spec\'s counter-examples', () => {
    for (const name of ['My-Plugin', '-start', 'has--double', 'has..double', 'end-']) {
      expect(isValidPluginName(name), name).toBe(false);
    }
  });
});

describe('renderSteering', () => {
  const model = docs([
    section(5, 'Building Block View', {
      guidance: [
        { label: 'Contents', markdown: ['What belongs here.'], images: [] },
        { label: 'Motivation', markdown: ['Why a human should care.'], images: [] },
      ],
    }),
  ]);

  it('writes the frontmatter Kiro needs to scope the file', () => {
    const rendered = renderSteering(plan(), model, WITH_HELP, LABELS);

    expect(rendered.startsWith('---\ninclusion: fileMatch\n')).toBe(true);
    expect(rendered).toContain('fileMatchPattern: ".kiro/specs/**/design.md"');
  });

  it('omits fileMatchPattern when the inclusion mode does not use one', () => {
    const rendered = renderSteering(plan({ inclusion: 'manual', fileMatchPattern: undefined }), model, WITH_HELP, LABELS);
    expect(rendered).not.toContain('fileMatchPattern');
  });

  it('writes guidance as visible prose, not as comments to strip', () => {
    const rendered = renderSteering(plan(), model, WITH_HELP, LABELS);

    expect(rendered).toContain('**Contents:** What belongs here.');
    expect(rendered).not.toContain('<!--');
    expect(rendered).not.toContain('Why a human should care.');
  });

  it('keeps headings and intro but drops guidance in the plain style', () => {
    const rendered = renderSteering(plan(), model, PLAIN, LABELS);

    expect(rendered).toContain('Keep the purpose, take the structure.');
    expect(rendered).toContain('## 5. Building Block View');
    expect(rendered).not.toContain('What belongs here.');
  });
});

describe('renderPlugin', () => {
  const plugin = () => JSON.parse(renderPlugin(mapping, WITH_HELP)) as Record<string, unknown>;

  it('emits only fields the Agent Plugins schema allows', () => {
    for (const field of Object.keys(plugin())) expect(PLUGIN_FIELDS).toContain(field);
  });

  it('declares the 1.0.0 schema and uses the style id as the name', () => {
    expect(plugin().$schema).toBe(PLUGIN_SCHEMA);
    expect(plugin().name).toBe('demo');
  });

  it('writes author as an object, which the schema requires', () => {
    expect(typeof plugin().author).toBe('object');
  });
});

describe('validateKiro', () => {
  const exists = () => true;
  const good = () => JSON.parse(renderPlugin(mapping, WITH_HELP)) as Record<string, unknown>;

  it('accepts what the renderer produces', () => {
    expect(validateKiro({ ...mapping, steering: [plan()] }, WITH_HELP, good(), exists)).toEqual([]);
  });

  it('rejects a string author', () => {
    const problems = validateKiro({ ...mapping, steering: [] }, WITH_HELP, { ...good(), author: 'adapt42' }, exists);
    expect(problems.some((problem) => problem.includes('author must be an object'))).toBe(true);
  });

  it('rejects a field outside the spec', () => {
    const problems = validateKiro({ ...mapping, steering: [] }, WITH_HELP, { ...good(), extra: 1 }, exists);
    expect(problems.some((problem) => problem.includes('"extra" is not an Agent Plugins field'))).toBe(true);
  });

  it('reports a missing steering file', () => {
    const problems = validateKiro({ ...mapping, steering: [plan()] }, WITH_HELP, good(), () => false);
    expect(problems.some((problem) => problem.includes('missing'))).toBe(true);
  });
});

describe('steeringLoads', () => {
  it('flags a fileMatch plan with no pattern', () => {
    expect(steeringLoads(plan())).toBe(true);
    expect(steeringLoads(plan({ fileMatchPattern: undefined }))).toBe(false);
    expect(steeringLoads(plan({ inclusion: 'always', fileMatchPattern: undefined }))).toBe(true);
  });
});

describe('generated plugins', () => {
  const dirFor = (id: string) => join(import.meta.dirname, '..', 'adapters', 'kiro', id);

  it.each(mapping.styles.map((style) => style.id))('%s is a valid Agent Plugins package', (id) => {
    const style = mapping.styles.find((candidate) => candidate.id === id)!;
    const plugin = JSON.parse(readFileSync(join(dirFor(id), 'plugin.json'), 'utf8')) as Record<string, unknown>;

    expect(validateKiro(mapping, style, plugin, (file) => existsSync(join(dirFor(id), file)))).toEqual([]);
  });

  it.each(mapping.styles.map((style) => style.id))('%s puts steering under the Kiro namespace', (id) => {
    for (const item of mapping.steering) {
      const file = join(dirFor(id), steeringPathFor(item));
      expect(existsSync(file), steeringPathFor(item)).toBe(true);
      expect(readFileSync(file, 'utf8').startsWith('---\ninclusion:')).toBe(true);
    }
  });

  it('produces the same headings in both styles', () => {
    const headings = (id: string) =>
      readFileSync(join(dirFor(id), 'dev.kiro/steering/arc42-design.md'), 'utf8')
        .split('\n')
        .filter((line) => line.startsWith('#'));

    expect(headings('arc42-req42-plain')).toEqual(headings('arc42-req42'));
  });

  it('makes the plain style markedly smaller', () => {
    const size = (id: string) =>
      mapping.steering.reduce(
        (sum, item) => sum + readFileSync(join(dirFor(id), steeringPathFor(item)), 'utf8').length,
        0,
      );
    expect(size('arc42-req42-plain')).toBeLessThan(size('arc42-req42') / 2);
  });
});

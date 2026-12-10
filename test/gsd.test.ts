import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { TemplateDoc, TemplateSection } from '../src/core/model.js';
import { loadGsdMapping, TEMPLATE_TOKENS, unknownTokens, type PrSection } from '../src/mapping/gsd.js';
import { renderChecklist, renderSections } from '../src/adapters/gsd/render.js';
import { CORE_SECTIONS, validateSections } from '../src/adapters/gsd/validate.js';
import type { Docs } from '../src/render/sections.js';

const mapping = loadGsdMapping(join(import.meta.dirname, '..', 'mappings', 'gsd.yaml'));

const work = mkdtempSync(join(tmpdir(), 'adapt42-gsd-'));
afterAll(() => rmSync(work, { recursive: true, force: true }));

let counter = 0;
const write = (yaml: string): string => {
  const file = join(work, `gsd-${counter++}.yaml`);
  writeFileSync(file, yaml);
  return file;
};

const VALID = `
bundle: demo
sections:
  - heading: Architecture Impact (arc42)
    enabled: true
    source: "PLAN.md ## Architecture Decisions"
    checklist: [arc42:5]
    note: n
`;

const section = (number: number, title: string): TemplateSection => ({
  level: 2,
  id: title.toLowerCase().replace(/\s+/g, '-'),
  title,
  anchor: null,
  guidance: [],
  body: [],
  children: [],
  number,
  sourceFile: `0${number}_x.adoc`,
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

const prSection = (overrides: Partial<PrSection> = {}): PrSection => ({
  heading: 'Architecture Impact (arc42)',
  enabled: true,
  source: 'PLAN.md ## Architecture Decisions',
  checklist: [{ family: 'arc42', number: 5 }],
  note: 'n',
  ...overrides,
});

describe('loadGsdMapping', () => {
  it('reads the shipped GSD mapping', () => {
    expect(mapping.bundle).toBe('arc42-req42');
    expect(mapping.sections).toHaveLength(5);
  });

  it('marks missing quality, risk and assumption data as unassessed', () => {
    const output = JSON.parse(renderSections(mapping, docs([section(5, 'Building Block View'), section(6, 'Runtime View'), section(7, 'Deployment View'), section(8, 'Cross-cutting Concepts'), section(9, 'Architecture Decisions')]))) as { heading: string; fallback?: string }[];
    expect(output.find((item) => item.heading.startsWith('Quality'))?.fallback).toContain('not assessed');
    const risks = output.find((item) => item.heading.startsWith('Risks'))?.fallback;
    expect(risks).toContain('Risks: not assessed');
    expect(risks).toContain('Assumptions: not assessed');
  });

  it('enables the phase-level sections and seeds the milestone ones off', () => {
    const enabled = mapping.sections.filter((item) => item.enabled).map((item) => item.heading);
    expect(enabled).toHaveLength(3);
    expect(enabled).toContain('Architecture Impact (arc42)');
    expect(mapping.sections.filter((item) => !item.enabled).map((item) => item.heading)).toContain(
      'Stakeholders (req42)',
    );
  });

  it('catches a source truncated by an unquoted YAML comment', () => {
    expect(() => loadGsdMapping(write(VALID.replace('"PLAN.md ## Architecture Decisions"', '"PLAN.md"')))).toThrow(
      /is not a "FILE.md ## Heading" reference/,
    );
  });

  it('rejects a template token GSD does not define', () => {
    expect(() =>
      loadGsdMapping(write(`${VALID}    template: "for {milestone_name}"\n`)),
    ).toThrow(/unknown token "\{milestone_name\}"/);
  });

  it('rejects setting both a literal fallback and a checklist', () => {
    expect(() => loadGsdMapping(write(`${VALID}    fallback: "- none"\n`))).toThrow(
      /either a literal fallback or a checklist/,
    );
  });

  it('rejects a quoted boolean, which would switch the section on', () => {
    expect(() => loadGsdMapping(write(VALID.replace('enabled: true', 'enabled: "false"')))).toThrow(/expected true or false/);
  });

  it('rejects a section with nothing to render', () => {
    expect(() =>
      loadGsdMapping(
        write(`
bundle: demo
sections:
  - heading: Empty
    note: n
`),
      ),
    ).toThrow(/at least one of source, template, fallback or checklist/);
  });
});

describe('unknownTokens', () => {
  it('accepts every token GSD defines', () => {
    const text = TEMPLATE_TOKENS.map((token) => `{${token}}`).join(' ');
    expect(unknownTokens(text)).toEqual([]);
  });

  it('reports the ones it does not', () => {
    expect(unknownTokens('{phase_name} and {nope}')).toEqual(['nope']);
  });
});

describe('renderChecklist', () => {
  it('writes one bullet per referenced section, numbered as upstream numbers them', () => {
    const model = docs([section(5, 'Building Block View'), section(9, 'Architecture Decisions')]);
    const checklist = renderChecklist(
      prSection({
        checklist: [
          { family: 'arc42', number: 5 },
          { family: 'arc42', number: 9 },
        ],
      }),
      model,
    );

    expect(checklist).toBe('- §5 Building Block View: —\n- §9 Architecture Decisions: —');
  });

  it('returns nothing when the section has no checklist', () => {
    expect(renderChecklist(prSection({ checklist: [] }), docs([]))).toBeNull();
  });
});

describe('renderSections', () => {
  const model = docs([section(5, 'Building Block View')]);

  it('turns a checklist into the fallback GSD renders', () => {
    const emitted = JSON.parse(
      renderSections({ bundle: 'demo', sections: [prSection()] }, model),
    ) as { fallback: string }[];

    expect(emitted[0]?.fallback).toBe('- §5 Building Block View: —');
  });

  it('leaves out fields the section does not set', () => {
    const emitted = JSON.parse(
      renderSections(
        { bundle: 'demo', sections: [prSection({ checklist: [], fallback: '- none' })] },
        model,
      ),
    ) as Record<string, unknown>[];

    expect(emitted[0]).not.toHaveProperty('template');
    expect(emitted[0]?.fallback).toBe('- none');
  });
});

describe('validateSections', () => {
  const one = { bundle: 'demo', sections: [prSection()] };

  it('accepts what the renderer produces', () => {
    const emitted = JSON.parse(renderSections(one, docs([section(5, 'Building Block View')])));
    expect(validateSections(one, emitted)).toEqual([]);
  });

  it('rejects a heading that would collide with a required GSD section', () => {
    const problems = validateSections(one, [{ heading: 'Verification', enabled: true, fallback: '- x' }]);
    expect(problems.some((problem) => problem.includes('collides with a required GSD section'))).toBe(true);
  });

  it('rejects a section GSD would render empty', () => {
    const problems = validateSections(one, [{ heading: 'Nothing', enabled: true }]);
    expect(problems.some((problem) => problem.includes('at least one of source, template or fallback'))).toBe(true);
  });

  it('knows which sections GSD always emits', () => {
    expect(CORE_SECTIONS).toContain('Key Decisions');
    expect(CORE_SECTIONS).toContain('TDD Audit');
  });
});

describe('generated fragment', () => {
  const file = join(import.meta.dirname, '..', 'adapters', 'gsd', mapping.bundle, 'pr-body-sections.json');
  const emitted = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>[];

  it('is the array shape config-set expects', () => {
    expect(Array.isArray(emitted)).toBe(true);
    expect(emitted.map((item) => item.heading)).toEqual(mapping.sections.map((item) => item.heading));
  });

  it('passes its own validation', () => {
    expect(validateSections(mapping, emitted)).toEqual([]);
  });

  it('keeps the full source reference rather than a truncated filename', () => {
    for (const item of emitted) {
      if (typeof item.source === 'string') expect(item.source).toContain('##');
    }
  });

  it('carries the arc42 checklist into the architecture section', () => {
    const architecture = emitted.find((item) => item.heading === 'Architecture Impact (arc42)');
    expect(architecture?.fallback).toContain('§5 Building Block View');
    expect(architecture?.fallback).toContain('§9 Architecture Decisions');
  });
});

import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { hasHelp, MappingError } from '../src/mapping/shared.js';
import { loadOpenSpecMapping } from '../src/mapping/openspec.js';

const work = mkdtempSync(join(tmpdir(), 'adapt42-mapping-'));
afterAll(() => rmSync(work, { recursive: true, force: true }));
mkdirSync(join(work, 'fixtures'), { recursive: true });

let counter = 0;
const write = (yaml: string): string => {
  const file = join(work, `mapping-${counter++}.yaml`);
  writeFileSync(file, yaml);
  return file;
};

const fragment = (name: string, text: string): string => {
  writeFileSync(join(work, 'fixtures', name), text);
  return `fixtures/${name}`;
};

fragment('design.md', 'Describe it.\n\n{{structure}}\n\n{{guidanceOnly}}\n');
fragment('specs.md', 'Keep it.\n');
fragment('apply.md', 'Build it.\n');

const VALID = `
styles:
  - name: with-help
    schema: demo
    description: A demo mapping
    features: [help]
  - name: plain
    schema: demo-plain
    description: A demo mapping without guidance
    features: []
instructionLabels: [Contents]
apply:
  requires: [design]
  tracks: tasks.md
  instruction: fixtures/apply.md
artifacts:
  - id: design
    generates: design.md
    description: d
    instruction: fixtures/design.md
    requires: []
    structure: [arc42:5, req42:6]
    guidanceOnly: [arc42:2]
`;

const withInstruction = (path: string): string => write(VALID.replace('fixtures/design.md', path));

describe('loadOpenSpecMapping', () => {
  it('reads the shipped OpenSpec mapping', () => {
    const mapping = loadOpenSpecMapping(join(import.meta.dirname, '..', 'mappings', 'openspec.yaml'));

    expect(mapping.styles.map((style) => style.id)).toEqual(['arc42-req42', 'arc42-req42-plain']);
    expect(mapping.artifacts.map((artifact) => artifact.id)).toEqual(['proposal', 'specs', 'design', 'tasks']);
    expect(mapping.artifacts[2]?.structure[0]).toEqual({ family: 'arc42', number: 3 });
    expect(mapping.apply).toMatchObject({ requires: ['tasks'], tracks: 'tasks.md' });
  });

  it('resolves compact section references', () => {
    const mapping = loadOpenSpecMapping(write(VALID));

    expect(mapping.artifacts[0]?.structure).toEqual([
      { family: 'arc42', number: 5 },
      { family: 'req42', number: 6 },
    ]);
    expect(mapping.artifacts[0]?.guidanceOnly).toEqual([{ family: 'arc42', number: 2 }]);
  });

  it('rejects two artifacts with the same id', () => {
    const twice = `${VALID}  - id: design
    generates: other.md
    description: d
    instruction: fixtures/design.md
    structure: [arc42:3]
    guidanceOnly: [arc42:2]
`;

    expect(() => loadOpenSpecMapping(write(twice))).toThrow(/every artifact needs its own id/);
  });

  it('distinguishes styles by their enabled features', () => {
    const mapping = loadOpenSpecMapping(write(VALID));

    expect(hasHelp(mapping.styles[0]!)).toBe(true);
    expect(hasHelp(mapping.styles[1]!)).toBe(false);
  });

  it('reads the instruction and the apply settings from their files', () => {
    const mapping = loadOpenSpecMapping(write(VALID));

    expect(mapping.artifacts[0]?.instruction).toBe('Describe it.\n\n{{structure}}\n\n{{guidanceOnly}}\n');
    expect(mapping.apply).toEqual({ requires: ['design'], tracks: 'tasks.md', instruction: 'Build it.\n' });
  });

  it('reads a fixed template from disk', () => {
    writeFileSync(join(work, 'fixtures', 'fixed.md'), '## Purpose\n');
    const mapping = loadOpenSpecMapping(
      write(VALID.replace(/  - id: design[\s\S]*$/, '').replace('requires: [design]', 'requires: [specs]') + `
  - id: specs
    generates: specs/**/*.md
    description: d
    instruction: fixtures/specs.md
    fixedTemplate: fixtures/fixed.md
`),
    );

    expect(mapping.artifacts[0]?.fixedTemplate).toBe('## Purpose\n');
  });

  it('rejects an unknown template family', () => {
    expect(() => loadOpenSpecMapping(write(VALID.replace('arc42:5', 'uml42:5')))).toThrow(/not a section reference/);
  });

  it('rejects a section number outside 1-12', () => {
    expect(() => loadOpenSpecMapping(write(VALID.replace('arc42:5', 'arc42:13')))).toThrow(/out of range/);
  });

  it('rejects an unknown style feature', () => {
    expect(() => loadOpenSpecMapping(write(VALID.replace('features: [help]', 'features: [examples]')))).toThrow(
      /unknown feature "examples"/,
    );
  });

  it('rejects two styles sharing a schema name', () => {
    expect(() => loadOpenSpecMapping(write(VALID.replace('schema: demo-plain', 'schema: demo')))).toThrow(
      /every style needs its own schema/,
    );
  });

  it('rejects an artifact with neither structure nor a fixed template', () => {
    expect(() => loadOpenSpecMapping(write(VALID.replace('structure: [arc42:5, req42:6]', 'structure: []')))).toThrow(
      /needs either "structure" sections or a "fixedTemplate"/,
    );
  });

  it('reports a fixed template that cannot be read', () => {
    expect(() =>
      loadOpenSpecMapping(write(VALID.replace('structure: [arc42:5, req42:6]', 'fixedTemplate: nope.md'))),
    ).toThrow(/cannot read nope\.md/);
  });

  it('requires an instruction file per artifact', () => {
    expect(() => loadOpenSpecMapping(write(VALID.replace('    instruction: fixtures/design.md\n', '')))).toThrow(
      /artifacts\[0\]\.instruction: required/,
    );
  });

  it('rejects an unknown placeholder', () => {
    const path = fragment('unknown.md', 'Do it.\n\n{{structure}}\n\n{{guidanceOnly}}\n\n{{examples}}\n');
    expect(() => loadOpenSpecMapping(withInstruction(path))).toThrow(/unknown placeholder \{\{examples\}\}/);
  });

  it('rejects sections whose guidance has no placeholder to land in', () => {
    const path = fragment('missing.md', 'Do it.\n\n{{structure}}\n');
    expect(() => loadOpenSpecMapping(withInstruction(path))).toThrow(
      /lists guidanceOnly sections but has no \{\{guidanceOnly\}\}/,
    );
  });

  it('rejects a placeholder for sections the artifact does not list', () => {
    expect(() => loadOpenSpecMapping(write(VALID.replace('guidanceOnly: [arc42:2]', 'guidanceOnly: []')))).toThrow(
      /uses \{\{guidanceOnly\}\} but the artifact lists no guidanceOnly sections/,
    );
  });

  it('rejects a placeholder sharing its line or its paragraph', () => {
    const inline = fragment('inline.md', 'Do it. {{structure}}\n\n{{guidanceOnly}}\n');
    const crowded = fragment('crowded.md', 'Do it.\n{{structure}}\n{{guidanceOnly}}\n');

    expect(() => loadOpenSpecMapping(withInstruction(inline))).toThrow(/must stand on a line of its own/);
    expect(() => loadOpenSpecMapping(withInstruction(crowded))).toThrow(/needs a paragraph of its own/);
  });

  it('rejects apply requiring an unknown artifact', () => {
    expect(() => loadOpenSpecMapping(write(VALID.replace('requires: [design]', 'requires: [ghost]')))).toThrow(
      /apply\.requires: unknown artifact "ghost"/,
    );
  });

  it('collects every problem in one error instead of failing on the first', () => {
    try {
      loadOpenSpecMapping(
        write(`
instructionLabels: [Contents]
artifacts:
  - id: broken
    structure: [arc42:99]
`),
      );
      expect.unreachable('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(MappingError);
      const message = (error as MappingError).message;
      expect(message).toContain('styles');
      expect(message).toContain('out of range');
      expect(message.split('\n').length).toBeGreaterThan(3);
    }
  });
});

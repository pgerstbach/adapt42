import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '..');
const work: string[] = [];
afterEach(() => { for (const dir of work.splice(0)) rmSync(dir, { recursive: true, force: true }); });

function checkout(): string {
  const dir = mkdtempSync(join(tmpdir(), 'adapt42-build-test-'));
  work.push(dir);
  for (const name of ['src', 'core', 'mappings', 'adapters', 'vendor', 'upstream.json', 'package.json']) {
    cpSync(join(root, name), join(dir, name), { recursive: true });
  }
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
  return dir;
}
function run(dir: string, script: string) {
  return spawnSync(process.execPath, ['--import', 'tsx', script], { cwd: dir, encoding: 'utf8' });
}

describe('build failure safety', () => {
  it('leaves all existing adapters untouched when validation fails', () => {
    const dir = checkout();
    const mapping = join(dir, 'mappings', 'openspec.yaml');
    writeFileSync(mapping, readFileSync(mapping, 'utf8').replace('requires: [proposal]', 'requires: [missing]'));
    const sentinel = join(dir, 'adapters', 'openspec', 'arc42-req42', 'sentinel');
    writeFileSync(sentinel, 'existing content');
    const schema = join(dir, 'adapters', 'openspec', 'arc42-req42', 'schema.yaml');
    const before = readFileSync(schema, 'utf8');
    const result = run(dir, 'src/build-adapters.ts');
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('requires unknown artifact');
    expect(readFileSync(sentinel, 'utf8')).toBe('existing content');
    expect(readFileSync(schema, 'utf8')).toBe(before);
  });

  it('generates pinned image URLs in each adapter that uses the illustrations', () => {
    const dir = checkout();
    const core = run(dir, 'src/build-core.ts');
    expect(core.status).toBe(0);
    const adapters = run(dir, 'src/build-adapters.ts');
    expect(adapters.status).toBe(0);
    const upstream = JSON.parse(readFileSync(join(dir, 'upstream.json'), 'utf8')) as { arc42: { ref: string } };
    const expected = `https://github.com/arc42/arc42-template/raw/${upstream.arc42.ref}/EN/images/05_building_blocks-EN.png`;
    for (const file of [
      'adapters/openspec/arc42-req42/schema.yaml',
      'adapters/speckit/arc42-req42/templates/plan-template.md',
      'adapters/bmad/arc42-req42/_bmad/custom/arc42-req42/spine-template.md',
      'adapters/kiro/arc42-req42/dev.kiro/steering/arc42-design.md',
    ]) expect(readFileSync(join(dir, file), 'utf8')).toContain(expected);
  });

  it('leaves both existing core models untouched if one fails validation', () => {
    const dir = checkout();
    const files = ['arc42.en.json', 'req42.en.json'].map((name) => join(dir, 'core', name));
    const before = files.map((file) => readFileSync(file, 'utf8'));
    rmSync(join(dir, 'vendor', 'req42', 'EN', '12_risks-assumptions.adoc'));
    const result = run(dir, 'src/build-core.ts');
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('expected 12 sections');
    expect(files.map((file) => readFileSync(file, 'utf8'))).toEqual(before);
  });
});

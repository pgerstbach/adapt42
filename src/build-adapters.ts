import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, mkdtempSync, readdirSync, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { TemplateDoc } from './core/model.js';
import { loadOpenSpecMapping } from './mapping/openspec.js';
import { loadSpecKitMapping } from './mapping/speckit.js';
import { loadBmadMapping } from './mapping/bmad.js';
import { loadKiroMapping } from './mapping/kiro.js';
import { loadGsdMapping } from './mapping/gsd.js';
import type { Docs } from './render/sections.js';
import * as openspec from './adapters/openspec/render.js';
import * as speckit from './adapters/speckit/render.js';
import * as bmad from './adapters/bmad/render.js';
import * as kiro from './adapters/kiro/render.js';
import * as gsd from './adapters/gsd/render.js';
import { validateArtifacts } from './adapters/openspec/validate.js';
import { validateTargets } from './adapters/speckit/validate.js';
import { validateTargets as validateBmadTargets } from './adapters/bmad/validate.js';
import { validateKiro } from './adapters/kiro/validate.js';
import { validateSections } from './adapters/gsd/validate.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGUAGE = 'en';
let outputRoot = '';

function loadDocs(): Docs {
  const docs: Docs = {};
  for (const family of ['arc42', 'req42']) {
    const file = join(root, 'core', `${family}.${LANGUAGE}.json`);
    if (!existsSync(file)) throw new Error(`${file} missing — run \`npm run build:core\` first`);
    docs[family] = JSON.parse(readFileSync(file, 'utf8')) as TemplateDoc;
  }
  return docs;
}

function prepare(tool: string, id: string, ...subdirs: string[]): string {
  const outDir = join(outputRoot, tool, id);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  for (const subdir of subdirs) mkdirSync(join(outDir, subdir), { recursive: true });
  return outDir;
}

function kb(...files: string[]): string {
  const bytes = files.reduce((sum, file) => sum + readFileSync(file, 'utf8').length, 0);
  return `${(bytes / 1024).toFixed(1)} kB`;
}

function buildOpenSpec(docs: Docs, failures: string[]): void {
  const mapping = loadOpenSpecMapping(join(root, 'mappings', 'openspec.yaml'));

  for (const style of mapping.styles) {
    const outDir = prepare('openspec', style.id, 'templates');
    const templates = mapping.artifacts.map((plan) => join(outDir, 'templates', openspec.templateFileFor(plan)));

    mapping.artifacts.forEach((plan, index) =>
      writeFileSync(templates[index]!, openspec.renderTemplate(plan, docs, style)),
    );
    writeFileSync(join(outDir, 'schema.yaml'), openspec.renderSchema(mapping, style, docs));
    writeFileSync(join(outDir, 'README.md'), openspec.renderReadme(mapping, style, docs));

    validateArtifacts(mapping.artifacts, (file) => existsSync(join(outDir, 'templates', file))).forEach((problem) =>
      failures.push(`openspec/${style.id}: ${problem}`),
    );

    console.log(
      `openspec/${style.id} (${style.name}): schema.yaml ${kb(join(outDir, 'schema.yaml'))}, ` +
        `templates ${kb(...templates)}`,
    );
  }
}

function buildSpecKit(docs: Docs, failures: string[]): void {
  const mapping = loadSpecKitMapping(join(root, 'mappings', 'speckit.yaml'));

  for (const style of mapping.styles) {
    const outDir = prepare('speckit', style.id, 'templates');
    const templates = mapping.targets.map((target) => join(outDir, speckit.templateFileFor(target)));

    mapping.targets.forEach((target, index) =>
      writeFileSync(templates[index]!, speckit.renderTargetTemplate(target, docs, style, mapping.instructionLabels)),
    );
    writeFileSync(join(outDir, 'preset.yml'), speckit.renderPreset(mapping, style, docs));
    writeFileSync(join(outDir, 'README.md'), speckit.renderReadme(mapping, style, docs));

    validateTargets(mapping.targets, (file) => existsSync(join(outDir, file))).forEach((problem) =>
      failures.push(`speckit/${style.id}: ${problem}`),
    );

    console.log(
      `speckit/${style.id} (${style.name}): preset.yml ${kb(join(outDir, 'preset.yml'))}, ` +
        `templates ${kb(...templates)}`,
    );
  }
}

function buildBmad(docs: Docs, failures: string[]): void {
  const mapping = loadBmadMapping(join(root, 'mappings', 'bmad.yaml'));

  for (const style of mapping.styles) {
    const outDir = prepare('bmad', style.id, join('_bmad', 'custom', style.id));
    const templates = mapping.targets.map((target) => join(outDir, bmad.templatePathFor(target, style)));

    mapping.targets.forEach((target, index) => {
      writeFileSync(templates[index]!, bmad.renderTemplate(target, docs, style, mapping.instructionLabels));
      writeFileSync(join(outDir, bmad.tomlPathFor(target)), bmad.renderToml(target, style));
    });
    writeFileSync(join(outDir, 'README.md'), bmad.renderReadme(mapping, style, docs));

    validateBmadTargets(mapping.targets, style, (file) => existsSync(join(outDir, file))).forEach((problem) =>
      failures.push(`bmad/${style.id}: ${problem}`),
    );

    console.log(
      `bmad/${style.id} (${style.name}): ${mapping.targets.length} skill overrides, ` +
        `templates ${kb(...templates)}`,
    );
  }
}

function buildKiro(docs: Docs, failures: string[]): void {
  const mapping = loadKiroMapping(join(root, 'mappings', 'kiro.yaml'));

  for (const style of mapping.styles) {
    const outDir = prepare('kiro', style.id, join('dev.kiro', 'steering'));
    const files = mapping.steering.map((plan) => join(outDir, kiro.steeringPathFor(plan)));

    mapping.steering.forEach((plan, index) =>
      writeFileSync(files[index]!, kiro.renderSteering(plan, docs, style, mapping.instructionLabels)),
    );
    writeFileSync(join(outDir, 'plugin.json'), kiro.renderPlugin(mapping, style));
    writeFileSync(join(outDir, 'README.md'), kiro.renderReadme(mapping, style, docs));

    const plugin = JSON.parse(readFileSync(join(outDir, 'plugin.json'), 'utf8')) as Record<string, unknown>;
    validateKiro(mapping, style, plugin, (file) => existsSync(join(outDir, file))).forEach((problem) =>
      failures.push(`kiro/${style.id}: ${problem}`),
    );

    console.log(
      `kiro/${style.id} (${style.name}): ${mapping.steering.length} steering files, ${kb(...files)}`,
    );
  }
}

function buildGsd(docs: Docs, failures: string[]): void {
  const mapping = loadGsdMapping(join(root, 'mappings', 'gsd.yaml'));
  const outDir = prepare('gsd', mapping.bundle);

  writeFileSync(join(outDir, 'pr-body-sections.json'), gsd.renderSections(mapping, docs));
  writeFileSync(join(outDir, 'README.md'), gsd.renderReadme(mapping, docs));

  const emitted = JSON.parse(readFileSync(join(outDir, 'pr-body-sections.json'), 'utf8')) as Record<string, unknown>[];
  validateSections(mapping, emitted).forEach((problem) => failures.push(`gsd/${mapping.bundle}: ${problem}`));

  const enabled = mapping.sections.filter((section) => section.enabled).length;
  console.log(
    `gsd/${mapping.bundle}: ${mapping.sections.length} PR sections (${enabled} enabled), ` +
      `${kb(join(outDir, 'pr-body-sections.json'))}`,
  );
}

function main(): void {
  const docs = loadDocs();
  const failures: string[] = [];
  const scratch = join(root, '.tmp');
  mkdirSync(scratch, { recursive: true });
  const stage = mkdtempSync(join(scratch, 'adapters-'));
  outputRoot = join(stage, 'new');

  try {
    buildOpenSpec(docs, failures);
    buildSpecKit(docs, failures);
    buildBmad(docs, failures);
    buildKiro(docs, failures);
    buildGsd(docs, failures);
    if (failures.length) throw new Error(`Adapter validation failed:\n${failures.map((p) => `  - ${p}`).join('\n')}`);

    // Swap only after every adapter is valid. Roll back earlier swaps if a later one fails.
    const installed: { dest: string; backup: string; hadOld: boolean }[] = [];
    try {
      for (const tool of readdirSync(outputRoot)) {
        for (const id of readdirSync(join(outputRoot, tool))) {
          const dest = join(root, 'adapters', tool, id);
          const backup = join(stage, 'old', tool, id);
          mkdirSync(dirname(dest), { recursive: true });
          mkdirSync(dirname(backup), { recursive: true });
          const hadOld = existsSync(dest);
          if (hadOld) renameSync(dest, backup);
          installed.push({ dest, backup, hadOld });
          renameSync(join(outputRoot, tool, id), dest);
        }
      }
    } catch (error) {
      for (const { dest, backup, hadOld } of installed.reverse()) {
        rmSync(dest, { recursive: true, force: true });
        if (hadOld) renameSync(backup, dest);
      }
      throw error;
    }
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

main();

import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Family, TemplateDoc, TemplateSection } from './core/model.js';
import { parseSection } from './parser/asciidoc.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

type UpstreamEntry = {
  repo: string;
  ref: string;
  refDate: string;
  license: string;
  attribution: string;
  helpAttribute: string;
  languages: string[];
  imagePath?: string;
};

const EXPECTED_SECTIONS = 12;
const SECTION_FILE = /^\d+_.+\.adoc$/;

export function validate(doc: TemplateDoc): string[] {
  const problems: string[] = [];

  if (doc.sections.length !== EXPECTED_SECTIONS) {
    problems.push(`expected ${EXPECTED_SECTIONS} sections, parsed ${doc.sections.length}`);
  }

  doc.sections.forEach((section, index) => {
    const expected = index + 1;
    if (section.number !== expected) {
      problems.push(`section ${index}: expected number ${expected}, got ${section.number} (${section.sourceFile})`);
    }
    if (!section.title) problems.push(`${section.sourceFile}: empty title`);
    const guidance = section.guidance.some((block) => block.markdown.length > 0);
    const nested = section.children.some((child) => child.guidance.some((block) => block.markdown.length > 0));
    if (!guidance && !nested) {
      problems.push(`${section.sourceFile}: no guidance text found — upstream shape may have changed`);
    }
  });

  return problems;
}

function buildDoc(family: Family, language: string, cfg: UpstreamEntry): TemplateDoc {
  const dir = join(root, 'vendor', family, language);
  if (!existsSync(dir)) throw new Error(`${dir} missing — run \`npm run sync\` first`);

  const sections: TemplateSection[] = readdirSync(dir)
    .filter((file) => SECTION_FILE.test(file))
    .sort()
    .map((file) =>
      parseSection(readFileSync(join(dir, file), 'utf8'), {
        helpAttribute: cfg.helpAttribute,
        sourceFile: file,
        ...(cfg.imagePath
          ? { imageBaseUrl: `${cfg.repo.replace(/\.git$/, '')}/raw/${cfg.ref}/${cfg.imagePath.replace('{lang}', language)}` }
          : {}),
      }),
    );

  return {
    family,
    language,
    upstream: { repo: cfg.repo, ref: cfg.ref, refDate: cfg.refDate },
    license: cfg.license,
    attribution: cfg.attribution,
    sections,
  };
}

function main(): void {
  const upstream = JSON.parse(readFileSync(join(root, 'upstream.json'), 'utf8')) as Record<Family, UpstreamEntry>;
  const outDir = join(root, 'core');
  mkdirSync(outDir, { recursive: true });

  const failures: string[] = [];
  const pending: { out: string; content: string }[] = [];

  for (const [family, cfg] of Object.entries(upstream) as [Family, UpstreamEntry][]) {
    for (const language of cfg.languages) {
      const doc = buildDoc(family, language, cfg);
      const problems = validate(doc);
      problems.forEach((problem) => failures.push(`${family}/${language}: ${problem}`));

      const out = join(outDir, `${family}.${language.toLowerCase()}.json`);
      pending.push({ out, content: `${JSON.stringify(doc, null, 2)}\n` });

      const guidanceBlocks = doc.sections.reduce((sum, section) => sum + section.guidance.length, 0);
      console.log(
        `${family}/${language}: ${doc.sections.length} sections, ${guidanceBlocks} guidance blocks, prepared core/${family}.${language.toLowerCase()}.json`,
      );
    }
  }

  if (failures.length) {
    console.error('\nValidation failed:');
    failures.forEach((failure) => console.error(`  - ${failure}`));
    process.exit(1);
  }
  for (const { out, content } of pending) writeFileSync(out, content);
}

main();

import type { BmadTarget } from '../../mapping/bmad.js';
import { TEMPLATE_FIELDS } from '../../mapping/bmad.js';
import type { Style } from '../../mapping/shared.js';
import { templatePathFor, tomlPathFor } from './render.js';

export function validateTargets(
  targets: BmadTarget[],
  style: Style,
  fileExists: (file: string) => boolean,
): string[] {
  const problems: string[] = [];

  for (const target of targets) {
    if (TEMPLATE_FIELDS[target.skill] !== target.field) {
      problems.push(`${target.skill}: field "${target.field}" is not the template field for this skill`);
    }
    if (!fileExists(tomlPathFor(target))) problems.push(`${target.skill}: ${tomlPathFor(target)} missing`);
    if (!fileExists(templatePathFor(target, style))) {
      problems.push(`${target.skill}: ${templatePathFor(target, style)} missing`);
    }
    // BMAD links documents through frontmatter keys; a template without one is
    // written but never wired into the rest of the flow.
    if (!target.preamble.trimStart().startsWith('---')) {
      problems.push(`${target.skill}: preamble must start with YAML frontmatter, which BMAD uses to link documents`);
    }
  }

  return problems;
}

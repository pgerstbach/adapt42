import { dirname } from 'node:path';
import {
  MappingError,
  parseInstructionLabels,
  parseStyles,
  readFragment,
  readYaml,
  refList,
  requireString,
  type SectionRef,
  type Style,
} from './shared.js';

/**
 * The customizable BMAD skills that expose a template path, and the field each
 * one uses. A skill or field outside this map would be written into
 * `_bmad/custom/` and silently ignored, so a typo has to fail at build time.
 */
export const TEMPLATE_FIELDS: Record<string, string> = {
  'bmad-architecture': 'spine_template',
  'bmad-prd': 'prd_template',
  'bmad-spec': 'spec_template',
  'bmad-product-brief': 'brief_template',
};

export type BmadTarget = {
  skill: string;
  field: string;
  file: string;
  /** Front-matter and title. BMAD wires documents together through these keys. */
  preamble: string;
  postamble?: string;
  structure: SectionRef[];
  guidanceOnly: SectionRef[];
  /** Appended to the skill's `persistent_facts`, which merge by appending. */
  facts: string[];
};

export type BmadMapping = {
  styles: Style[];
  instructionLabels: string[];
  targets: BmadTarget[];
};

export function loadBmadMapping(file: string): BmadMapping {
  const raw = readYaml(file);
  const problems: string[] = [];
  const baseDir = dirname(file);

  const styles = parseStyles(raw.styles, 'folder', problems);
  const instructionLabels = parseInstructionLabels(raw.instructionLabels, problems);

  const rawTargets = Array.isArray(raw.targets) ? raw.targets : [];
  if (rawTargets.length === 0) problems.push('targets: required, must list at least one skill to override');

  const targets = rawTargets.map((entry, index): BmadTarget => {
    const item = (entry ?? {}) as Record<string, unknown>;
    const where = `targets[${index}]`;
    const skill = requireString(item.skill, `${where}.skill`, problems);

    const expected = TEMPLATE_FIELDS[skill];
    if (skill && !expected) {
      problems.push(
        `${where}.skill: "${skill}" has no template field (customizable: ${Object.keys(TEMPLATE_FIELDS).join(', ')})`,
      );
    }

    const structure = refList(item.structure, `${where}.structure`, problems);
    if (structure.length === 0) problems.push(`${where}: needs at least one section in "structure"`);

    const postamble = readFragment(baseDir, item.postamble, `${where}.postamble`, problems, false);

    return {
      skill,
      field: expected ?? '',
      file: requireString(item.file, `${where}.file`, problems),
      preamble: readFragment(baseDir, item.preamble, `${where}.preamble`, problems, true) ?? '',
      ...(postamble === undefined ? {} : { postamble }),
      structure,
      guidanceOnly: refList(item.guidanceOnly, `${where}.guidanceOnly`, problems),
      facts: Array.isArray(item.facts) ? item.facts.map(String) : [],
    };
  });

  const skills = targets.map((target) => target.skill).filter(Boolean);
  if (new Set(skills).size !== skills.length) {
    problems.push('targets: each BMAD skill may only be overridden once — one TOML file per skill');
  }

  if (problems.length) throw new MappingError(file, problems);
  return { styles, instructionLabels, targets };
}

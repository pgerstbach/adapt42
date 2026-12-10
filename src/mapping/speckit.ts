import {
  MappingError,
  parseInstructionLabels,
  parseStyles,
  readYaml,
  refList,
  requireEnum,
  requireString,
  type SectionRef,
  type Style,
} from './shared.js';

/**
 * Spec Kit composes a preset's content with whatever sits lower in its
 * resolution stack. `wrap` is deliberately not supported: it requires a
 * `{CORE_TEMPLATE}` placeholder inside the content, which adapt42 does not
 * generate.
 */
export const STRATEGIES = ['replace', 'prepend', 'append'] as const;
export type Strategy = (typeof STRATEGIES)[number];

export type TargetPlan = {
  template: string;
  strategy: Strategy;
  description: string;
  heading: string;
  structure: SectionRef[];
  guidanceOnly: SectionRef[];
};

export type SpecKitMapping = {
  styles: Style[];
  instructionLabels: string[];
  author: string;
  repository: string;
  version: string;
  requiresSpeckit: string;
  targets: TargetPlan[];
};

export function loadSpecKitMapping(file: string): SpecKitMapping {
  const raw = readYaml(file);
  const problems: string[] = [];

  const styles = parseStyles(raw.styles, 'preset', problems);
  const instructionLabels = parseInstructionLabels(raw.instructionLabels, problems);

  const preset = (raw.preset ?? {}) as Record<string, unknown>;
  const author = requireString(preset.author, 'preset.author', problems);
  const repository = requireString(preset.repository, 'preset.repository', problems);
  const version = requireString(preset.version, 'preset.version', problems);
  const requiresSpeckit = requireString(preset.speckitVersion, 'preset.speckitVersion', problems);

  const rawTargets = Array.isArray(raw.targets) ? raw.targets : [];
  if (rawTargets.length === 0) problems.push('targets: required, must list at least one template to compose with');

  const targets = rawTargets.map((entry, index): TargetPlan => {
    const item = (entry ?? {}) as Record<string, unknown>;
    const where = `targets[${index}]`;

    const structure = refList(item.structure, `${where}.structure`, problems);
    if (structure.length === 0) problems.push(`${where}: needs at least one section in "structure"`);

    return {
      template: requireString(item.template, `${where}.template`, problems),
      strategy: requireEnum(item.strategy, STRATEGIES, `${where}.strategy`, problems) ?? 'append',
      description: requireString(item.description, `${where}.description`, problems),
      heading: requireString(item.heading, `${where}.heading`, problems),
      structure,
      guidanceOnly: refList(item.guidanceOnly, `${where}.guidanceOnly`, problems),
    };
  });

  const names = targets.map((target) => target.template).filter(Boolean);
  if (new Set(names).size !== names.length) {
    problems.push('targets: each Spec Kit template may only be composed with once');
  }

  if (problems.length) throw new MappingError(file, problems);
  return { styles, instructionLabels, author, repository, version, requiresSpeckit, targets };
}

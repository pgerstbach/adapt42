import type { TargetPlan } from '../../mapping/speckit.js';
import { templateFileFor } from './render.js';

/**
 * The document templates Spec Kit ships. A preset that names anything else
 * resolves against nothing and is silently ignored, so a typo has to fail here.
 */
export const KNOWN_TEMPLATES = [
  'spec-template',
  'plan-template',
  'tasks-template',
  'checklist-template',
  'constitution-template',
];

export function validateTargets(targets: TargetPlan[], fileExists: (file: string) => boolean): string[] {
  const problems: string[] = [];

  for (const target of targets) {
    if (!KNOWN_TEMPLATES.includes(target.template)) {
      problems.push(
        `${target.template}: not a Spec Kit template (known: ${KNOWN_TEMPLATES.join(', ')})`,
      );
    }
    if (!fileExists(templateFileFor(target))) {
      problems.push(`${target.template}: ${templateFileFor(target)} missing`);
    }
    if (!target.heading) problems.push(`${target.template}: needs a heading for the appended block`);
  }

  return problems;
}

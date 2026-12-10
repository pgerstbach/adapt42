import { templateFileFor } from './render.js';
import type { ArtifactPlan } from '../../mapping/openspec.js';

/** Mirrors what `openspec schema validate` checks, so breakage surfaces at build time. */
export function validateArtifacts(plans: ArtifactPlan[], templateExists: (file: string) => boolean): string[] {
  const problems: string[] = [];
  const ids = new Set(plans.map((plan) => plan.id));

  for (const plan of plans) {
    if (!/^[a-z][a-z0-9-]*$/.test(plan.id)) problems.push(`artifact id "${plan.id}" is not kebab-case`);
    if (!templateExists(templateFileFor(plan))) problems.push(`${plan.id}: template ${templateFileFor(plan)} missing`);
    for (const dependency of plan.requires) {
      if (!ids.has(dependency)) problems.push(`${plan.id}: requires unknown artifact "${dependency}"`);
    }
  }

  const state = new Map<string, 'visiting' | 'done'>();
  const byId = new Map(plans.map((plan) => [plan.id, plan]));
  const visit = (id: string, trail: string[]): void => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'visiting') {
      problems.push(`dependency cycle: ${[...trail, id].join(' -> ')}`);
      return;
    }
    state.set(id, 'visiting');
    for (const dependency of byId.get(id)?.requires ?? []) visit(dependency, [...trail, id]);
    state.set(id, 'done');
  };
  for (const plan of plans) visit(plan.id, []);

  return problems;
}

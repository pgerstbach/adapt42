import { isValidPluginName, type KiroMapping, type SteeringPlan } from '../../mapping/kiro.js';
import type { Style } from '../../mapping/shared.js';
import { PLUGIN_SCHEMA, steeringPathFor } from './render.js';

/** The ten fields Agent Plugins 1.0.0 allows; the schema sets additionalProperties: false. */
export const PLUGIN_FIELDS = [
  '$schema',
  'name',
  'version',
  'description',
  'author',
  'homepage',
  'repository',
  'license',
  'keywords',
  'extensions',
];

export function validateKiro(
  mapping: KiroMapping,
  style: Style,
  plugin: Record<string, unknown>,
  fileExists: (file: string) => boolean,
): string[] {
  const problems: string[] = [];

  if (plugin.$schema !== PLUGIN_SCHEMA) problems.push(`plugin.json: $schema must be ${PLUGIN_SCHEMA}`);
  if (plugin.name !== style.id) problems.push(`plugin.json: name must be "${style.id}"`);
  if (typeof plugin.name === 'string' && !isValidPluginName(plugin.name)) {
    problems.push(`plugin.json: "${plugin.name}" is not a valid Agent Plugins name`);
  }
  if (typeof plugin.author !== 'object' || plugin.author === null) {
    problems.push('plugin.json: author must be an object, not a string');
  }
  for (const field of Object.keys(plugin)) {
    if (!PLUGIN_FIELDS.includes(field)) problems.push(`plugin.json: "${field}" is not an Agent Plugins field`);
  }

  for (const plan of mapping.steering) {
    if (!fileExists(steeringPathFor(plan))) problems.push(`${plan.file}: ${steeringPathFor(plan)} missing`);
  }

  return problems;
}

/** A steering file that declares fileMatch without a pattern is never loaded. */
export function steeringLoads(plan: SteeringPlan): boolean {
  return plan.inclusion !== 'fileMatch' || Boolean(plan.fileMatchPattern);
}

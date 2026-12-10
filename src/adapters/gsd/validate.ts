import { unknownTokens, type GsdMapping } from '../../mapping/gsd.js';

/** GSD's required PR sections; custom ones append and may not replace them. */
export const CORE_SECTIONS = [
  'Summary',
  'Changes',
  'Requirements Addressed',
  'Verification',
  'Key Decisions',
  'TDD Audit',
];

type Emitted = {
  heading?: unknown;
  enabled?: unknown;
  source?: unknown;
  template?: unknown;
  fallback?: unknown;
};

export function validateSections(mapping: GsdMapping, emitted: Emitted[]): string[] {
  const problems: string[] = [];

  if (emitted.length !== mapping.sections.length) {
    problems.push(`emitted ${emitted.length} sections, mapping declares ${mapping.sections.length}`);
  }

  for (const section of emitted) {
    const heading = typeof section.heading === 'string' ? section.heading : '';
    if (!heading) {
      problems.push('a section has no heading');
      continue;
    }
    if (CORE_SECTIONS.includes(heading)) {
      problems.push(`"${heading}" collides with a required GSD section, which custom sections may not replace`);
    }
    if (typeof section.enabled !== 'boolean') problems.push(`${heading}: enabled must be a boolean`);
    if (!section.source && !section.template && !section.fallback) {
      problems.push(`${heading}: GSD needs at least one of source, template or fallback`);
    }
    if (typeof section.template === 'string') {
      for (const token of unknownTokens(section.template)) {
        problems.push(`${heading}: template uses unknown token "{${token}}", which GSD's config validation rejects`);
      }
    }
  }

  return problems;
}

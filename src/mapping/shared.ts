import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { Family } from '../core/model.js';

export type SectionRef = { family: Family; number: number };

/**
 * A style is a set of enabled golden-master features, mirroring
 * arc42-generator's `templateStyles` in buildconfig.groovy. Each style becomes
 * its own installable adapter, so a project picks one at install time.
 */
export type Style = {
  name: string;
  /** Tool-facing identifier: an OpenSpec schema name, a Spec Kit preset id. */
  id: string;
  description: string;
  features: string[];
};

const FAMILIES: Family[] = ['arc42', 'req42'];
const SECTION_REF = /^(arc42|req42):(\d{1,2})$/;

/**
 * Upstream also declares an `example` feature, but it carries no content yet
 * ("deactivated for the moment - no content yet"), so enabling it here would
 * promise something the golden master cannot deliver.
 */
const KNOWN_FEATURES = ['help'];

export function hasHelp(style: Style): boolean {
  return style.features.includes('help');
}

export class MappingError extends Error {
  constructor(file: string, problems: string[]) {
    super(`${file}:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    this.name = 'MappingError';
  }
}

export function readYaml(file: string): Record<string, unknown> {
  return (parse(readFileSync(file, 'utf8')) ?? {}) as Record<string, unknown>;
}

export function requireString(value: unknown, where: string, problems: string[]): string {
  if (typeof value !== 'string' || value.trim() === '') {
    problems.push(`${where}: required, must be a non-empty string`);
    return '';
  }
  return value;
}

/** Reads a file the mapping points to, relative to the mapping file itself. */
export function readFragment(
  baseDir: string,
  value: unknown,
  where: string,
  problems: string[],
  required: boolean,
): string | undefined {
  if (value === undefined) {
    if (required) problems.push(`${where}: required`);
    return undefined;
  }
  const path = requireString(value, where, problems);
  if (!path) return undefined;
  try {
    return readFileSync(join(baseDir, path), 'utf8');
  } catch {
    problems.push(`${where}: cannot read ${path}`);
    return undefined;
  }
}

export function requireEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  where: string,
  problems: string[],
): T | null {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    problems.push(`${where}: expected one of ${allowed.join(', ')}, got ${JSON.stringify(value)}`);
    return null;
  }
  return value as T;
}

export function parseSectionRef(value: unknown, where: string, problems: string[]): SectionRef | null {
  if (typeof value !== 'string') {
    problems.push(`${where}: expected a string like "arc42:5", got ${JSON.stringify(value)}`);
    return null;
  }
  const match = SECTION_REF.exec(value.trim());
  if (!match) {
    problems.push(`${where}: "${value}" is not a section reference (expected "<${FAMILIES.join('|')}>:<1-12>")`);
    return null;
  }
  const number = Number(match[2]);
  if (number < 1 || number > 12) {
    problems.push(`${where}: "${value}" is out of range — sections run from 1 to 12`);
    return null;
  }
  return { family: match[1] as Family, number };
}

export function refList(value: unknown, where: string, problems: string[]): SectionRef[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    problems.push(`${where}: expected a list of section references`);
    return [];
  }
  return value
    .map((entry, index) => parseSectionRef(entry, `${where}[${index}]`, problems))
    .filter((ref): ref is SectionRef => ref !== null);
}

export function parseInstructionLabels(raw: unknown, problems: string[]): string[] {
  if (!Array.isArray(raw)) {
    problems.push('instructionLabels: required, must be a list of guidance labels');
    return [];
  }
  return raw.filter((label): label is string => typeof label === 'string');
}

/**
 * `idField` is the tool's own word for a style's identifier — "schema" for
 * OpenSpec, "preset" for Spec Kit — so each mapping file reads in its own
 * vocabulary while sharing this parser.
 */
export function parseStyles(raw: unknown, idField: string, problems: string[]): Style[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    problems.push('styles: required, must list at least one style');
    return [];
  }

  const styles = raw.map((entry, index): Style => {
    const item = (entry ?? {}) as Record<string, unknown>;
    const where = `styles[${index}]`;

    if (item.features !== undefined && !Array.isArray(item.features)) {
      problems.push(`${where}.features: expected a list of feature names`);
    }
    const features = Array.isArray(item.features) ? item.features.map(String) : [];
    for (const feature of features) {
      if (!KNOWN_FEATURES.includes(feature)) {
        problems.push(`${where}.features: unknown feature "${feature}" (supported: ${KNOWN_FEATURES.join(', ')})`);
      }
    }

    return {
      name: requireString(item.name, `${where}.name`, problems),
      id: requireString(item[idField], `${where}.${idField}`, problems),
      description: requireString(item.description, `${where}.description`, problems),
      features,
    };
  });

  const ids = styles.map((style) => style.id).filter(Boolean);
  if (new Set(ids).size !== ids.length) {
    problems.push(`styles: every style needs its own ${idField} — they become sibling folders`);
  }

  return styles;
}

import {
  MappingError,
  readYaml,
  refList,
  requireString,
  type SectionRef,
} from './shared.js';

/** The only tokens GSD accepts; its config validation rejects anything else. */
export const TEMPLATE_TOKENS = ['phase_number', 'phase_name', 'phase_dir', 'base_branch', 'padded_phase'];

const TOKEN = /\{([a-z_]+)\}/g;

export type PrSection = {
  heading: string;
  enabled: boolean;
  /** `FILE.md ## Heading`, optionally chained with `||`. */
  source?: string;
  template?: string;
  fallback?: string;
  /** Bullets generated from these sections, used when there is no literal fallback. */
  checklist: SectionRef[];
  note: string;
};

export type GsdMapping = {
  bundle: string;
  sections: PrSection[];
};

export function unknownTokens(text: string): string[] {
  return [...text.matchAll(TOKEN)].map((match) => match[1]!).filter((token) => !TEMPLATE_TOKENS.includes(token));
}

export function loadGsdMapping(file: string): GsdMapping {
  const raw = readYaml(file);
  const problems: string[] = [];

  const bundle = requireString(raw.bundle, 'bundle', problems);

  const rawSections = Array.isArray(raw.sections) ? raw.sections : [];
  if (rawSections.length === 0) problems.push('sections: required, must list at least one PR section');

  const sections = rawSections.map((entry, index): PrSection => {
    const item = (entry ?? {}) as Record<string, unknown>;
    const where = `sections[${index}]`;

    const source = item.source === undefined ? undefined : requireString(item.source, `${where}.source`, problems);
    // A source is `FILE.md ## Heading`. Unquoted in YAML the " #" would start a
    // comment and silently truncate the value to the filename, so check it.
    if (source && !/\.md\s+##\s+\S/.test(source)) {
      problems.push(`${where}.source: "${source}" is not a "FILE.md ## Heading" reference — quote it in YAML`);
    }
    const template =
      item.template === undefined ? undefined : requireString(item.template, `${where}.template`, problems);
    const fallback =
      item.fallback === undefined ? undefined : requireString(item.fallback, `${where}.fallback`, problems);
    const checklist = refList(item.checklist, `${where}.checklist`, problems);

    if (template) {
      for (const token of unknownTokens(template)) {
        problems.push(`${where}.template: unknown token "{${token}}" (GSD allows ${TEMPLATE_TOKENS.join(', ')})`);
      }
    }

    // GSD requires at least one of source, template or fallback; a checklist
    // becomes the fallback, so it satisfies the same rule.
    if (!source && !template && !fallback && checklist.length === 0) {
      problems.push(`${where}: needs at least one of source, template, fallback or checklist`);
    }
    if (fallback && checklist.length > 0) {
      problems.push(`${where}: set either a literal fallback or a checklist, not both`);
    }

    // A quoted "false" is a string, and anything but `false` would switch the section on.
    if (item.enabled !== undefined && typeof item.enabled !== 'boolean') {
      problems.push(`${where}.enabled: expected true or false, got ${JSON.stringify(item.enabled)}`);
    }

    return {
      heading: requireString(item.heading, `${where}.heading`, problems),
      enabled: item.enabled !== false,
      ...(source === undefined ? {} : { source }),
      ...(template === undefined ? {} : { template }),
      ...(fallback === undefined ? {} : { fallback }),
      checklist,
      note: requireString(item.note, `${where}.note`, problems),
    };
  });

  const headings = sections.map((section) => section.heading).filter(Boolean);
  if (new Set(headings).size !== headings.length) problems.push('sections: every section needs its own heading');

  if (problems.length) throw new MappingError(file, problems);
  return { bundle, sections };
}

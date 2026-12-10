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

export const PLACEHOLDERS = ['structure', 'guidanceOnly'] as const;
export type Placeholder = (typeof PLACEHOLDERS)[number];
export const PLACEHOLDER_LINE = /^\{\{(structure|guidanceOnly)\}\}$/;

export type ArtifactPlan = {
  id: string;
  generates: string;
  description: string;
  /** Prompt text for the agent; placeholders mark where upstream guidance goes. */
  instruction: string;
  requires: string[];
  structure: SectionRef[];
  guidanceOnly: SectionRef[];
  fixedTemplate?: string;
};

export type ApplyPlan = {
  requires: string[];
  tracks?: string;
  instruction?: string;
};

export type OpenSpecMapping = {
  styles: Style[];
  instructionLabels: string[];
  artifacts: ArtifactPlan[];
  apply: ApplyPlan;
};

function checkPlaceholders(
  text: string,
  sections: Record<Placeholder, SectionRef[]>,
  where: string,
  problems: string[],
): void {
  const used = new Set<string>();

  for (const paragraph of text.split(/\n\s*\n/)) {
    let inParagraph = 0;
    for (const line of paragraph.split('\n')) {
      for (const [token, name] of line.matchAll(/\{\{([^}]*)\}\}/g)) {
        if (!(PLACEHOLDERS as readonly string[]).includes(name!)) {
          const supported = PLACEHOLDERS.map((placeholder) => `{{${placeholder}}}`).join(', ');
          problems.push(`${where}: unknown placeholder ${token} (supported: ${supported})`);
        } else if (line.trim() !== token) {
          problems.push(`${where}: ${token} must stand on a line of its own`);
        } else {
          used.add(name!);
          inParagraph += 1;
        }
      }
    }
    if (inParagraph > 1) problems.push(`${where}: each placeholder needs a paragraph of its own`);
  }

  for (const name of PLACEHOLDERS) {
    if (sections[name].length > 0 && !used.has(name)) {
      problems.push(`${where}: lists ${name} sections but has no {{${name}}} — their guidance would never reach the agent`);
    }
    if (sections[name].length === 0 && used.has(name)) {
      problems.push(`${where}: uses {{${name}}} but the artifact lists no ${name} sections`);
    }
  }
}

function parseApply(raw: unknown, baseDir: string, artifacts: ArtifactPlan[], problems: string[]): ApplyPlan {
  const item = (raw ?? {}) as Record<string, unknown>;

  const requires = Array.isArray(item.requires) ? item.requires.map(String) : [];
  if (requires.length === 0) problems.push('apply.requires: required, must list at least one artifact');
  const ids = new Set(artifacts.map((artifact) => artifact.id));
  for (const id of requires) {
    // `openspec schema validate` does not report this, so it has to fail here.
    if (!ids.has(id)) problems.push(`apply.requires: unknown artifact "${id}"`);
  }

  const tracks = item.tracks === undefined ? undefined : requireString(item.tracks, 'apply.tracks', problems);
  const instruction = readFragment(baseDir, item.instruction, 'apply.instruction', problems, false);

  return {
    requires,
    ...(tracks ? { tracks } : {}),
    ...(instruction === undefined ? {} : { instruction }),
  };
}

export function loadOpenSpecMapping(file: string): OpenSpecMapping {
  const raw = readYaml(file);
  const problems: string[] = [];
  const baseDir = dirname(file);

  const styles = parseStyles(raw.styles, 'schema', problems);
  const instructionLabels = parseInstructionLabels(raw.instructionLabels, problems);

  const rawArtifacts = Array.isArray(raw.artifacts) ? raw.artifacts : [];
  if (rawArtifacts.length === 0) problems.push('artifacts: required, must list at least one artifact');

  const artifacts = rawArtifacts.map((entry, index): ArtifactPlan => {
    const item = (entry ?? {}) as Record<string, unknown>;
    const where = `artifacts[${index}]`;

    const fixedTemplate = readFragment(baseDir, item.fixedTemplate, `${where}.fixedTemplate`, problems, false);
    const structure = refList(item.structure, `${where}.structure`, problems);
    const guidanceOnly = refList(item.guidanceOnly, `${where}.guidanceOnly`, problems);
    if (structure.length === 0 && fixedTemplate === undefined) {
      problems.push(`${where}: needs either "structure" sections or a "fixedTemplate"`);
    }

    const instruction = readFragment(baseDir, item.instruction, `${where}.instruction`, problems, true);
    if (instruction !== undefined) {
      checkPlaceholders(instruction, { structure, guidanceOnly }, `${where}.instruction`, problems);
    }

    return {
      id: requireString(item.id, `${where}.id`, problems),
      generates: requireString(item.generates, `${where}.generates`, problems),
      description: requireString(item.description, `${where}.description`, problems),
      instruction: instruction ?? '',
      requires: Array.isArray(item.requires) ? item.requires.map(String) : [],
      structure,
      guidanceOnly,
      ...(fixedTemplate === undefined ? {} : { fixedTemplate }),
    };
  });

  const artifactIds = artifacts.map((artifact) => artifact.id).filter(Boolean);
  if (new Set(artifactIds).size !== artifactIds.length) problems.push('artifacts: every artifact needs its own id');

  const apply = parseApply(raw.apply, baseDir, artifacts, problems);

  if (problems.length) throw new MappingError(file, problems);
  return { styles, instructionLabels, artifacts, apply };
}

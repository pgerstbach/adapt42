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

/** How Kiro decides when a steering file is loaded into the agent's context. */
export const INCLUSIONS = ['always', 'fileMatch', 'manual'] as const;
export type Inclusion = (typeof INCLUSIONS)[number];

export type SteeringPlan = {
  file: string;
  title: string;
  inclusion: Inclusion;
  fileMatchPattern?: string;
  intro: string;
  structure: SectionRef[];
  guidanceOnly: SectionRef[];
};

export type KiroMapping = {
  styles: Style[];
  instructionLabels: string[];
  plugin: {
    version: string;
    author: string;
    repository: string;
    license: string;
  };
  steering: SteeringPlan[];
};

/** Agent Plugins 1.0.0 constrains the plugin name. */
const PLUGIN_NAME = /^[a-z0-9](?:[a-z0-9]|-(?!-)|\.(?!\.))*[a-z0-9]$|^[a-z0-9]$/;

export function isValidPluginName(name: string): boolean {
  return name.length >= 1 && name.length <= 64 && PLUGIN_NAME.test(name);
}

export function loadKiroMapping(file: string): KiroMapping {
  const raw = readYaml(file);
  const problems: string[] = [];

  const styles = parseStyles(raw.styles, 'plugin', problems);
  for (const style of styles) {
    if (style.id && !isValidPluginName(style.id)) {
      problems.push(`styles: "${style.id}" is not a valid Agent Plugins name (lowercase, no leading/trailing separator)`);
    }
  }

  const instructionLabels = parseInstructionLabels(raw.instructionLabels, problems);

  const rawPlugin = (raw.plugin ?? {}) as Record<string, unknown>;
  const plugin = {
    version: requireString(rawPlugin.version, 'plugin.version', problems),
    author: requireString(rawPlugin.author, 'plugin.author', problems),
    repository: requireString(rawPlugin.repository, 'plugin.repository', problems),
    license: requireString(rawPlugin.license, 'plugin.license', problems),
  };

  const rawSteering = Array.isArray(raw.steering) ? raw.steering : [];
  if (rawSteering.length === 0) problems.push('steering: required, must list at least one steering file');

  const steering = rawSteering.map((entry, index): SteeringPlan => {
    const item = (entry ?? {}) as Record<string, unknown>;
    const where = `steering[${index}]`;

    const inclusion = requireEnum(item.inclusion, INCLUSIONS, `${where}.inclusion`, problems) ?? 'manual';
    const pattern = item.fileMatchPattern === undefined ? undefined : String(item.fileMatchPattern);
    if (inclusion === 'fileMatch' && !pattern) {
      problems.push(`${where}: inclusion "fileMatch" needs a fileMatchPattern, otherwise the file never loads`);
    }

    const structure = refList(item.structure, `${where}.structure`, problems);
    if (structure.length === 0) problems.push(`${where}: needs at least one section in "structure"`);

    return {
      file: requireString(item.file, `${where}.file`, problems),
      title: requireString(item.title, `${where}.title`, problems),
      inclusion,
      ...(pattern === undefined ? {} : { fileMatchPattern: pattern }),
      intro: requireString(item.intro, `${where}.intro`, problems),
      structure,
      guidanceOnly: refList(item.guidanceOnly, `${where}.guidanceOnly`, problems),
    };
  });

  const files = steering.map((plan) => plan.file).filter(Boolean);
  if (new Set(files).size !== files.length) problems.push('steering: every steering file needs its own filename');

  if (problems.length) throw new MappingError(file, problems);
  return { styles, instructionLabels, plugin, steering };
}

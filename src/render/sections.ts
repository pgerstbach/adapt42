import type { TemplateDoc, TemplateNode, TemplateSection } from '../core/model.js';
import type { SectionRef } from '../mapping/shared.js';

export type Docs = Record<string, TemplateDoc>;

/**
 * How much of the upstream help text a rendered heading carries.
 *
 *   none      structure only
 *   sentence  a one-line orientation hint, for tools that carry the full
 *             guidance in a separate channel (OpenSpec's `instruction`)
 *   full      everything, as HTML comments, for tools whose template is the
 *             only channel and that strip comments from the finished document
 *   prose     everything, as visible text, for tools where the output is an
 *             instruction document rather than a template to fill in
 */
export type GuidanceMode = 'none' | 'sentence' | 'full' | 'prose';

export type SectionRenderOptions = {
  guidance: GuidanceMode;
  labels: string[];
  /** Shifts headings deeper, for tools that nest sections under their own heading. */
  levelOffset?: number;
};

const HINT_LABELS = ['Contents', 'Content'];

export function lookupSection(docs: Docs, ref: SectionRef): TemplateSection {
  const doc = docs[ref.family];
  if (!doc) throw new Error(`No core model loaded for ${ref.family}`);
  const section = doc.sections.find((candidate) => candidate.number === ref.number);
  if (!section) throw new Error(`${ref.family} has no section ${ref.number}`);
  return section;
}

/**
 * A block with no `.Label` (upstream writes some guidance directly under
 * `ifdef::...help[]` without a block title, e.g. arc42 §5's "Whitebox Overall
 * System") has no category to filter by, so it always passes — dropping it
 * would silently discard real instructional text that has nowhere else to go.
 */
function matchesLabel(block: { label: string | null }, labels: string[]): boolean {
  return block.label === null || labels.includes(block.label);
}

export function guidanceText(node: TemplateNode, labels: string[]): string[] {
  return node.guidance.filter((block) => matchesLabel(block, labels)).flatMap((block) => block.markdown);
}

/** A Markdown table's `| --- | --- |` delimiter row: only pipes, dashes and whitespace. */
const TABLE_DELIMITER_ROW = /^\s*\|[\s|-]*\|\s*$/;

/**
 * HTML comments cannot contain `--`, which upstream uses as an em dash. Table
 * delimiter rows are exempt: replacing their `---` would turn a valid Markdown
 * table into a broken one once the comment is copied out.
 */
export function comment(text: string): string {
  const safe = text
    .split('\n')
    .map((line) => (TABLE_DELIMITER_ROW.test(line) ? line : line.replace(/--+/g, '–')))
    .join('\n');
  return safe.includes('\n') ? `<!--\n${safe}\n-->` : `<!-- ${safe} -->`;
}

/** arc42 numbers a section `5.` but its subsections `5.1`, without a trailing dot. */
export function headingLabel(numbering: string): string {
  return numbering.includes('.') ? numbering : `${numbering}.`;
}

export function firstSentence(text: string): string | null {
  const paragraph = text.split('\n').find((line) => line.trim() && !line.trim().startsWith('!['));
  if (!paragraph) return null;
  const sentence = paragraph.trim().split(/(?<=[.!?])\s+(?=[A-Z])/)[0]!.trim();
  return sentence.length > 220 ? `${sentence.slice(0, 217)}...` : sentence;
}

function guidanceComment(node: TemplateNode, options: SectionRenderOptions): string | null {
  if (options.guidance === 'none') return null;

  if (options.guidance === 'sentence') {
    const hint = guidanceText(node, HINT_LABELS)[0];
    const sentence = hint ? firstSentence(hint) : null;
    return sentence ? comment(sentence) : null;
  }

  const blocks = node.guidance.filter((block) => matchesLabel(block, options.labels));
  if (blocks.length === 0) return null;

  if (options.guidance === 'prose') {
    return blocks
      .map((block) => (block.label ? `**${block.label}:** ${block.markdown.join('\n\n')}` : block.markdown.join('\n\n')))
      .join('\n\n');
  }
  return comment(
    blocks.map((block) => (block.label ? `${block.label}: ${block.markdown.join('\n\n')}` : block.markdown.join('\n\n'))).join('\n\n'),
  );
}

export function renderSectionTree(
  node: TemplateNode,
  numbering: string,
  options: SectionRenderOptions,
  out: string[],
): void {
  out.push(`${'#'.repeat(node.level + (options.levelOffset ?? 0))} ${headingLabel(numbering)} ${node.title}`);

  const hint = guidanceComment(node, options);
  if (hint) out.push(hint);
  for (const body of node.body) out.push(body);

  node.children.forEach((child, index) =>
    renderSectionTree(child, `${numbering}.${index + 1}`, options, out),
  );
}

export function renderSections(refs: SectionRef[], docs: Docs, options: SectionRenderOptions): string[] {
  const out: string[] = [];
  for (const ref of refs) {
    const section = lookupSection(docs, ref);
    renderSectionTree(section, String(section.number), options, out);
  }
  return out;
}

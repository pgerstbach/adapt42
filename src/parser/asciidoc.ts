import type { GuidanceBlock, ImageRef, TemplateNode, TemplateSection } from '../core/model.js';
import { convertInline, toMarkdown } from './inline.js';
import { hasHeaderOption, parseColumnCount, renderTable } from './table.js';

export type ParseOptions = {
  /** `arc42help` or `req42help` — the conditional wrapping upstream guidance. */
  helpAttribute: string;
  sourceFile: string;
  /** Optional pinned upstream image directory. */
  imageBaseUrl?: string;
};

const HEADING = /^(={2,6})[ \t]+(.*)$/;
const ANCHOR = /^\[\[([^\]]+)]]$/;
const BLOCK_ATTR = /^\[[^\]]*]$/;
const SIDEBAR = /^\*{4,}\s*$/;
const IFDEF = /^ifdef::([A-Za-z0-9_-]+)\[]$/;
const ENDIF = /^endif::[A-Za-z0-9_-]*\[]$/;
/** `ifndef::name[content]`: self-contained, so it can be skipped as one line. */
const SINGLE_LINE_IFNDEF = /^ifndef::[^[]*\[.+]$/;
/** Any conditional that is left once the two supported forms are handled. */
const OTHER_CONDITIONAL = /^(ifdef|ifndef|ifeval)::/;
const BLOCK_COMMENT = /^\/{4,}$/;
const ATTRIBUTE_ENTRY = /^:[A-Za-z0-9_-]+:/;
const COMMENT = /^\/\//;
const BLOCK_LABEL = /^\.([A-Za-z][A-Za-z0-9 /()&,'-]*)$/;
const BLOCK_IMAGE = /^image::([^\s[\]]+)\[([^\]]*)]$/;
const TABLE_DELIM = /^\|===\s*$/;
const FILENAME = /^(\d+)_(.+)\.adoc$/;

export function slug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[<>]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export class ParseError extends Error {
  constructor(file: string, message: string) {
    super(`${file}: ${message}`);
    this.name = 'ParseError';
  }
}

export function parseSection(source: string, opts: ParseOptions): TemplateSection {
  const match = FILENAME.exec(opts.sourceFile);
  if (!match) throw new ParseError(opts.sourceFile, 'filename must look like `01_name.adoc`');
  const number = Number(match[1]);
  const fileId = slug(match[2]!);

  let root: TemplateSection | null = null;
  let stack: TemplateNode[] = [];
  let inHelp = false;
  let inConditional = false;
  let pendingAnchor: string | null = null;
  let pendingBlockAttribute: string | null = null;
  let tableLines: string[] | null = null;
  let label: string | null = null;
  let buffer: string[] = [];

  const current = (): TemplateNode | null => stack[stack.length - 1] ?? null;

  const appendGuidance = (node: TemplateNode, markdown: string | null, image: ImageRef | null): void => {
    const last = node.guidance[node.guidance.length - 1];
    const block: GuidanceBlock =
      last && last.label === label ? last : { label, markdown: [], images: [] };
    if (block !== last) node.guidance.push(block);
    if (markdown) block.markdown.push(markdown);
    if (image) block.images.push(image);
  };

  const push = (markdown: string, image: ImageRef | null = null): void => {
    const node = current();
    if (!node) return;
    if (inHelp) appendGuidance(node, markdown, image);
    else node.body.push(markdown);
  };

  const flush = (): void => {
    const markdown = toMarkdown(buffer);
    buffer = [];
    if (markdown) push(markdown);
  };

  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trimEnd();

    // Constructs upstream does not use today. Guessing at them would put text in
    // the wrong place or lose it without a trace, so an update has to fail here.
    if (BLOCK_COMMENT.test(line)) throw new ParseError(opts.sourceFile, 'block comments (////) are not supported');

    if (tableLines) {
      if (line.trim() && !line.trimStart().startsWith('|') && !COMMENT.test(line)) {
        throw new ParseError(opts.sourceFile, `unsupported table line "${line.trim()}" — every line must start with "|"`);
      }
      if (TABLE_DELIM.test(line)) {
        const table = renderTable(
          tableLines,
          parseColumnCount(pendingBlockAttribute),
          hasHeaderOption(pendingBlockAttribute),
        );
        tableLines = null;
        pendingBlockAttribute = null;
        if (table) push(table);
      } else {
        tableLines.push(line);
      }
      continue;
    }

    if (TABLE_DELIM.test(line)) {
      flush();
      tableLines = [];
      continue;
    }

    if (COMMENT.test(line) || ATTRIBUTE_ENTRY.test(line) || SINGLE_LINE_IFNDEF.test(line)) continue;

    const ifdef = IFDEF.exec(line);
    if (ifdef) {
      if (inConditional) throw new ParseError(opts.sourceFile, `nested conditional "${line}" is not supported`);
      inConditional = true;
      flush();
      if (ifdef[1] === opts.helpAttribute) {
        inHelp = true;
        label = null;
      }
      continue;
    }

    if (OTHER_CONDITIONAL.test(line)) {
      throw new ParseError(opts.sourceFile, `unsupported conditional "${line}"`);
    }

    if (ENDIF.test(line)) {
      flush();
      inConditional = false;
      inHelp = false;
      label = null;
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      flush();
      label = null;
      const level = heading[1]!.length;
      const title = convertInline(heading[2]!.trim());
      const node: TemplateNode = {
        level,
        id: level === 2 ? fileId : slug(title),
        title,
        anchor: pendingAnchor,
        guidance: [],
        body: [],
        children: [],
      };
      pendingAnchor = null;

      if (level === 2) {
        if (root) throw new ParseError(opts.sourceFile, 'expected exactly one level-2 heading');
        root = { ...node, number, sourceFile: opts.sourceFile };
        stack = [root];
        continue;
      }

      if (!root) throw new ParseError(opts.sourceFile, `heading "${title}" appears before the section heading`);
      while (stack.length > 1 && stack[stack.length - 1]!.level >= level) stack.pop();
      stack[stack.length - 1]!.children.push(node);
      stack.push(node);
      continue;
    }

    const anchor = ANCHOR.exec(line);
    if (anchor) {
      flush();
      pendingAnchor = anchor[1]!;
      continue;
    }

    const image = BLOCK_IMAGE.exec(line);
    if (image) {
      flush();
      const imagePath = opts.imageBaseUrl ? `${opts.imageBaseUrl}/${image[1]}` : image[1]!;
      const ref: ImageRef = { path: imagePath, alt: image[2]!.replace(/^"|"$/g, '') || null };
      push(`![${ref.alt ?? ''}](${ref.path})`, ref);
      continue;
    }

    if (BLOCK_ATTR.test(line)) {
      flush();
      pendingBlockAttribute = line;
      continue;
    }

    if (SIDEBAR.test(line)) {
      flush();
      continue;
    }

    const blockLabel = BLOCK_LABEL.exec(line);
    if (blockLabel) {
      flush();
      label = blockLabel[1]!.trim();
      continue;
    }

    if (line.trim() === '') {
      flush();
      continue;
    }

    buffer.push(line);
  }

  flush();

  if (tableLines) throw new ParseError(opts.sourceFile, 'unclosed table block');
  if (inHelp) throw new ParseError(opts.sourceFile, `unclosed ifdef::${opts.helpAttribute}[]`);
  if (!root) throw new ParseError(opts.sourceFile, 'no level-2 section heading found');
  return root;
}

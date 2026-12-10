/**
 * AsciiDoc -> Markdown conversion for inline and list syntax.
 *
 * All four target tools consume Markdown, so the core model normalises to
 * Markdown once here rather than repeating this in every adapter renderer.
 */

export function convertInline(text: string): string {
  let out = text;

  out = out.replace(/(?:link:)?((?:https?|mailto):[^\s[\]]+)\[([^\]]*)\]/g, (_m, url: string, label: string) =>
    label.trim() ? `[${label}](${url})` : url,
  );

  out = out.replace(/<<[^,>]+,\s*([^>]+)>>/g, '$1');
  out = out.replace(/<<([^,>]+)>>/g, '$1');

  out = out.replace(/image:([^\s[\]]+)\[([^\]]*)\]/g, (_m, path: string, alt: string) => `![${alt}](${path})`);

  out = out.replace(/(?<![\w*`])\*(?!\s)([^*\n`]+?)(?<!\s)\*(?![\w*])/g, '**$1**');
  out = out.replace(/(?<![\w_`])_(?!\s)([^_\n`]+?)(?<!\s)_(?![\w_])/g, '*$1*');

  return out;
}

function convertLine(line: string): string {
  let out = line;
  out = out.replace(/^(\s*)([A-Za-z][^:]*)::\s*$/, (_m, indent: string, term: string) => `${indent}**${term.trim()}**`);
  out = out.replace(
    /^\s*(\*{1,5})\s+/,
    (_m, marker: string) => `${'  '.repeat(marker.length - 1)}- `,
  );
  out = out.replace(
    /^\s*(\.{1,5})\s+/,
    // A child of "1. " needs three spaces; with two, Markdown reads it as a sibling.
    (_m, marker: string) => `${'   '.repeat(marker.length - 1)}1. `,
  );
  return convertInline(out);
}

export function toMarkdown(lines: string[]): string {
  const out = lines.map(convertLine).join('\n').trimEnd().replace(/^\n+/, '');
  // A block can open with a nested item, after a blank line below its parent.
  // Trimming its indentation would move it up a level and nest its siblings under it.
  return /^ {2,}(?:-|1\.) /.test(out) ? out : out.trimStart();
}

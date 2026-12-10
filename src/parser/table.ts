import { convertInline } from './inline.js';

/**
 * Upstream tables are a narrow subset: a `|===` block of pipe-delimited cells,
 * usually preceded by a `[cols="..."]` attribute. Cells may sit several to a
 * line or one per line, so cells are collected in document order and chunked
 * by the declared column count.
 */

const COLS_ATTR = /\bcols="([^"]*)"/;
const HAS_HEADER_OPTION = /\boptions="[^"]*\bheader\b[^"]*"/;

export function parseColumnCount(blockAttribute: string | null): number | null {
  if (!blockAttribute) return null;
  const match = COLS_ATTR.exec(blockAttribute);
  if (!match) return null;
  const count = match[1]!
    .split(',')
    .map((spec) => spec.trim())
    .filter((spec) => spec.length > 0).length;
  return count > 0 ? count : null;
}

function cellsIn(line: string): string[] {
  if (!line.trimStart().startsWith('|')) return [];
  return line.trimStart().slice(1).split('|').map((cell) => cell.trim());
}

export function hasHeaderOption(blockAttribute: string | null): boolean {
  return blockAttribute !== null && HAS_HEADER_OPTION.test(blockAttribute);
}

export function renderTable(lines: string[], declaredColumns: number | null, hasHeader: boolean): string | null {
  const cells: string[] = [];
  for (const line of lines) cells.push(...cellsIn(line));
  if (cells.length === 0) return null;

  const columns = declaredColumns ?? cellsIn(lines.find((line) => cellsIn(line).length > 0) ?? '').length;
  if (columns < 1) return null;

  const rows: string[][] = [];
  for (let index = 0; index < cells.length; index += columns) {
    const row = cells.slice(index, index + columns);
    while (row.length < columns) row.push('');
    rows.push(row.map((cell) => convertInline(cell).replace(/\|/g, '\\|')));
  }

  // Markdown tables always need a header row. Without AsciiDoc's `options="header"`,
  // no row is actually a header, so a blank one is emitted rather than mislabelling
  // the first data row.
  const [header, body] = hasHeader ? [rows[0]!, rows.slice(1)] : [rows[0]!.map(() => ''), rows];
  return [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...body.map((row) => `| ${row.join(' | ')} |`),
  ].join('\n');
}

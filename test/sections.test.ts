import { describe, expect, it } from 'vitest';
import { comment } from '../src/render/sections.js';

describe('comment', () => {
  it('replaces -- with an em dash, since HTML comments cannot contain --', () => {
    expect(comment('before -- after')).toBe('<!-- before – after -->');
  });

  it('leaves a Markdown table delimiter row intact', () => {
    const text = ['| **Name** | **Responsibility** |', '| --- | --- |', '| <black box 1> | <Text> |'].join('\n');

    expect(comment(text)).toBe(`<!--\n${text}\n-->`);
  });
});

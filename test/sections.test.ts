import { describe, expect, it } from 'vitest';
import type { TemplateNode } from '../src/core/model.js';
import { collectGuidance, comment, firstSentence, renderSectionTree } from '../src/render/sections.js';

describe('comment', () => {
  it('replaces -- with an em dash, since HTML comments cannot contain --', () => {
    expect(comment('before -- after')).toBe('<!-- before – after -->');
  });

  it('leaves a Markdown table delimiter row intact', () => {
    const text = ['| **Name** | **Responsibility** |', '| --- | --- |', '| <black box 1> | <Text> |'].join('\n');

    expect(comment(text)).toBe(`<!--\n${text}\n-->`);
  });
});

const node = (title: string, markdown: string[], children: TemplateNode[] = []): TemplateNode => ({
  level: 2,
  id: title,
  title,
  anchor: null,
  guidance: [{ label: 'Form', markdown, images: [] }],
  body: [],
  children,
});

describe('collectGuidance', () => {
  it('includes subsections, numbered under their parent', () => {
    const tree = node('Quality', ['parent'], [node('Overview', ['first']), node('Scenarios', ['second'])]);

    expect(collectGuidance(tree, '10', ['Form']).map((entry) => [entry.numbering, entry.texts])).toEqual([
      ['10', ['parent']],
      ['10.1', ['first']],
      ['10.2', ['second']],
    ]);
  });
});

describe('firstSentence', () => {
  it('reads a sentence that upstream wraps over several lines', () => {
    expect(firstSentence('It delimits your system from its partners\n(neighbouring systems). More follows.')).toBe(
      'It delimits your system from its partners (neighbouring systems).',
    );
  });

  it('appends the list to a sentence that only introduces it', () => {
    expect(firstSentence('The view describes:\n\n1. the infrastructure and\n\n2. the mapping.\n\nMore.')).toBe(
      'The view describes: the infrastructure; the mapping',
    );
    expect(firstSentence('Describe:\n\n- distribution of\nthe system\n- justification\n\nMore.')).toBe(
      'Describe: distribution of the system; justification',
    );
  });
});

describe('labelled guidance', () => {
  const render = (markdown: string) => {
    const out: string[] = [];
    renderSectionTree(node('T', [markdown]), '1', { guidance: 'prose', labels: ['Form'] }, out);
    return out[1];
  };

  it('starts a list on a line of its own', () => {
    expect(render('- one\n- two')).toBe('**Form:**\n\n- one\n- two');
  });

  it('keeps ordinary text on the label line', () => {
    expect(render('Plain text.')).toBe('**Form:** Plain text.');
  });
});

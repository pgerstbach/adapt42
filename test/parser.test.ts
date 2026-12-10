import { describe, expect, it } from 'vitest';
import { parseSection, slug } from '../src/parser/asciidoc.js';
import { convertInline, toMarkdown } from '../src/parser/inline.js';

const parse = (source: string, file = '01_example.adoc') =>
  parseSection(source, { helpAttribute: 'arc42help', sourceFile: file });

describe('convertInline', () => {
  it('turns AsciiDoc link macros into Markdown links', () => {
    expect(convertInline('See https://docs.arc42.org/section-1/[Introduction] in the docs.')).toBe(
      'See [Introduction](https://docs.arc42.org/section-1/) in the docs.',
    );
  });

  it('keeps a bare URL when the macro has no label', () => {
    expect(convertInline('https://arc42.org[]')).toBe('https://arc42.org');
  });

  it('converts emphasis to Markdown conventions', () => {
    expect(convertInline('*strong* and _emphasis_')).toBe('**strong** and *emphasis*');
  });

  it('leaves snake_case identifiers alone', () => {
    expect(convertInline('the file_name_here stays')).toBe('the file_name_here stays');
  });

  it('resolves cross references to their label', () => {
    expect(convertInline('see <<section-glossary,the glossary>>')).toBe('see the glossary');
  });
});

describe('toMarkdown', () => {
  it('converts bullet and numbered lists, including nesting', () => {
    expect(toMarkdown(['* one', '** nested', '. first'])).toBe('- one\n  - nested\n1. first');
  });

  it('indents nested ordered items far enough to nest under "1. "', () => {
    expect(toMarkdown(['. parent', '.. child', '... grandchild'])).toBe('1. parent\n   1. child\n      1. grandchild');
    expect(toMarkdown(['.. child', '.. sibling'])).toBe('   1. child\n   1. sibling');
  });

  it('takes the nesting level from the marker, not from the source indentation', () => {
    expect(toMarkdown([' * one', ' * two'])).toBe('- one\n- two');
    expect(toMarkdown(['   ** one', '   ** two'])).toBe('  - one\n  - two');
  });
});

describe('parseSection', () => {
  it('separates guidance from skeleton body', () => {
    const section = parse(
      [
        '[[section-business-goals]]',
        '== Business Goals',
        '',
        'ifdef::arc42help[]',
        '[role="arc42help"]',
        '****',
        '.Content',
        'The business objectives of your product.',
        '',
        '.Motivation',
        'Goals must be agreed upon.',
        '****',
        'endif::arc42help[]',
        '',
        'Goal definitions according to PAM:',
      ].join('\n'),
    );

    expect(section.number).toBe(1);
    expect(section.title).toBe('Business Goals');
    expect(section.anchor).toBe('section-business-goals');
    expect(section.guidance).toEqual([
      { label: 'Content', markdown: ['The business objectives of your product.'], images: [] },
      { label: 'Motivation', markdown: ['Goals must be agreed upon.'], images: [] },
    ]);
    expect(section.body).toEqual(['Goal definitions according to PAM:']);
  });

  it('derives the section id from the filename, not the title', () => {
    const section = parse('== Einführung und Ziele', '01_introduction_and_goals.adoc');
    expect(section.id).toBe('introduction-and-goals');
    expect(section.title).toBe('Einführung und Ziele');
  });

  it('nests subsections by heading depth', () => {
    const section = parse(
      ['== Section', '=== Sub A', '==== Deep', '=== Sub B'].join('\n'),
    );

    expect(section.children.map((child) => child.title)).toEqual(['Sub A', 'Sub B']);
    expect(section.children[0]?.children.map((child) => child.title)).toEqual(['Deep']);
    expect(section.children[0]?.id).toBe('sub-a');
  });

  it('attaches guidance to the subsection it belongs to', () => {
    const section = parse(
      [
        '== Section',
        '=== Quality Goals',
        'ifdef::arc42help[]',
        '****',
        '.Contents',
        'The top three quality goals.',
        '****',
        'endif::arc42help[]',
      ].join('\n'),
    );

    expect(section.guidance).toEqual([]);
    expect(section.children[0]?.guidance[0]?.markdown).toEqual(['The top three quality goals.']);
  });

  it('resolves images against a pinned upstream image directory', () => {
    const section = parseSection('== Section\nifdef::arc42help[]\nimage::diagram.png["Example"]\nendif::arc42help[]', {
      helpAttribute: 'arc42help', sourceFile: '01_example.adoc', imageBaseUrl: 'https://example.test/commit/EN/images',
    });
    expect(section.guidance[0]?.markdown).toContain('![Example](https://example.test/commit/EN/images/diagram.png)');
  });

  it('records block images inside guidance', () => {
    const section = parse(
      [
        '== Section',
        'ifdef::arc42help[]',
        '****',
        '.Contents',
        'image::01_2_iso-25010-topics-EN.drawio.png["Categories of Quality Requirements"]',
        '****',
        'endif::arc42help[]',
      ].join('\n'),
    );

    expect(section.guidance[0]?.images).toEqual([
      { path: '01_2_iso-25010-topics-EN.drawio.png', alt: 'Categories of Quality Requirements' },
    ]);
  });

  it('ignores conditionals for other help attributes', () => {
    const section = parse(
      ['== Section', 'ifdef::req42help[]', 'Not our guidance.', 'endif::req42help[]'].join('\n'),
    );

    expect(section.guidance).toEqual([]);
    expect(section.body).toEqual(['Not our guidance.']);
  });

  it('skips comments, attribute entries and inline ifndef', () => {
    const section = parse(
      [
        'ifndef::imagesdir[:imagesdir: ../images]',
        ':toc: left',
        '== Section',
        '// a comment',
        'Real content.',
      ].join('\n'),
    );

    expect(section.body).toEqual(['Real content.']);
  });

  it.each([
    ['a nested conditional', ['ifdef::arc42help[]', 'ifdef::other[]', 'endif::[]', 'endif::arc42help[]'], /nested conditional/],
    ['a block ifndef', ['ifndef::other[]', 'text', 'endif::[]'], /unsupported conditional/],
    ['ifeval', ['ifeval::[1 > 0]', 'text', 'endif::[]'], /unsupported conditional/],
    [
      'a compound ifdef',
      ['ifdef::arc42help[]', 'ifdef::arc42help,other[]', 'endif::[]', 'endif::arc42help[]'],
      /unsupported conditional/,
    ],
    ['a single-line ifdef', ['ifdef::other[some text]'], /unsupported conditional/],
    ['a block comment', ['////', 'hidden', '////'], /block comments/],
    ['a table cell spanning lines', ['|===', '|a |first', 'continued', '|==='], /unsupported table line/],
  ])('rejects %s rather than misreading it', (_name, lines, message) => {
    expect(() => parse(['== Section', ...lines].join('\n'))).toThrow(message);
  });

  it('throws on an unclosed help conditional', () => {
    expect(() => parse(['== Section', 'ifdef::arc42help[]', 'dangling'].join('\n'))).toThrow(/unclosed/);
  });

  it('throws when the filename is not an upstream section file', () => {
    expect(() => parse('== Section', 'about-arc42.adoc')).toThrow(/filename/);
  });

  it('throws when a file has no section heading', () => {
    expect(() => parse('just text')).toThrow(/no level-2 section heading/);
  });
});

describe('tables', () => {
  it('renders a one-row-per-line table as Markdown', () => {
    const section = parse(
      [
        '== Section',
        '[cols="1,2" options="header"]',
        '|===',
        '| **Name** | **Responsibility**',
        '| _<black box 1>_ | _<Text>_',
        '|===',
      ].join('\n'),
    );

    expect(section.body).toEqual([
      ['| **Name** | **Responsibility** |', '| --- | --- |', '| *<black box 1>* | *<Text>* |'].join('\n'),
    ]);
  });

  it('reassembles a table whose cells sit one per line', () => {
    const section = parse(
      [
        '== Section',
        '[cols="e,2e" options="header"]',
        '|===',
        '|Term |Definition',
        '',
        '|<Term-1>',
        '|<definition-1>',
        '|===',
      ].join('\n'),
    );

    expect(section.body).toEqual([
      ['| Term | Definition |', '| --- | --- |', '| <Term-1> | <definition-1> |'].join('\n'),
    ]);
  });

  it('falls back to the first row width when no cols attribute is given', () => {
    const section = parse(
      [
        '== Section',
        '[options="header"]',
        '|===',
        '|Role|Contact|Expectations',
        '| _<Role-1>_ | _<Contact-1>_ | _<Expectation-1>_',
        '|===',
      ].join('\n'),
    );

    expect(section.body[0]?.split('\n')[0]).toBe('| Role | Contact | Expectations |');
    expect(section.body[0]?.split('\n')).toHaveLength(3);
  });

  it('does not mislabel the first data row as a header when options="header" is absent', () => {
    const section = parse(
      ['== Section', '[cols="1,2"]', '|===', '|Role|Contact', '|<Role-1>|<Contact-1>', '|==='].join('\n'),
    );

    expect(section.body).toEqual([
      ['|  |  |', '| --- | --- |', '| Role | Contact |', '| <Role-1> | <Contact-1> |'].join('\n'),
    ]);
  });

  it('pads a ragged trailing row rather than shifting the table', () => {
    const section = parse(
      ['== Section', '[cols="1,2,2" options="header"]', '|===', '|A |B |C', '|x |y |z', '|  |  |  |', '|==='].join('\n'),
    );

    const rows = section.body[0]!.split('\n');
    expect(rows).toHaveLength(5);
    expect(rows.every((row) => row.split('|').length === 5)).toBe(true);
  });

  it('throws on an unclosed table', () => {
    expect(() => parse(['== Section', '|===', '|A |B'].join('\n'))).toThrow(/unclosed table/);
  });
});

describe('slug', () => {
  it('strips placeholder angle brackets', () => {
    expect(slug('<Building Block 1>')).toBe('building-block-1');
  });
});

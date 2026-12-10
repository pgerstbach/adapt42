export type Family = 'arc42' | 'req42';

export type ImageRef = {
  path: string;
  alt: string | null;
};

/**
 * A labelled chunk of upstream guidance. Upstream groups help text under
 * AsciiDoc block titles (`.Contents`, `.Motivation`, `.Form`,
 * `.Further Information`, ...). Keeping the label lets an adapter use only the
 * parts it wants — e.g. `Contents` as the agent instruction while dropping
 * `Further Information`, which is only links back to the upstream docs site.
 */
export type GuidanceBlock = {
  label: string | null;
  markdown: string[];
  images: ImageRef[];
};

export type TemplateNode = {
  /** Heading depth as authored upstream: 2 = section, 3/4 = nested. */
  level: number;
  id: string;
  title: string;
  anchor: string | null;
  guidance: GuidanceBlock[];
  /** Skeleton content the template ships outside the help blocks. */
  body: string[];
  children: TemplateNode[];
};

export type TemplateSection = TemplateNode & {
  /** Canonical upstream ordinal, 1-12, taken from the source filename. */
  number: number;
  sourceFile: string;
};

export type TemplateDoc = {
  family: Family;
  language: string;
  upstream: {
    repo: string;
    ref: string;
    refDate: string;
  };
  license: string;
  attribution: string;
  sections: TemplateSection[];
};

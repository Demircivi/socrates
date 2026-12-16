/** The text under one heading. */
export interface Section {
  /** Heading path, e.g. "Install > Network"; empty before the first heading. */
  readonly heading: string;
  readonly text: string;
}

interface Heading {
  readonly level: number;
  readonly title: string;
}

/** Splits markdown at its headings; a heading without text gives no section. */
export function splitSections(markdown: string): Section[] {
  const sections: Section[] = [];
  let path: Heading[] = [];
  let lines: string[] = [];

  function closeSection(): void {
    const text = lines.join("\n").trim();
    if (text) {
      const heading = path.map(({ title }) => title).join(" > ");
      sections.push({ heading, text });
    }
    lines = [];
  }

  for (const line of markdown.split("\n")) {
    const heading = tryParseHeading(line);
    if (heading) {
      closeSection();
      const parents = path.filter(({ level }) => level < heading.level);
      path = [...parents, heading];
    } else {
      lines.push(line);
    }
  }
  closeSection();
  return sections;
}

/** "## Products" is level 2, "Products"; undefined when the line is no heading. */
function tryParseHeading(line: string): Heading | undefined {
  const match = /^(?<marks>#{1,6}) (?<title>.+)$/.exec(line);
  if (!match?.groups) {
    return undefined;
  }
  const { marks = "", title = "" } = match.groups;
  return { level: marks.length, title: title.trim() };
}

export interface Block {
  text: string;
  size: number;
  /** Space above the block, ignored at the top of a page. */
  gap: number;
}

export interface Line {
  text: string;
  size: number;
  y: number;
}

/** What goes into a shared story: only the title, sentences and questions. No group, class or child data. */
export function storyBlocks(
  story: { title: string; sentences: string[]; questions: string[] },
  questionsHeading: string,
): Block[] {
  return [
    { text: story.title, size: 72, gap: 0 },
    ...story.sentences.map((text, i) => ({ text, size: 56, gap: i ? 0 : 48 })),
    ...(story.questions.length ? [{ text: questionsHeading, size: 48, gap: 72 }] : []),
    ...story.questions.map((q, i) => ({ text: `${i + 1}. ${q}`, size: 46, gap: 8 })),
  ];
}

/** Word-wraps blocks and splits them into pages. */
export function layout(
  blocks: Block[],
  measure: (text: string, size: number) => number,
  width: number,
  height: number,
): Line[][] {
  const pages: Line[][] = [[]];
  let y = 0;
  for (const { text, size, gap } of blocks) {
    const lines: string[] = [];
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const last = lines.at(-1);
      if (last !== undefined && measure(`${last} ${word}`, size) <= width) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    if (y > 0) y += gap;
    // Telugu vowel signs and vattulu need tall lines.
    const step = Math.round(size * 1.8);
    for (const line of lines) {
      if (y > 0 && y + step > height) {
        pages.push([]);
        y = 0;
      }
      pages[pages.length - 1].push({ text: line, size, y });
      y += step;
    }
  }
  return pages;
}

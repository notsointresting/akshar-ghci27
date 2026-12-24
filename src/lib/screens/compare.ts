import { PRESETS, checkStory, learnedAtStep, type WordCheck } from "../engine";

export interface SavedOutput {
  /** Model that wrote it and the date it was saved, shown on screen. */
  model: string;
  date: string;
  title: string;
  sentences: string[];
}

export interface Comparison {
  id: string;
  orderId: string;
  step: number;
  theme: string;
  plain: SavedOutput;
  /** swapped: words the checker replaced from the word list after the model's rounds failed. */
  checked: SavedOutput & { rounds: number; swapped?: number };
}

export interface Scored {
  lines: WordCheck[][];
  readable: number;
  total: number;
}

/** Scored here, never stored, and without sight words, the same way the Review screen judges a story. */
export function scoreOutput(output: SavedOutput, orderId: string, step: number): Scored {
  const order = PRESETS[orderId];
  if (!order) throw new Error(`unknown order ${orderId}`);
  const learned = learnedAtStep(order, step);
  const lines = [output.title, ...output.sentences].map((line) => checkStory([line], learned).words);
  const words = lines.flat();
  return { lines, readable: words.filter((w) => w.ok).length, total: words.length };
}

/** Whole percent, rounded down so 100% only ever means every word. */
export const percent = ({ readable, total }: { readable: number; total: number }) =>
  total ? Math.floor((readable / total) * 100) : 0;

export function compare(items: readonly Comparison[]) {
  const rows = items.map((item) => ({
    item,
    plain: scoreOutput(item.plain, item.orderId, item.step),
    checked: scoreOutput(item.checked, item.orderId, item.step),
  }));
  const sum = (key: "plain" | "checked") =>
    rows.reduce((t, r) => ({ readable: t.readable + r[key].readable, total: t.total + r[key].total }), { readable: 0, total: 0 });
  return { rows, plain: sum("plain"), checked: sum("checked") };
}

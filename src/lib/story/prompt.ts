import { TEACHER_PROMPT } from "./teacher-prompt";
import type { ModelPrompt, StoryRequest } from "./types";

/** Safety and content rules. Kept in one place so the Dec 20 bake-off tests the same text. */
export const SAFETY_RULES = [
  "Audience: Telugu-medium children aged 6 to 8 in Class 1 to 3.",
  "Content must be safe, kind and simple: family, animals, school, food, village life, festivals.",
  "No violence, fear, death, weapons, romance, politics, religion-versus-religion, caste, or body shaming.",
  "Never use the name of a real child, teacher, school or place. Use common made-up names only if the word bank has them.",
  "No English words, no digits, no emoji, no punctuation other than the Telugu full stop or a plain '.'.",
].join("\n");

export const SYSTEM_PROMPT = [
  TEACHER_PROMPT,
  "For this app the letter limit and the JSON shape below override anything above, and no moral is returned.",
  "You write decodable reading practice for early readers of Telugu.",
  "A decodable story uses ONLY letters and signs the child has already been taught.",
  "Every single word must be built only from the allowed letters and signs. A word with any other letter is a failure.",
  "Prefer short sentences of 3 to 6 words. Repeat words from the word bank. Short repeated words are good.",
  SAFETY_RULES,
  'Reply with JSON only, no prose and no code fence: {"title": string, "sentences": string[], "questions": string[]}.',
  "sentences has 5 to 8 items. questions has exactly 3 items: one who or what, one where or when, one why or how.",
  "Questions must be answerable from the story and must also use only the allowed letters and signs.",
].join("\n");

/** Learned parts as plain letters for the model. "H:ర" becomes "్ర" (vattu) so the model sees the sign. */
export function describeParts(parts: string[]): { letters: string; vattus: string } {
  const by = (p: string) => parts.filter((x) => x.startsWith(p + ":")).map((x) => x.slice(2));
  const consonants = by("C");
  const vowels = by("V");
  const signs = by("S");
  const marks = by("M");
  const vattus = by("H").map((c) => `\u0C4D${c}`);
  return {
    letters: [
      vowels.length ? `vowels: ${vowels.join(" ")}` : "",
      consonants.length ? `consonants: ${consonants.join(" ")}` : "",
      signs.length ? `vowel signs: ${signs.map((s) => `\u25CC${s}`).join(" ")}` : "",
      marks.length ? `marks: ${marks.map((s) => `\u25CC${s}`).join(" ")}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    vattus: vattus.join(" "),
  };
}

export function buildPrompt(req: StoryRequest): ModelPrompt {
  const { letters, vattus } = describeParts(req.learnedParts);
  const focus = describeParts(req.practiceParts ?? []);
  const user = [
    `Theme: ${req.theme}`,
    "Allowed letters and signs (nothing else):",
    letters,
    vattus ? `Allowed conjunct signs: ${vattus}` : "Conjuncts (vattulu) are NOT allowed.",
    req.practiceParts?.length ? "Repeat words using these allowed parts for extra practice:" : "",
    focus.letters,
    focus.vattus ? `Practice conjunct signs: ${focus.vattus}` : "",
    req.wordBank.length ? `Word bank, safe to reuse: ${req.wordBank.join(", ")}` : "",
    req.heartWords?.length ? `Sight words also allowed: ${req.heartWords.join(", ")}` : "",
    req.repairNotes
      ? `Your last try failed. Replace or rewrite these words using only allowed letters: ${req.repairNotes}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
  return { system: SYSTEM_PROMPT, user };
}

/** Plain-text repair notes the loop feeds back: bad word plus the exact parts missing. */
export function describeProblems(
  bad: { word: string; missing: string[]; unknown: string[] }[],
): string {
  return bad
    .map((w) => {
      const miss = w.missing.map((m) => m.slice(2)).join(" ");
      const unk = w.unknown.length ? ` unknown ${w.unknown.join(" ")}` : "";
      return `${w.word} (not allowed: ${miss}${unk})`.replace(": )", ")");
    })
    .join("; ");
}

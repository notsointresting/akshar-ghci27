// Telugu Unicode block 0C00-0C7F.
export const VIRAMA = 0x0c4d;

export const isConsonant = (c: number) =>
  (c >= 0x0c15 && c <= 0x0c39) || (c >= 0x0c58 && c <= 0x0c5a);
export const isIndepVowel = (c: number) =>
  (c >= 0x0c05 && c <= 0x0c14) || c === 0x0c60 || c === 0x0c61;
/** Dependent vowel signs, including the length marks ౕ ౖ. */
export const isVowelSign = (c: number) =>
  (c >= 0x0c3e && c <= 0x0c4c) || c === 0x0c55 || c === 0x0c56 || c === 0x0c62 || c === 0x0c63;
/** Candrabindu, sunna (anusvara), visarga. */
export const isModifier = (c: number) => c >= 0x0c00 && c <= 0x0c03;
export const isTeluguDigit = (c: number) => c >= 0x0c66 && c <= 0x0c6f;
export const isTeluguChar = (c: number) => c >= 0x0c00 && c <= 0x0c7f;
/** Zero-width joiners: invisible, never a learning item. */
export const isJoiner = (c: number) => c === 0x200c || c === 0x200d;
export const isLatinLetter = (ch: string) => /[A-Za-z]/.test(ch);
export const isAsciiDigit = (ch: string) => /[0-9]/.test(ch);
/** Punctuation that carries no letters. Includes Devanagari danda । and curly quotes. */
export const isPunct = (ch: string) =>
  /[\s.,;:!?'"()\[\]{}\-–—…\u2018\u2019\u201c\u201d।॥/\\*_]/.test(ch);

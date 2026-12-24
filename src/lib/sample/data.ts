import { checkStory, type PartKey, type StoryCheck } from "../engine";

/** Mock data for the screens. No names: children are code names only. */

export interface Group {
  id: string;
  te: string;
  en: string;
  /** Plain letters the group has learned. Turned into engine part keys below. */
  vowels: string;
  consonants: string;
  signs: string;
  marks: string;
  /** Consonants whose vattu (conjunct) form the group has learned. */
  vattulu: string;
}

export const GROUPS: Group[] = [
  {
    id: "A",
    te: "గుంపు ఎ",
    en: "Group A",
    vowels: "అఆఇఈఉఎఏ",
    consonants: "కమనరలతసపవదడగచ",
    signs: "ాిీుూ",
    marks: "ం",
    vattulu: "",
  },
  {
    id: "B",
    te: "గుంపు బి",
    en: "Group B",
    vowels: "అఆఇఈఉఊఎఏ",
    consonants: "కమనరలతసపవదడగచటబ",
    signs: "ాిీుూెేై",
    marks: "ం",
    vattulu: "చబమవ",
  },
];

export function learnedKeys(g: Group): Set<PartKey> {
  const s = new Set<PartKey>();
  for (const c of g.vowels) s.add(`V:${c}`);
  for (const c of g.consonants) s.add(`C:${c}`);
  for (const c of g.signs) s.add(`S:${c}`);
  for (const c of g.marks) s.add(`M:${c}`);
  for (const c of g.vattulu) s.add(`H:${c}`);
  return s;
}

export const getGroup = (id: string) => GROUPS.find((g) => g.id === id) ?? GROUPS[0];

export const CHILDREN: { code: string; groupId: string }[] = [
  { code: "C01", groupId: "A" },
  { code: "C02", groupId: "A" },
  { code: "C03", groupId: "A" },
  { code: "C04", groupId: "B" },
  { code: "C05", groupId: "B" },
  { code: "C06", groupId: "B" },
];

export interface DraftStory {
  id: string;
  groupId: string;
  theme: string;
  title: string;
  sentences: string[];
  questions: string[];
  /** A deliberately failing draft carries the repaired text the engine loop would return. */
  repaired?: { sentences: string[]; questions: string[] };
}

export const THEMES = [
  { id: "animals", te: "జంతువులు", en: "Animals" },
  { id: "home", te: "ఇల్లు", en: "Home" },
  { id: "village", te: "ఊరు", en: "Village" },
] as const;

export const SAMPLE_STORIES: DraftStory[] = [
  {
    id: "meena-aavu",
    groupId: "A",
    theme: "animals",
    title: "మీన ఆవు",
    sentences: [
      "మీన ఆవు దగ్గర కూర్చుంది.",
      "ఆవు మీన వైపు చూసింది.",
      "మీన పాలు తాగింది.",
    ],
    questions: ["మీన ఎక్కడ కూర్చుంది?", "మీన ఏమి తాగింది?", "ఆవు ఎవరిని చూసింది?"],
    repaired: {
      sentences: ["మీన ఆవును చూసింది.", "ఆవు మీనను చూసింది.", "మీన పాలు తాగింది."],
      questions: ["మీన ఎవరిని చూసింది?", "మీన ఏమి తాగింది?", "ఆవు ఎవరిని చూసింది?"],
    },
  },
  {
    id: "kamala-aavu",
    groupId: "A",
    theme: "animals",
    title: "కమల ఆవు",
    sentences: [
      "కమల ఆవును చూసింది.",
      "ఆవు నీరు తాగింది.",
      "కమలకు పాలు కావాలి.",
      "కమల ఆవును అడిగింది.",
      "ఆవు మంచిది.",
    ],
    questions: ["కమల ఎవరిని చూసింది?", "ఆవు ఏమి తాగింది?", "ఆవు మంచిదా?"],
  },
  {
    id: "ravi-dabba",
    groupId: "B",
    theme: "home",
    title: "రవి డబ్బా",
    sentences: [
      "రవి ఇంటికి వచ్చాడు.",
      "డబ్బా తెచ్చాడు.",
      "డబ్బా నిండా పాలు.",
      "రవి పాలు తాగాడు.",
      "అమ్మ నవ్వింది.",
    ],
    questions: ["రవి ఏమి తెచ్చాడు?", "రవి ఏమి తాగాడు?", "ఎవరు నవ్వారు?"],
  },
];

export const getSample = (id: string) => SAMPLE_STORIES.find((s) => s.id === id);

/** What the engine thinks of a story for its group. */
export function checkFor(story: Pick<DraftStory, "groupId" | "sentences" | "questions">): StoryCheck {
  return checkStory([...story.sentences, ...story.questions], learnedKeys(getGroup(story.groupId)));
}

export const wordsOf = (sentence: string) => sentence.split(/\s+/).filter(Boolean);

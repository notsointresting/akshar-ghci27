# Akshar

**Every child reads a line of today's lesson.**

Built for the GHCI 27 Hackathon, Round 2, problem statement 2 (Accessible Learning).

Try it, no sign-in needed: **https://akshar-ghci27.vercel.app/lesson**. Open the first lesson (the tiger) and press "Approve and open the board".

## The idea

In rural Telangana, about 1 in 3 Class 3 children cannot read words yet ([ASER 2024](https://asercentre.org/wp-content/uploads/2022/12/Telangana-1.pdf), Table 4), but the whole class gets the same textbook page.

With Akshar the teacher teaches one real Telugu lesson to everyone, in five parts. Under each part, three reading groups each get one short line about that moment, made only from letters they have been taught.

## How it works

1. The teacher adds a lesson: page photos or a few typed lines. Gemini splits it into five parts, which the teacher corrects.
2. Gemini writes several lines for each part and group.
3. **The letter checker** (`src/lib/engine/`, plain TypeScript, no AI) splits every word into letters, vowel signs and joined consonants, and drops any line with a part the group has not learned.
4. Gemini picks the lines that fit the moment. If nothing fits, the place stays empty.
5. The teacher changes and approves the lines. Only then do they go on the board or the print.

The app also makes short practice stories, reads approved lines aloud, and has reading checks and letter practice.

## What we have tested, and what we have not

- Four of the five demo lessons are checked by a Telugu speaker on the team: 52 of 60 places have a line. The fifth is marked as not checked.
- New lessons with the live AI, on two lessons: 28 of 30 places filled in the latest run. Earlier runs gave 21, 19 and 17. Raw outputs are in `data/eval/`.
- 270 automated tests.
- **Not tested:** use in a classroom, any effect on learning, and real phone photos of a page (only imitation ones).
- The checker knows letters, not meaning. A person must read every new line.

## Run it

```bash
npm ci --legacy-peer-deps
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Then open http://localhost:3000/lesson. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` first; any URL and text will do for the demo lessons. Sign-in, new lessons, stories and voice need real keys.

Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Layout

| Path | What is there |
|---|---|
| `src/lib/engine/` | The letter checker |
| `src/lib/story/` | AI steps for lessons and stories |
| `src/lib/tts/` | Telugu voice, with saved audio |
| `src/lib/offline/`, `sw/` | On-device storage and offline pages |
| `src/app/` | Screens and server routes |
| `data/lessons/` | The demo lessons |
| `data/eval/` | Raw AI outputs from our tests |
| `supabase/` | Database tables, access rules and their tests |
| `docs/access-test.md` | Plan for a small reading test with children |

## Models, tools and data

- **AI models:** Google Gemini 3.5 and 3.1 Flash-Lite (lessons), Sarvam 105B (stories), Sarvam Bulbul v4 Flash (voice). OpenRouter and Groq free models are optional.
- **App:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Lucide icons, Dexie, Serwist. Hosted on Vercel, with Supabase in Mumbai.
- **AI coding helpers:** Claude Code, OpenAI Codex and ChatGPT. The illustrations are AI-generated too.
- **Letter order:** Telangana SCERT Class 1 Telugu textbook (Jabili 1).
- **Demo lessons:** titles and page numbers from the Telangana SCERT Class 2 and 3 readers, with our own short outline. We do not store the textbooks' text.
- **Words:** a starter list of 99 words, 56 of them checked by a Telugu speaker on the team. Another 370 story words and the ready-made stories were written by AI and are not checked yet.

## Privacy

- Children appear only as code names (C01, C02). No names, photos or voice recordings.
- Page photos go to Gemini and are not kept by Akshar. Google may use what its free tier receives, and the app says so.
- Each teacher can read only their own rows. Daily AI limits are enforced in the database.

## Licence

Code: MIT. Word lists name their own licence in `data/wordbank/`.

This is a clean copy of our private working repository, so the history starts here.

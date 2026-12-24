# Story model comparison

The two prompts use research steps 3 and 6. Each bank contains the non-heart words in the current seed that the engine accepts at that step. The textbook order plays no part.

Use server-side environment settings for `OPENROUTER_API_KEY` and `GEMINI_API_KEY`. Set `BAKEOFF_OPENROUTER_MODELS` to two distinct comma-separated free model IDs ending in `:free`, and `BAKEOFF_GEMINI_MODELS` to `gemini-flash-latest` on the free tier.

From the repository root, run the comparison once using the installed tools.

```sh
node_modules/.bin/esbuild scripts/bakeoff.ts --bundle --platform=node --format=esm | node --input-type=module - 3
```

The script runs each prompt three times per model. The story loop allows up to three attempts per story. The dated JSON file contains the 18 outcomes, readable shares with and without word substitution, first-round scores, rounds, elapsed milliseconds and failures. The team picks the model from these.

## Lesson files

- `test-lessons.json`: our own outline of five lessons. No textbook text.
- `lesson-lines*.json`: lines the AI wrote for those lessons.
- `new-lesson-*.json`: full runs of the "New lesson" steps, unedited. The `photo` ones used PDF pages changed to look like phone photos.

These are raw AI outputs. Most of the Telugu has not been checked by a person. The lines used in the app are in `data/lessons/lessons.json`.

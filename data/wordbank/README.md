Word lists. Each file names its own source and licence.

Format (`seed.json`):

```json
{ "version": 1, "source": "...", "licence": "...",
  "words": [ { "text": "అమ్మ", "gloss": "mother", "heart": false, "reviewed": false } ] }
```

- `heart: true` marks a teacher-approved whole word (ఉంది, ఇది). The checker lets it through undecoded, capped at about 10% of the words in a story.
- Text must be NFC and contain only Telugu letters. `npm test` checks every file here with `validateWordBank`.
- `seed.json` is a small starter list. `reviewed: true` means that a Telugu speaker on the team checked the word.
- `story-words.json` was written by an AI assistant and still needs a Telugu speaker's review.

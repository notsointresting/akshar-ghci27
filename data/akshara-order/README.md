Akshara order presets, as JSON. Both are editable drafts.

Format (object, not a bare array, so a preset can carry its status):

```json
{ "id": "...", "name": "...", "status": "draft | placeholder | reviewed", "source": "...", "notes": "...",
  "steps": [ { "step": 1, "label": "...", "parts": ["V:అ", "C:క"] } ] }
```

- Each step lists only the parts first taught at that step. The engine accumulates them (`learnedAtStep`).
- Part keys: `C:క` consonant, `V:అ` vowel, `S:ా` vowel sign, `H:మ` vattu (virama + consonant), `M:ం` sunna / visarga / chandrabindu.
- `research-order.json`: 7-step draft from the Round 2 research plan. Steps 1 and 6 follow the plan; the rest is a fill-in.
- `ap-textbook-order.json`: the order of letters in the Telangana SCERT Class 1 Telugu textbook, 25 lessons, checked by a Telugu speaker on the team.
- `npm test` validates every file here (no duplicate parts, valid keys, steps numbered 1..n).

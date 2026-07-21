---
name: gameHtml generation
description: How to correctly regenerate constants/gameHtml.ts for the Expo mobile app from the source HTML file.
---

## Rule
Split the HTML into ~40 KB chunks using `JSON.stringify` per chunk, joined at runtime. Do NOT use a single template literal or a single JSON.stringify call — both cause Babel/Metro to fail with "Missing semicolon" on files > ~300 KB.

**Why:** Metro's Babel parser (expo SDK 54, metro 0.83.x) crashes parsing single string literals larger than ~100 KB. Template literals with embedded `${...}` patterns in the HTML also cause parse errors. Chunking avoids both problems.

**How to apply:** Run this script whenever the source HTML changes:

```javascript
const fs = require('fs');
const html = fs.readFileSync('attached_assets/chess_football3_1781854525053.html', 'utf8');
const CHUNK = 40000;
const chunks = [];
for (let i = 0; i < html.length; i += CHUNK) {
  chunks.push(JSON.stringify(html.slice(i, i + CHUNK)));
}
const ts = [
  '// Auto-generated from attached_assets/chess_football3_1781854525053.html',
  '// Do not edit manually — re-run the generation script to update.',
  'const gameHtml: string = [',
  chunks.join(',\n'),
  '].join("");',
  'export default gameHtml;',
  ''
].join('\n');
fs.writeFileSync('artifacts/chess-football-mobile/constants/gameHtml.ts', ts);
```

Also run the same generation after editing the ball SVG or any other part of `attached_assets/chess_football3_1781854525053.html`.

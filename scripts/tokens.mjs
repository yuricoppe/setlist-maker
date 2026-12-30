// Writes src/tokens.css from src/tokens.json. Run by `pnpm dev` and `pnpm build`.
import { readFileSync, writeFileSync } from 'node:fs';

const file = (name) => new URL(`../src/${name}`, import.meta.url);
const tokens = JSON.parse(readFileSync(file('tokens.json'), 'utf8'));
const lines = Object.entries(tokens).flatMap(([group, values]) =>
  Object.entries(values).map(([name, value]) => `  --${group}-${name}: ${value};`),
);
writeFileSync(file('tokens.css'), `/* Generated from tokens.json by scripts/tokens.mjs. Do not edit. */\n:root {\n${lines.join('\n')}\n}\n`);

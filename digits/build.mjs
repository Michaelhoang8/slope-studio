// Pack the page into one file that opens anywhere: node digits/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const at = (name) => new URL(name, import.meta.url);
const text = (name) => readFileSync(at(name), 'utf8').replaceAll('\r\n', '\n');
const base64 = (name) => readFileSync(at(name)).toString('base64');
const { check, practice, rates, ...results } = JSON.parse(text('results.json'));

let page = text('page/source.html');
for (const [key, value] of Object.entries({
  '@@SHOW@@': base64('page/Playpen.woff2'),
  '@@TEXT@@': base64('page/Andika400.woff2'),
  '@@BOLD@@': base64('page/Andika700.woff2'),
  '@@DATA@@': JSON.stringify({ ...results, lessons: base64('lessons.bin'), pictures: base64('exam.bin') }),
  '@@CODE@@': (text('net.js') + text('page/page.js')).replace(/^export /gm, ''),
}))
  page = page.replace(key, () => value);
writeFileSync(at('index.html'), page);

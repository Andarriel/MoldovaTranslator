/**
 * Builds public/vocabulary.bin, the list of Romanian words. Only needed to update the list:
 *
 *   npm run build:vocabulary -- <path to small_ro.msgpack.gz>
 *
 * The words come from the npm package "dictionary-ro"; how common they are comes from the file
 * wordfreq/data/small_ro.msgpack.gz inside the Python package "wordfreq". See public/vocabulary-credits.txt.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { decode } from '@msgpack/msgpack';
import { Vocabulary } from '../src/engine/vocabulary/Vocabulary.ts';

const LETTERS = 'abcdefghijklmnopqrstuvwxyzăâîșț';
/** The list is grouped by centibels: 100 of them make a word ten times rarer. */
const CENTIBELS_PER_STEP = 20;

const [frequencyFile] = process.argv.slice(2);
if (!frequencyFile) throw new Error('Usage: npm run build:vocabulary -- <small_ro.msgpack.gz>');

const readDictionary = (name) => readFileSync(new URL(`../node_modules/dictionary-ro/${name}`, import.meta.url), 'utf8').split('\n');

/** The endings and prefixes of the dictionary, by their one-letter name. */
function readAffixes(lines) {
  const affixes = new Map();
  for (const line of lines) {
    const [kind, name, strip, add, condition] = line.trim().split(/\s+/);
    if ((kind !== 'SFX' && kind !== 'PFX') || condition === undefined) continue;
    const isSuffix = kind === 'SFX';
    const affix = affixes.get(name) ?? { isSuffix, rules: [] };
    const letters = condition === '.' ? '' : condition;
    affix.rules.push({
      strip: strip === '0' ? '' : strip,
      add: add === '0' ? '' : add.split('/')[0],
      condition: new RegExp(isSuffix ? `${letters}$` : `^${letters}`),
    });
    affixes.set(name, affix);
  }
  return affixes;
}

function* expand(entry, affixes) {
  const [stem, names = ''] = entry.trim().split(/\s/)[0].split('/');
  if (!stem) return;
  const forms = [stem];
  const using = [...names].map((name) => affixes.get(name)).filter(Boolean);
  for (const { rules } of using.filter((affix) => affix.isSuffix)) {
    for (const { strip, add, condition } of rules) {
      if (stem.endsWith(strip) && condition.test(stem)) forms.push(stem.slice(0, stem.length - strip.length) + add);
    }
  }
  yield* forms;
  for (const { rules } of using.filter((affix) => !affix.isSuffix)) {
    for (const { strip, add, condition } of rules) {
      for (const form of forms) if (form.startsWith(strip) && condition.test(form)) yield add + form.slice(strip.length);
    }
  }
}

const affixes = readAffixes(readDictionary('index.aff'));
const words = new Set();
for (const entry of readDictionary('index.dic').slice(1)) {
  // Abbreviations written in capitals are not words.
  for (const form of expand(entry, affixes)) if (/^[A-ZĂÂÎȘȚ]?[a-zăâîșț]+$/.test(form)) words.add(form.toLowerCase());
}

const rarities = new Map();
const [, ...groups] = decode(gunzipSync(readFileSync(frequencyFile)));
groups.forEach((group, centibels) => {
  for (const word of group) if (words.has(word)) rarities.set(word, Math.floor(centibels / CENTIBELS_PER_STEP));
});

const place = new Map([...LETTERS].map((letter, i) => [letter, String.fromCharCode(97 + i)]));
const sortKey = (word) => [...word].map((letter) => place.get(letter)).join('');
const sorted = [...words].map((word) => [sortKey(word), word]).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, word]) => word);
const sortedRarities = new Map([...rarities].sort(([a], [b]) => (a < b ? -1 : 1)));

const file = gzipSync(Vocabulary.serialize(sorted, sortedRarities), { level: 9 });
writeFileSync(new URL('../public/vocabulary.bin', import.meta.url), file);
console.log(`${words.size} words, ${rarities.size} of them counted, ${Math.round(file.length / 1024)} KB`);

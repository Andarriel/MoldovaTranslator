import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { CorrectionBook, createTransliterators, lacksAccents, lineText, Vocabulary, type Direction, type Transliterators } from '../src/engine';
import { parseCorrections, serializeCorrections } from '../src/storage/correctionsFile';
import { WordGraph } from '../src/engine/vocabulary/WordGraph';

const vocabulary = Vocabulary.parse(new Uint8Array(gunzipSync(readFileSync('public/vocabulary.bin'))).buffer);
const withWords = createTransliterators({ vocabulary });
const plain = createTransliterators({ vocabulary, restoreAccents: true });

const segments = (engine: Transliterators, direction: Direction, text: string) =>
  engine[direction].translateLine(text, new CorrectionBook());
const translate = (engine: Transliterators, direction: Direction, text: string): string =>
  lineText(segments(engine, direction, text));

describe('word graph', () => {
  const words = ['ani', 'ari', 'cani', 'cari', 'car', 'casă'].sort();
  const graph = new WordGraph(WordGraph.build(words));
  it('holds exactly the words it was built from', () => {
    for (const word of words) expect(graph.has(word)).toBe(true);
    for (const word of ['', 'a', 'cas', 'casa', 'cara', 'anii', 'x', 'casă!']) expect(graph.has(word)).toBe(false);
  });
  it('finds words by pattern, with letters that may be missing or doubled', () => {
    expect(graph.match([['c', ''], ['a'], ['n', 'r'], ['i', '']]).sort()).toEqual(['ani', 'ari', 'cani', 'car', 'cari']);
  });
});

describe('Moldovan → Romanian with the word list', () => {
  it.each([
    ['Проектул', 'Proiectul'], ['ноембрие', 'noiembrie'], ['креер', 'creier'], ['кынь', 'câini'], ['магярэ', 'maghiară'],
    ['ынкееря', 'încheierea'], ['ВЯЦЭ', 'VIAȚĂ'], ['парк', 'parc'], ['аич', 'aici'],
    ['5 км ши 3 см', '5 km și 3 cm'], ['Тираспол', 'Tiraspol'], ['мь-а спус', 'mi-a spus'],
  ])('%s → %s', (source, expected) => {
    expect(translate(withWords, 'md-ro', source)).toBe(expected);
  });
  it('asks only when both words are real', () => {
    const doubtful = (text: string) => segments(withWords, 'md-ro', text).filter((s) => s.alternatives.length).map((s) => s.source);
    expect(doubtful('Фемея ши гяца')).toEqual([]);
    expect(doubtful('Я')).toEqual(['Я']);
  });
});

describe('Romanian → Moldovan with the word list', () => {
  it('tells verbs from nouns after "vor"', () => {
    const [verb, noun] = ['Vor citi', 'Vor cărți'].map((text) => segments(withWords, 'ro-md', text).at(-1)!);
    expect(verb).toMatchObject({ output: 'чити', alternatives: [] });
    expect(noun).toMatchObject({ output: 'кэрць', alternatives: [] });
  });
  it('never turns centimetres into kilometres', () => {
    expect(translate(withWords, 'ro-md', '5 cm și 3 km')).toBe('5 см ши 3 км');
  });
});

describe('text typed without accents', () => {
  it.each([
    ['Buna ziua, dragi elevi!', 'Bună ziua, dragi elevi!'],
    ['Astazi invatam despre primavara.', 'Astăzi învățăm despre primăvară.'],
    ['Copiii stiu ca trebuie sa invete.', 'Copiii știu că trebuie să învețe.'],
    ['O casa frumoasa si casa mea', 'O casă frumoasă și casa mea'],
    ['Mama a venit intr-o zi.', 'Mama a venit într-o zi.'],
    ['Elevul isi iubeste tara sa.', 'Elevul își iubește țara sa.'],
  ])('%s', (typed, meant) => {
    expect(translate(plain, 'ro-md', typed)).toBe(translate(withWords, 'ro-md', meant));
  });
  it('offers the other meaning', () => {
    const [word] = segments(plain, 'ro-md', 'Fata');
    expect([word!.output, ...word!.alternatives]).toEqual(expect.arrayContaining(['Фата', 'Фаца', 'Фацэ']));
  });
  it('is recognised', () => {
    expect(lacksAccents('Astazi invatam despre primavara', vocabulary)).toBe(true);
    expect(lacksAccents('Astăzi invatam despre primavara', vocabulary)).toBe(false);
    expect(lacksAccents('Elevii citesc un text despre animale', vocabulary)).toBe(false);
    expect(lacksAccents('', vocabulary)).toBe(false);
    expect(lacksAccents('H2SO4 12 www.example.com', vocabulary)).toBe(false);
  });
  it('keeps choices for guessed words away from properly typed ones', () => {
    const chosen = { direction: 'ro-md', source: 'casa', target: 'касэ', isWithoutAccents: true } as const;
    const book = new CorrectionBook([chosen, { direction: 'ro-md', source: 'școala', target: 'шкоала!' }]);
    const run = (engine: Transliterators, text: string) => engine['ro-md'].translateLine(text, book);
    expect(lineText(run(plain, 'casa mea'))).toBe('касэ мя');
    expect(lineText(run(withWords, 'casa mea'))).toBe('каса мя');
    // Spellings of real words still work once the word is recognised.
    expect(run(plain, 'Scoala noastra')[0]).toMatchObject({ output: 'Шкоала!', correctedBy: { source: 'Școala' } });
    expect(parseCorrections(serializeCorrections(book.list()))).toEqual(book.list());
  });
});

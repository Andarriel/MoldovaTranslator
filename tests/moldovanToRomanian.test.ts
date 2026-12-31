import { describe, expect, it } from 'vitest';
import { CorrectionBook, lineText, createTransliterators, type Direction } from '../src/engine';

const transliterators = createTransliterators();

const translate = (text: string, direction: Direction = 'md-ro'): string =>
  transliterators[direction].translate(text, new CorrectionBook()).map(lineText).join('\n');

describe('Moldovan → Romanian', () => {
  it.each([
    ['кяр', 'chiar'], ['окь', 'ochi'], ['ӂям', 'geam'], ['мерӂь', 'mergi'], ['Че фачь?', 'Ce faci?'], ['гяцэ', 'gheață'],
    ['Ынтр-о зи', 'Într-o zi'], ['Кишинэу', 'Chișinău'], ['Ромыния', 'România'], ['ноаптя', 'noaptea'],
    ['екземплу', 'exemplu'], ['требуе', 'trebuie'], ['поет', 'poet'], ['пыне', 'pâine'], ['реынноит', 'reînnoit'],
    ['ачаста', 'aceasta'], ['Я а венит', 'Ea a venit'], ['сынт', 'sunt'], ['коборы', 'coborî'], ['ы', 'î'],
    ['H2O ши текст', 'H2O și text'],
  ])('%s → %s', (source, expected) => expect(translate(source)).toBe(expected));

  it('gets a whole text back', () => {
    const text =
      'Bună ziua, dragi elevi! Astăzi învățăm despre primăvară. Soarele încălzește pământul, iar copiii ies la joacă.\n' +
      'Seara, toată familia se adună la masă. Ce faci mâine? Unchiul meu are un ghiozdan vechi.';
    expect(translate(translate(text, 'ro-md'))).toBe(text);
  });
});

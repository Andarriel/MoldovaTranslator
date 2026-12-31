import { describe, expect, it } from 'vitest';
import { CorrectionBook, lineText, createTransliterators } from '../src/engine';

const transliterators = createTransliterators();

const translate = (text: string): string =>
  transliterators['ro-md'].translate(text, new CorrectionBook()).map(lineText).join('\n');
const doubts = (text: string): string[] =>
  transliterators['ro-md'].translate(text, new CorrectionBook()).flatMap((line) => line.filter((s) => s.alternatives.length).map((s) => s.source));

describe('mistakes of the old desktop app', () => {
  it.each([
    ['Ce faci? Cine este acolo?', 'Че фачь? Чине есте аколо?'],
    ['La noi. Ne vedem. Ca mine. Nu știu.', 'Ла ной. Не ведем. Ка мине. Ну штиу.'],
    ['MOLDOVA', 'МОЛДОВА'],
    ['LIMBA', 'ЛИМБА'],
    ['Chișinău', 'Кишинэу'],
    ['Republica Moldovenească', 'Република Молдовеняскэ'],
    ['oameni\nani\ncopii', 'оамень\nань\nкопий'],
    ['"ani" și „ani”', '"ань" ши „ань”'],
    ['România', 'Ромыния'],
    ['ea a venit', 'я а венит'],
    ['chiar', 'кяр'],
  ])('%j → %j', (source, expected) => expect(translate(source)).toBe(expected));
});

describe('published Moldovan texts', () => {
  it('matches article 1 of the Universal Declaration of Human Rights', () => {
    expect(
      translate(
        'Toate ființele umane se nasc libere și egale în demnitate și în drepturi. Ele sunt înzestrate cu rațiune și ' +
          'conștiință și trebuie să se comporte unele față de altele în spiritul fraternității.',
      ),
    ).toBe(
      'Тоате фиинцеле умане се наск либере ши егале ын демнитате ши ын дрептурь. Еле сынт ынзестрате ку рациуне ши ' +
        'конштиинцэ ши требуе сэ се компорте унеле фацэ де алтеле ын спиритул фратернитэций.',
    );
  });

  /** Spellings used in the Moldovan Cyrillic interface of MediaWiki. */
  it.each([
    ['această', 'ачастэ'], ['aici', 'аичь'], ['atunci', 'атунчь'], ['există', 'екзистэ'], ['subiect', 'субьект'],
    ['specială', 'спечиалэ'], ['fișier', 'фишиер'], ['vechi', 'векь'], ['pagini', 'паӂинь'], ['ceea', 'чея'],
    ['creează', 'креязэ'], ['leagă', 'лягэ'], ['ștearsă', 'штярсэ'], ['noi', 'ной'], ['versiunea', 'версиуня'],
    ['categorii', 'категорий'], ['următoarea', 'урмэтоаря'], ['schimbări', 'скимбэрь'],
  ])('%s → %s', (source, expected) => expect(translate(source)).toBe(expected));
});

describe('letters that depend on their neighbours', () => {
  it.each([
    ['geam gheață ceas ceai ciocan', 'ӂям гяцэ час чай чокан'],
    ['seară piatră viață iarnă iepure', 'сярэ пятрэ вяцэ ярнэ епуре'],
    ['real teatru ocean neam', 'реал театру очеан ням'],
    ['social picior regiune belgian', 'сочиал пичор реӂиуне белӂиан'],
    ['familie familia femeie ploaie', 'фамилие фамилия фемее плоае'],
    ['pâine câine mâine', 'пыне кыне мыне'],
    ['zi codri noștri copiii', 'зи кодри ноштри копиий'],
    ['uite trăit doi înainte', 'уйте трэит дой ынаинте'],
    ['unchiul ghiozdan', 'ункюл гьоздан'],
    ['deshide shcoala', 'десхиде шкоала'],
  ])('%s → %s', (source, expected) => expect(translate(source)).toBe(expected));

  it('reads hyphens as one spoken word', () => {
    expect(translate('mi-a s-a i-am dă-mi dați-mi mi-l mi-i duceți-vă')).toBe('мь-а с-а й-ам дэ-мь даци-мь ми-л ми-й дучець-вэ');
  });
  it('tells infinitives from plurals', () => {
    expect(translate('a se odihni, a vorbi; zece ani')).toBe('а се одихни, а ворби; зече ань');
  });
  it('accepts both ways of typing ș and ț', () => {
    expect(translate('şi ţară')).toBe(translate('și țară'));
    expect(translate('și'.normalize('NFD'))).toBe('ши');
  });
});

describe('things that must not be translated', () => {
  it.each([
    'H2SO4, NaCl, Ca(OH)2, H₂O',
    'Fe + S → FeS',
    'XX, IV, XIX',
    'https://example.md/pagina test@mail.md',
  ])('%s', (text) => expect(translate(text)).toBe(text));

  it('keeps numbers of chapters, classes and vitamins', () => {
    expect(translate('Capitolul V, clasa a X-a, al XX-lea, Vitamina C, CAPITOLUL VI')).toBe(
      'Капитолул V, класа а X-а, ал XX-ля, Витамина C, КАПИТОЛУЛ VI',
    );
  });
  it('still translates initials', () => expect(translate('scriitorul V. Alecsandri')).toBe('скрииторул В. Александри'));
});

describe('robustness', () => {
  it.each(['', '\n', 'i', 'c', 'x', '-', 'i-', '-i', 'ia', '😀 da', 'g\r\nh', "l'eau"])('survives %j', (text) => {
    expect(() => translate(text)).not.toThrow();
  });
  it('keeps every line break and space', () => expect(translate(' a \n\n  b\t')).toBe(' а \n\n  б\t'));
  it('gives the same answer every time', () => {
    translate('viața fără sfârșit');
    expect(translate('mama')).toBe('мама');
  });
  it('asks only about words that are really uncertain', () => {
    expect(doubts('Bună ziua, dragi elevi! Astăzi învățăm despre primăvară la școală.')).toEqual([]);
    expect(doubts('vor citi')).toEqual(['citi']);
  });
  it('translates a book-sized text quickly', () => {
    const text = 'Limba noastră este o comoară în adâncuri înfundată. '.repeat(4000);
    const start = performance.now();
    translate(text);
    expect(performance.now() - start).toBeLessThan(3000);
  });
});

it('keeps degrees Celsius', () => {
  const translate = (direction: 'ro-md' | 'md-ro', text: string): string =>
    transliterators[direction].translate(text, new CorrectionBook()).map(lineText).join('\n');
  expect(translate('ro-md', 'peste 100 °C, 5°C și C')).toBe('песте 100 °C, 5°C ши К');
  expect(translate('md-ro', 'песте 100 °С')).toBe('peste 100 °С');
});

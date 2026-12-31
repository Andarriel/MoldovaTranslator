import { describe, expect, it } from 'vitest';
import { CorrectionBook, lineText, createTransliterators } from '../src/engine';

const transliterators = createTransliterators();

const book = new CorrectionBook().with({ direction: 'ro-md', source: 'Seară', target: 'сеарэ' });
const translate = (text: string, corrections = book): string =>
  transliterators['ro-md'].translate(text, corrections).map(lineText).join('\n');

describe('user corrections', () => {
  it('keeps the capitalisation of the text', () => expect(translate('seară Seară SEARĂ')).toBe('сеарэ Сеарэ СЕАРЭ'));
  it('never touches the line above', () => expect(translate('Bine\nseară bună')).toBe('Бине\nсеарэ бунэ'));
  it('works for any word and at the very end of the text', () => {
    expect(translate('o mama', book.with({ direction: 'ro-md', source: 'mama', target: 'маама' }))).toBe('о маама');
  });
  it('applies to one direction only', () => expect(book.find({ direction: 'md-ro', source: 'seară' })).toBeUndefined());
  it('replaces and removes without changing the original book', () => {
    const changed = book.with({ direction: 'ro-md', source: 'seară', target: 'сярэ' });
    expect(changed.size).toBe(1);
    expect(changed.without({ direction: 'ro-md', source: 'SEARĂ' }).size).toBe(0);
    expect(book.find({ direction: 'ro-md', source: 'seară' })).toBe('сеарэ');
  });
});

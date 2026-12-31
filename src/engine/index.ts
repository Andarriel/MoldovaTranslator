import type { Direction } from './Direction';
import { moldovanToRomanianRules } from './rules/moldovanRules';
import { romanianToMoldovanRules } from './rules/romanianRules';
import { WordSpeller } from './rules/WordSpeller';
import { MoldovanTokenizer, RomanianTokenizer } from './text/Tokenizer';
import { Transliterator } from './Transliterator';

export const transliterators: Readonly<Record<Direction, Transliterator>> = {
  'ro-md': new Transliterator('ro-md', new RomanianTokenizer(), new WordSpeller(romanianToMoldovanRules)),
  'md-ro': new Transliterator('md-ro', new MoldovanTokenizer(), new WordSpeller(moldovanToRomanianRules)),
};

export { CorrectionBook, type Correction } from './corrections/CorrectionBook';
export { directionOf, isDirection, opposite, type Direction } from './Direction';
export { lineText, Transliterator, type Segment, type TranslatedLine } from './Transliterator';

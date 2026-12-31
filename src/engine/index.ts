import type { Direction } from './Direction';
import { moldovanToRomanianRules } from './rules/moldovanRules';
import { createRomanianToMoldovanRules } from './rules/romanianRules';
import { WordSpeller } from './rules/WordSpeller';
import { MoldovanTokenizer, RomanianTokenizer } from './text/Tokenizer';
import { Transliterator } from './Transliterator';
import { PlainRomanianSpeller } from './vocabulary/PlainRomanianSpeller';
import { RomanianSpeller } from './vocabulary/RomanianSpeller';
import type { Vocabulary } from './vocabulary/Vocabulary';

export type Transliterators = Readonly<Record<Direction, Transliterator>>;

export interface EngineOptions {
  /** With known words the translation is more accurate; without them the rules do their best. */
  readonly vocabulary?: Vocabulary | null;
  /** The Romanian text was typed without ă, â, î, ș, ț, so they have to be guessed. Needs the vocabulary. */
  readonly restoreAccents?: boolean;
}

export function createTransliterators({ vocabulary = null, restoreAccents = false }: EngineOptions = {}): Transliterators {
  const toMoldovan = new WordSpeller(createRomanianToMoldovanRules(vocabulary));
  const toRomanian = new WordSpeller(moldovanToRomanianRules);
  return {
    'ro-md': new Transliterator(
      'ro-md',
      new RomanianTokenizer(),
      vocabulary && restoreAccents ? new PlainRomanianSpeller(toMoldovan, vocabulary) : toMoldovan,
      vocabulary !== null && restoreAccents,
    ),
    'md-ro': new Transliterator(
      'md-ro',
      new MoldovanTokenizer(),
      vocabulary ? new RomanianSpeller(toRomanian, vocabulary, toMoldovan) : toRomanian,
    ),
  };
}

export { CorrectionBook, correctionKey, type CorrectedWord, type Correction } from './corrections/CorrectionBook';
export { directionOf, isDirection, opposite, type Direction } from './Direction';
export { lineText, Transliterator, type Segment, type TranslatedLine } from './Transliterator';
export { Vocabulary } from './vocabulary/Vocabulary';
export { lacksAccents } from './vocabulary/lacksAccents';

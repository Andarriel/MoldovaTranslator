import { PlainRomanianSpeller } from './PlainRomanianSpeller';
import type { Vocabulary } from './Vocabulary';

const ACCENTED = /[ăâîșțşţ]/i;
const WORDS_TO_CHECK = 300;
/** In ordinary Romanian about one word in four has an accent; one odd name in a page proves nothing. */
const LEAST_SHARE = 0.04;

/** True when a Romanian text was clearly typed without ă, â, î, ș, ț: "Astazi invatam". */
export function lacksAccents(text: string, vocabulary: Vocabulary): boolean {
  if (ACCENTED.test(text.normalize('NFC'))) return false;
  const words = text.toLowerCase().match(/[a-z]{2,}/g)?.slice(0, WORDS_TO_CHECK) ?? [];
  const impossible = words.filter((word) => !vocabulary.has(word) && PlainRomanianSpeller.meanings(word, vocabulary).length > 0);
  return impossible.length > words.length * LEAST_SHARE;
}

/** Small, stateless questions about letters, shared by the tokenizer and the rules. */

const ROMANIAN_VOWELS = new Set('aăâeiîou');
const MOLDOVAN_VOWELS = new Set('аеиоуыэюя');
const LABIALS = new Set('bpmfv');

export const isRomanianVowel = (letter: string): boolean => ROMANIAN_VOWELS.has(letter);
export const isMoldovanVowel = (letter: string): boolean => MOLDOVAN_VOWELS.has(letter);
export const isLabial = (letter: string): boolean => LABIALS.has(letter);

export const isUpper = (text: string): boolean => text !== text.toLowerCase();

export const isAllCaps = (text: string): boolean =>
  text.length > 1 && text === text.toUpperCase() && text !== text.toLowerCase();

export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Brings different ways of typing the same letter to one form:
 * "ş" (cedilla) and "ș" (comma) look alike, and accents may be separate characters.
 */
export const normalizeLetters = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/ş/g, 'ș')
    .replace(/Ş/g, 'Ș')
    .replace(/ţ/g, 'ț')
    .replace(/Ţ/g, 'Ț');

/** Copies the capitalisation of `sample` onto `word`: "Seara" + "сяра" → "Сяра". */
export function matchCase(sample: string, word: string): string {
  if (isAllCaps(sample)) return word.toUpperCase();
  return isUpper(sample.charAt(0)) ? capitalize(word) : word;
}

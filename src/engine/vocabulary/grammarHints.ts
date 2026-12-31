import type { WordContext } from '../rules/WordContext';

const words = (list: string): ReadonlySet<string> => new Set(list.split(' '));

/** All words here are without accents, because that is how the text was typed. */
const BEFORE_INFINITIVE = words('a ar ati as vor vom vei veti poate putea');
const BEFORE_INDEFINITE = words('o nicio vreo fiecare orice oricare aceasta alta se este e fie fi fost foarte cat prea');
const PREPOSITIONS = words('la in din de pe prin pentru spre sub langa dupa pana fara intre dintr despre');
const POSSESSIVES = words('mea ta sa lui ei lor noastra voastra unui unei acestui acestei acestor');
/** Words that cannot describe the noun before them, so the noun stands alone: "la masa si" is masă. */
const NOT_DESCRIBING = words('si sau la in pe care ce este e sunt nu se au va dar iar ori fara');
const VERBS_AFTER_THAT = words('nu este e sunt a au am ai ati va vor ar as se ne le ii il i poate trebuie era erau exista');
const AFTER_LIKE = words('si sa urmare fiind');

const endsLikeOwner = (word: string): boolean => /(a|le)$/.test(word) && word.length > 3;
/** "casa", "elevul": what follows in -a is its adjective or its verb, and both end in -ă. */
const isDefiniteNoun = (word: string): boolean => /(a|ul)$/.test(word) && word.length > 4;

/**
 * Romanian grammar often decides between two words that look the same without accents:
 * "o casa" is casă, "casa mea" is casa. Returns what the word must end with, or null when unsure.
 */
export function likelyEnding(typed: string, { previousWords, nextWord }: WordContext): RegExp | null {
  const [previous = ''] = previousWords;
  const next = nextWord ?? '';
  switch (typed) {
    case 'sa':
      if (!endsLikeOwner(previous)) return /ă$/;
      return next === '' || NOT_DESCRIBING.has(next) ? /a$/ : null;
    case 'sau':
      return /(ul|ele|lui|al|rea)$/.test(previous) ? null : /au$/;
    case 'ca':
      return AFTER_LIKE.has(next) ? /a$/ : VERBS_AFTER_THAT.has(next) ? /ă$/ : null;
    case 'va':
      return previous === 'sa' || /^(rog|.*([ai]m|[aei]ti))$/.test(next) ? /ă$/ : null;
    case 'aceasta':
      return next === '' || NOT_DESCRIBING.has(next) || VERBS_AFTER_THAT.has(next) ? /a$/ : /ă$/;
  }
  if (typed.length < 3 || !typed.endsWith('a')) return null;
  if (BEFORE_INFINITIVE.has(previous) || POSSESSIVES.has(next)) return /a$/;
  if (BEFORE_INDEFINITE.has(previous) || isDefiniteNoun(previous)) return /ă$/;
  if (PREPOSITIONS.has(previous) && (next === '' || NOT_DESCRIBING.has(next))) return /ă$/;
  return null;
}

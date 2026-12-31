import { NO_CONTEXT, type WordContext } from '../rules/WordContext';
import type { SpelledWord, Speller } from '../rules/WordSpeller';
import { isMoldovanVowel, matchCase } from '../text/letters';
import type { Vocabulary } from './Vocabulary';
import type { SpellingPattern } from './WordGraph';

/** Everything a Moldovan letter, or a pair of them, can stand for in Romanian. */
const POSSIBLE: Readonly<Record<string, readonly string[]>> = {
  кс: ['x', 'cs'], кз: ['x', 'cz'],
  а: ['a'], б: ['b'], в: ['v', 'w'], г: ['g', 'gh'], д: ['d'], е: ['e', 'ie'], ж: ['j'], з: ['z'], и: ['i', 'ii', 'y'],
  й: ['i'], к: ['c', 'ch', 'k'], л: ['l'], м: ['m'], н: ['n'], о: ['o'], п: ['p'], р: ['r'], с: ['s'], т: ['t'], у: ['u'],
  ф: ['f'], х: ['h'], ц: ['ț', 'ts'], ч: ['c', 'ci', 'ce'], ш: ['ș', 'sh'], ы: ['â', 'î', 'âi'], ь: ['i', ''], э: ['ă'],
  ю: ['iu'], я: ['ia', 'ea', 'a'], ӂ: ['g', 'gi', 'ge'],
};

/** Another word this much rarer than the best one is not worth asking about. */
const CLEARLY_RARER = 5;
/** "парк" is "parc", even though the English word is in the list too. */
const FOREIGN_PENALTY = 6;

/**
 * Moldovan → Romanian with the help of known words. One Cyrillic letter may stand for several
 * Romanian spellings; usually only one of them makes a real word. Unknown words are left to the rules.
 */
export class RomanianSpeller implements Speller {
  constructor(
    private readonly rules: Speller,
    private readonly vocabulary: Vocabulary,
    /** Romanian → Moldovan, used to check that a known word is really written like this in Moldovan. */
    private readonly backwards: Speller,
  ) {}

  spell(source: string, context: WordContext): SpelledWord {
    const guess = this.rules.spell(source, context);
    const word = source.toLowerCase();
    // Without a vowel it is an abbreviation, not a word.
    const pattern = hasVowel(word) ? patternOf(word) : null;
    const known = pattern ? this.knownWords(pattern, word) : [];
    const [best] = known;
    if (best === undefined) return guess;

    const limit = this.vocabulary.rarityOf(best) + CLEARLY_RARER;
    const others = known.slice(1).filter((candidate) => this.vocabulary.rarityOf(candidate) <= limit);
    return { output: matchCase(source, best), alternatives: others.map((other) => matchCase(source, other)) };
  }

  /** The known words with this Moldovan spelling, the most common first. */
  private knownWords(pattern: SpellingPattern, moldovan: string): string[] {
    const rank = (word: string): number => this.vocabulary.rarityOf(word) + (/[kqwy]/.test(word) ? FOREIGN_PENALTY : 0);
    return this.vocabulary
      .match(pattern)
      .filter((candidate) => this.isWrittenAs(candidate, moldovan))
      .sort((a, b) => rank(a) - rank(b));
  }

  private isWrittenAs(romanian: string, moldovan: string): boolean {
    const { output, alternatives } = this.backwards.spell(romanian, NO_CONTEXT);
    return [output, ...alternatives].some((spelling) => simplify(spelling) === simplify(moldovan));
  }
}

const hasVowel = (word: string): boolean => [...word].some(isMoldovanVowel);

function patternOf(word: string): SpellingPattern | null {
  const pattern: Array<readonly string[]> = [];
  for (let i = 0; i < word.length; ) {
    const pair = POSSIBLE[word.slice(i, i + 2)];
    const options = pair && word.length > i + 1 ? pair : POSSIBLE[word.charAt(i)];
    if (!options) return null;
    pattern.push(options);
    i += options === pair ? 2 : 1;
  }
  return pattern;
}

/** People differ in "аич / аичь", "чя / ча" and "и / ь", so these are not held against a word. */
const simplify = (word: string): string => word.replace(/(?<=[чӂ])я/g, 'а').replace(/ь/g, 'и').replace(/(?<=[чӂ])и$/, '');

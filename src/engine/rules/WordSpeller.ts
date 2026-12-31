import { capitalize, isAllCaps, isUpper } from '../text/letters';
import { Cursor, type Spelling, type SpellingRule } from './SpellingRule';
import type { WordContext } from './WordContext';

export interface SpelledWord {
  readonly output: string;
  /** Other possible spellings of the whole word; empty when the rules are sure. */
  readonly alternatives: readonly string[];
  /** The word that was meant, when it was typed without its accents. */
  readonly meaning?: string;
}

/** Anything that can spell one word in the other alphabet. */
export interface Speller {
  spell(source: string, context: WordContext): SpelledWord;
}

/** Spells one word by asking an ordered list of rules about each position. */
export class WordSpeller implements Speller {
  constructor(private readonly rules: readonly SpellingRule[]) {}

  spell(source: string, context: WordContext): SpelledWord {
    const word = source.toLowerCase();
    const shout = isAllCaps(source);
    const parts: string[] = [];
    const doubts: Array<{ part: number; options: string[] }> = [];

    for (let index = 0; index < word.length; ) {
      const spelling = this.ask(new Cursor(word, index, context));
      const start = index;
      const withCase = (output: string): string => {
        if (shout) return output.toUpperCase();
        return isUpper(source.charAt(start)) ? capitalize(output) : output;
      };
      if (spelling.alternatives) doubts.push({ part: parts.length, options: spelling.alternatives.map(withCase) });
      parts.push(withCase(spelling.output));
      index += spelling.length;
    }

    const alternatives = doubts.flatMap(({ part, options }) =>
      options.map((option) => parts.with(part, option).join('')),
    );
    return { output: parts.join(''), alternatives };
  }

  private ask(cursor: Cursor): Spelling {
    for (const rule of this.rules) {
      const spelling = rule.apply(cursor);
      if (spelling) return spelling;
    }
    return { length: 1, output: cursor.letter };
  }
}

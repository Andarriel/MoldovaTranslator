import type { WordContext } from '../rules/WordContext';
import type { SpelledWord, Speller } from '../rules/WordSpeller';
import { matchCase } from '../text/letters';
import { likelyEnding } from './grammarHints';
import type { Vocabulary } from './Vocabulary';

/** Letters that people type instead of the Romanian ones. */
const MEANT: Readonly<Record<string, readonly string[]>> = { a: ['a', 'ă', 'â'], i: ['i', 'î'], s: ['s', 'ș'], t: ['t', 'ț'] };
/** A meaning this much rarer than the best one is not worth asking about. */
const CLEARLY_RARER = 7;
/** Many people write without accents online, so the plain spelling looks more common than it is. */
const PLAIN_CLEARLY_RARER = 4;
/** Here both words really are common, with and without the accent. */
const EQUALLY_REAL = new Set(['sa', 'sau', 'ca', 'va']);

/** Romanian → Moldovan for text typed without ă, â, î, ș, ț: first finds the word that was meant. */
export class PlainRomanianSpeller implements Speller {
  constructor(
    private readonly rules: Speller,
    private readonly vocabulary: Vocabulary,
  ) {}

  spell(source: string, context: WordContext): SpelledWord {
    const [best = source, ...others] = this.likelyMeanings(source.toLowerCase(), context).map((word) => matchCase(source, word));
    const spelled = this.rules.spell(best, context);
    const alternatives = [...spelled.alternatives, ...others.map((other) => this.rules.spell(other, context).output)];
    return { output: spelled.output, meaning: best, alternatives: [...new Set(alternatives)].filter((other) => other !== spelled.output) };
  }

  /** Every known word that looks like this without its accents, the most common first. */
  static meanings(typed: string, vocabulary: Vocabulary): string[] {
    return vocabulary.match([...typed].map((letter) => MEANT[letter] ?? [letter]));
  }

  /** Only those worth considering in this place of the sentence. */
  private likelyMeanings(typed: string, context: WordContext): string[] {
    const known = PlainRomanianSpeller.meanings(typed, this.vocabulary);
    const best = this.vocabulary.rarityOf(known[0] ?? '');
    const limitFor = (word: string): number =>
      word === typed && !EQUALLY_REAL.has(typed) ? PLAIN_CLEARLY_RARER : CLEARLY_RARER;
    const likely = known.filter((word) => this.vocabulary.rarityOf(word) < best + limitFor(word));
    const ending = likelyEnding(typed, context);
    const fitting = ending ? likely.filter((word) => ending.test(word)) : [];
    return fitting.length ? fitting : likely;
  }
}

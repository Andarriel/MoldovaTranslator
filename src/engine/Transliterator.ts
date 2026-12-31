import type { CorrectionBook } from './corrections/CorrectionBook';
import type { Direction } from './Direction';
import type { WordContext } from './rules/WordContext';
import { WordSpeller } from './rules/WordSpeller';
import { matchCase } from './text/letters';
import type { Token, Tokenizer } from './text/Tokenizer';

/** A piece of translated text. Joining every `output` gives the full translation. */
export interface Segment {
  readonly source: string;
  readonly output: string;
  readonly isWord: boolean;
  /** Possible other spellings; non-empty means the word is worth checking. */
  readonly alternatives: readonly string[];
  /** True when the spelling comes from the user's own corrections. */
  readonly isCorrected: boolean;
}

export type TranslatedLine = readonly Segment[];

export const lineText = (line: TranslatedLine): string => line.map((segment) => segment.output).join('');

const HYPHEN = /^[-‐‑]$/;
const PHRASE_END = /[.!?;:,()«»„”"\n]/;

/** Turns text from one alphabet into the other, word by word. It holds no state between calls. */
export class Transliterator {
  constructor(
    readonly direction: Direction,
    private readonly tokenizer: Tokenizer,
    private readonly speller: WordSpeller,
  ) {}

  translate(text: string, corrections: CorrectionBook): TranslatedLine[] {
    return text.split(/\r\n|\r|\n/).map((line) => this.translateLine(line, corrections));
  }

  translateLine(line: string, corrections: CorrectionBook): TranslatedLine {
    const tokens = this.tokenizer.tokenize(line);
    return tokens.map((token, index) =>
      token.kind === 'word' ? this.translateWord(tokens, index, corrections) : fixedSegment(token),
    );
  }

  private translateWord(tokens: readonly Token[], index: number, corrections: CorrectionBook): Segment {
    const source = tokens[index]!.text;
    const base = { source, isWord: true };
    const spelled = this.speller.spell(source, contextOf(tokens, index));
    const corrected = corrections.find(this.direction, source);
    if (corrected !== undefined) {
      return { ...base, output: matchCase(source, corrected), alternatives: [spelled.output, ...spelled.alternatives], isCorrected: true };
    }
    return { ...base, ...spelled, isCorrected: false };
  }
}

const fixedSegment = ({ text }: Token): Segment => ({
  source: text,
  output: text,
  isWord: false,
  alternatives: [],
  isCorrected: false,
});

function contextOf(tokens: readonly Token[], index: number): WordContext {
  const joined = (step: -1 | 1): string | null => {
    const word = tokens[index + 2 * step];
    return HYPHEN.test(tokens[index + step]?.text ?? '') && word?.kind === 'word' ? word.text.toLowerCase() : null;
  };
  const previousWords: string[] = [];
  for (let i = index - 1; i >= 0 && previousWords.length < 5; i--) {
    const token = tokens[i]!;
    if (token.kind === 'separator' && PHRASE_END.test(token.text)) break;
    if (token.kind === 'word') previousWords.push(token.text.toLowerCase());
  }
  return { joinedBefore: joined(-1), joinedAfter: joined(1), previousWords };
}

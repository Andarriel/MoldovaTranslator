import type { WordContext } from './WordContext';

/** What a rule decided about the letters under the cursor. */
export interface Spelling {
  /** How many source letters were used up. */
  readonly length: number;
  readonly output: string;
  /** Other spellings that are possible here. Their presence marks the word as doubtful. */
  readonly alternatives?: readonly string[];
}

/** A position inside one lower-case word. */
export class Cursor {
  constructor(
    readonly word: string,
    readonly index: number,
    readonly context: WordContext,
  ) {}

  get letter(): string {
    return this.at(0);
  }
  get next(): string {
    return this.at(1);
  }
  get previous(): string {
    return this.at(-1);
  }
  get isFirst(): boolean {
    return this.index === 0;
  }
  at(offset: number): string {
    return this.word.charAt(this.index + offset);
  }
  startsWith(letters: string): boolean {
    return this.word.startsWith(letters, this.index);
  }
  /** True when exactly these letters are left. */
  endsWith(letters: string): boolean {
    return this.word.slice(this.index) === letters;
  }
}

/**
 * One spelling rule. Rules are asked in order and the first answer wins,
 * so special cases go before general ones.
 */
export abstract class SpellingRule {
  abstract apply(cursor: Cursor): Spelling | null;
}

/** The last resort: a plain letter-for-letter table. */
export class AlphabetRule extends SpellingRule {
  constructor(private readonly table: Readonly<Record<string, string>>) {
    super();
  }
  apply({ letter }: Cursor): Spelling {
    const plain = letter.normalize('NFD').charAt(0);
    return { length: 1, output: this.table[letter] ?? this.table[plain] ?? letter };
  }
}

/** Words, or beginnings of words, whose spelling simply has to be remembered. */
export class RememberedWordsRule extends SpellingRule {
  private readonly entries: ReadonlyArray<readonly [pattern: RegExp, output: string]>;

  /** Keys are matched at the start of a word; end a key with "$" to match the whole word. */
  constructor(words: Readonly<Record<string, string>>) {
    super();
    this.entries = Object.entries(words).map(([key, output]) => [new RegExp(`^${key}`), output]);
  }
  apply(cursor: Cursor): Spelling | null {
    if (!cursor.isFirst) return null;
    for (const [pattern, output] of this.entries) {
      const match = pattern.exec(cursor.word);
      if (match) return { length: match[0].length, output };
    }
    return null;
  }
}

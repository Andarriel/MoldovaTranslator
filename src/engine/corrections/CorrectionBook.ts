import type { Direction } from '../Direction';

/** Which word a correction is about. */
export interface CorrectedWord {
  readonly direction: Direction;
  /** The word as typed, lower-case. */
  readonly source: string;
  /**
   * True for text typed without ă, â, î, ș, ț. There "casa" may mean "casă", so what was
   * chosen for it must not touch the real word "casa" in other texts.
   */
  readonly isWithoutAccents?: boolean;
}

export interface Correction extends CorrectedWord {
  /** The spelling the user chose, lower-case unless they typed capitals inside the word. */
  readonly target: string;
}

export const correctionKey = ({ direction, source, isWithoutAccents }: CorrectedWord): string =>
  `${direction}${isWithoutAccents ? '-guessed' : ''}:${source.toLowerCase()}`;

/** The user's own spellings. Immutable: every change returns a new book. */
export class CorrectionBook {
  private readonly entries: ReadonlyMap<string, Correction>;

  constructor(corrections: Iterable<Correction> = []) {
    this.entries = new Map(Array.from(corrections, (entry) => [correctionKey(entry), entry]));
  }

  find(word: CorrectedWord): string | undefined {
    return this.entries.get(correctionKey(word))?.target;
  }

  with(correction: Correction): CorrectionBook {
    return new CorrectionBook([...this.entries.values(), { ...correction, source: correction.source.toLowerCase() }]);
  }

  without(word: CorrectedWord): CorrectionBook {
    const removed = correctionKey(word);
    return new CorrectionBook(this.list().filter((entry) => correctionKey(entry) !== removed));
  }

  merge(corrections: Iterable<Correction>): CorrectionBook {
    return new CorrectionBook([...this.entries.values(), ...corrections]);
  }

  list(): Correction[] {
    return [...this.entries.values()].sort((a, b) => a.source.localeCompare(b.source));
  }

  get size(): number {
    return this.entries.size;
  }
}

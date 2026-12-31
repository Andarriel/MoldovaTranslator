import type { Direction } from '../Direction';

export interface Correction {
  readonly direction: Direction;
  /** The word as typed, lower-case. */
  readonly source: string;
  /** The spelling the user chose, lower-case unless they typed capitals inside the word. */
  readonly target: string;
}

const keyOf = (direction: Direction, source: string): string => `${direction}:${source.toLowerCase()}`;

/** The user's own spellings. Immutable: every change returns a new book. */
export class CorrectionBook {
  private readonly entries: ReadonlyMap<string, Correction>;

  constructor(corrections: Iterable<Correction> = []) {
    this.entries = new Map(Array.from(corrections, (entry) => [keyOf(entry.direction, entry.source), entry]));
  }

  find(direction: Direction, source: string): string | undefined {
    return this.entries.get(keyOf(direction, source))?.target;
  }

  with(correction: Correction): CorrectionBook {
    return new CorrectionBook([...this.entries.values(), { ...correction, source: correction.source.toLowerCase() }]);
  }

  without(direction: Direction, source: string): CorrectionBook {
    const removed = keyOf(direction, source);
    return new CorrectionBook(this.list().filter((entry) => keyOf(entry.direction, entry.source) !== removed));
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

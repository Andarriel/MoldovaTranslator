const KEY = 'moldova-translator.hints';

export type Hint =
  /** The tour was offered on the first visit. */
  | 'tour-offered'
  /** The user no longer wants the explanation before choosing a file. */
  | 'file-help-off';

/** Remembers which explanations the user has already seen. */
export class HintMemory {
  private readonly seen: Set<string>;

  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'>) {
    this.seen = new Set(this.read());
  }

  has(hint: Hint): boolean {
    return this.seen.has(hint);
  }

  set(hint: Hint, isSeen: boolean): void {
    if (isSeen) this.seen.add(hint);
    else this.seen.delete(hint);
    try {
      this.storage.setItem(KEY, JSON.stringify([...this.seen]));
    } catch {
      // The explanation will simply be shown again next time.
    }
  }

  private read(): string[] {
    try {
      const value: unknown = JSON.parse(this.storage.getItem(KEY) ?? '[]');
      return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }
}

import type { CorrectionBook, TranslatedLine, Transliterator } from '../engine';

/** Remembers translated lines, so typing in a long text only re-translates the line being edited. */
export class TranslationCache {
  private lines = new Map<string, TranslatedLine>();

  constructor(
    private readonly transliterator: Transliterator,
    private readonly corrections: CorrectionBook,
  ) {}

  translate(text: string): TranslatedLine[] {
    const current = new Map<string, TranslatedLine>();
    const result = text.split(/\r\n|\r|\n/).map((line) => {
      const translated =
        current.get(line) ?? this.lines.get(line) ?? this.transliterator.translateLine(line, this.corrections);
      current.set(line, translated);
      return translated;
    });
    this.lines = current;
    return result;
  }
}

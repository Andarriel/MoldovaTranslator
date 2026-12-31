import { emptyWorkspace, FONT_SIZES, type Workspace } from '../app/workspace';
import { CorrectionBook, isDirection } from '../engine';
import { parseCorrections, serializeCorrections } from './correctionsFile';

/** Where the work is kept between visits. Another implementation could sync it between computers. */
export interface WorkspaceStore {
  load(): Workspace;
  /** Returns false when the browser refused to save. */
  save(workspace: Workspace): boolean;
  /** Calls back when another tab changes the corrections. Returns a function that stops listening. */
  onCorrectionsChanged(callback: (corrections: CorrectionBook) => void): () => void;
}

const TEXT_KEY = 'moldova-translator.text';
const CORRECTIONS_KEY = 'moldova-translator.corrections';

export class LocalWorkspaceStore implements WorkspaceStore {
  private savedCorrections: CorrectionBook | null = null;

  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'>) {}

  load(): Workspace {
    const saved = this.readText();
    const corrections = this.readCorrections();
    this.savedCorrections = corrections;
    return {
      ...emptyWorkspace,
      direction: isDirection(saved.direction) ? saved.direction : emptyWorkspace.direction,
      source: typeof saved.source === 'string' ? saved.source : '',
      fontSize:
        typeof saved.fontSize === 'number' && saved.fontSize >= FONT_SIZES.min && saved.fontSize <= FONT_SIZES.max
          ? saved.fontSize
          : FONT_SIZES.initial,
      corrections,
    };
  }

  save({ direction, source, fontSize, corrections }: Workspace): boolean {
    try {
      // Corrections are written only when they changed, so an idle tab cannot overwrite newer ones.
      if (corrections !== this.savedCorrections) {
        this.storage.setItem(CORRECTIONS_KEY, serializeCorrections(corrections.list()));
        this.savedCorrections = corrections;
      }
      this.storage.setItem(TEXT_KEY, JSON.stringify({ direction, source, fontSize }));
      return true;
    } catch {
      return false;
    }
  }

  onCorrectionsChanged(callback: (corrections: CorrectionBook) => void): () => void {
    const listener = (event: StorageEvent): void => {
      if (event.key !== CORRECTIONS_KEY) return;
      this.savedCorrections = this.readCorrections();
      callback(this.savedCorrections);
    };
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  }

  private readText(): Record<string, unknown> {
    try {
      const value: unknown = JSON.parse(this.storage.getItem(TEXT_KEY) ?? '{}');
      return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }

  private readCorrections(): CorrectionBook {
    try {
      return new CorrectionBook(parseCorrections(this.storage.getItem(CORRECTIONS_KEY) ?? '[]'));
    } catch {
      return new CorrectionBook();
    }
  }
}

import type { WordDocument } from '../documents/WordDocument';
import { CorrectionBook, directionOf, opposite, type CorrectedWord, type Correction, type Direction } from '../engine';

export const FONT_SIZES = { min: 15, max: 33, step: 2, initial: 21 } as const;

/** A Word file being translated. The typed text waits underneath until the file is closed. */
export interface OpenDocument {
  readonly name: string;
  readonly direction: Direction;
  readonly content: WordDocument;
}

/** Everything the user is working on. */
export interface Workspace {
  readonly direction: Direction;
  readonly source: string;
  readonly fontSize: number;
  readonly corrections: CorrectionBook;
  /** The text before the last "clear", so it can be brought back. */
  readonly cleared: string | null;
  /** The text before the last language swap: swapping straight back must not lose anything. */
  readonly beforeSwap: { readonly source: string; readonly swappedTo: string } | null;
  /** Whether to guess ă, â, î, ș, ț when the text was typed without them. */
  readonly restoreAccents: boolean;
  /** Not kept between visits: the file itself is on the user's computer. */
  readonly document: OpenDocument | null;
  /** The user's own work, put aside while the tour plays with sample text. */
  readonly beforeTour: Workspace | null;
}

/** What a lesson of the tour puts on the screen. */
export type DemoScene = Partial<Pick<Workspace, 'source' | 'document'>>;

export type WorkspaceAction =
  | { type: 'edit'; source: string }
  | { type: 'clear' }
  | { type: 'restore' }
  | { type: 'swap'; translation: string }
  | { type: 'open-document'; name: string; content: WordDocument }
  | { type: 'close-document' }
  | { type: 'set-restore-accents'; isOn: boolean }
  | { type: 'resize'; by: number }
  | { type: 'correct'; correction: Correction }
  | { type: 'forget'; word: CorrectedWord }
  | { type: 'import'; corrections: readonly Correction[] }
  | { type: 'reset-scene'; scene: DemoScene }
  | { type: 'show-scene'; scene: DemoScene }
  | { type: 'end-tour' }
  | { type: 'corrections-changed-elsewhere'; corrections: CorrectionBook };

export const emptyWorkspace: Workspace = {
  direction: 'ro-md',
  source: '',
  fontSize: FONT_SIZES.initial,
  corrections: new CorrectionBook(),
  cleared: null,
  beforeSwap: null,
  restoreAccents: true,
  document: null,
  beforeTour: null,
};

export function updateWorkspace(state: Workspace, action: WorkspaceAction): Workspace {
  switch (action.type) {
    case 'edit':
      return { ...state, source: action.source, cleared: null };
    case 'clear':
      return state.source ? { ...state, source: '', cleared: state.source } : state;
    case 'restore':
      return state.cleared === null ? state : { ...state, source: state.cleared, cleared: null };
    case 'open-document': {
      const { name, content } = action;
      return { ...state, document: { name, content, direction: directionOf(content.lines.join('\n')) } };
    }
    case 'close-document':
      return { ...state, document: null };
    case 'swap': {
      if (state.document) {
        // The text of a file is fixed, so only the direction of translation changes.
        return { ...state, document: { ...state.document, direction: opposite(state.document.direction) } };
      }
      const isUntouched = state.beforeSwap?.swappedTo === state.source;
      const source = isUntouched && state.beforeSwap ? state.beforeSwap.source : action.translation;
      return {
        ...state,
        direction: opposite(state.direction),
        source,
        cleared: null,
        beforeSwap: { source: state.source, swappedTo: source },
      };
    }
    case 'set-restore-accents':
      return { ...state, restoreAccents: action.isOn };
    case 'resize':
      return { ...state, fontSize: Math.min(FONT_SIZES.max, Math.max(FONT_SIZES.min, state.fontSize + action.by)) };
    case 'correct':
      return { ...state, corrections: state.corrections.with(action.correction) };
    case 'forget':
      return { ...state, corrections: state.corrections.without(action.word) };
    case 'import':
      return { ...state, corrections: state.corrections.merge(action.corrections) };
    case 'reset-scene': {
      const beforeTour = state.beforeTour ?? state;
      return { ...emptyWorkspace, fontSize: beforeTour.fontSize, ...action.scene, beforeTour };
    }
    case 'show-scene':
      return state.beforeTour ? { ...state, ...action.scene } : state;
    case 'end-tour':
      return state.beforeTour ?? state;
    case 'corrections-changed-elsewhere':
      return state.beforeTour
        ? { ...state, beforeTour: { ...state.beforeTour, corrections: action.corrections } }
        : { ...state, corrections: action.corrections };
  }
}

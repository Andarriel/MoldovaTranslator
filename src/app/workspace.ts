import { CorrectionBook, opposite, type Correction, type Direction } from '../engine';

export const FONT_SIZES = { min: 15, max: 33, step: 2, initial: 21 } as const;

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
}

export type WorkspaceAction =
  | { type: 'edit'; source: string }
  | { type: 'clear' }
  | { type: 'restore' }
  | { type: 'swap'; translation: string }
  | { type: 'resize'; by: number }
  | { type: 'correct'; correction: Correction }
  | { type: 'forget'; direction: Direction; source: string }
  | { type: 'import'; corrections: readonly Correction[] }
  | { type: 'corrections-changed-elsewhere'; corrections: CorrectionBook };

export const emptyWorkspace: Workspace = {
  direction: 'ro-md',
  source: '',
  fontSize: FONT_SIZES.initial,
  corrections: new CorrectionBook(),
  cleared: null,
  beforeSwap: null,
};

export function updateWorkspace(state: Workspace, action: WorkspaceAction): Workspace {
  switch (action.type) {
    case 'edit':
      return { ...state, source: action.source, cleared: null };
    case 'clear':
      return state.source ? { ...state, source: '', cleared: state.source } : state;
    case 'restore':
      return state.cleared === null ? state : { ...state, source: state.cleared, cleared: null };
    case 'swap': {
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
    case 'resize':
      return { ...state, fontSize: Math.min(FONT_SIZES.max, Math.max(FONT_SIZES.min, state.fontSize + action.by)) };
    case 'correct':
      return { ...state, corrections: state.corrections.with(action.correction) };
    case 'forget':
      return { ...state, corrections: state.corrections.without(action.direction, action.source) };
    case 'import':
      return { ...state, corrections: state.corrections.merge(action.corrections) };
    case 'corrections-changed-elsewhere':
      return { ...state, corrections: action.corrections };
  }
}

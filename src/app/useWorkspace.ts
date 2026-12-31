import { useEffect, useMemo, useReducer, useRef, useState, type Dispatch } from 'react';
import { createDocument } from '../documents/newDocument';
import { createTransliterators, lacksAccents, lineText, type Direction, type TranslatedLine } from '../engine';
import type { WorkspaceStore } from '../storage/WorkspaceStore';
import { TranslationCache } from './TranslationCache';
import { useVocabulary } from './useVocabulary';
import { updateWorkspace, type Workspace, type WorkspaceAction } from './workspace';

const SAVE_DELAY_MS = 300;

export interface WorkspaceView {
  readonly workspace: Workspace;
  /** The direction and text on screen: those of the open document, or else of the typed text. */
  readonly direction: Direction;
  readonly text: string;
  readonly lines: readonly TranslatedLine[];
  /** True when the Romanian text on screen was typed without ă, â, î, ș, ț. */
  readonly isWithoutAccents: boolean;
  readonly isSaved: boolean;
  /** The translation as a Word file. */
  readonly toWordFile: () => Uint8Array<ArrayBuffer>;
  readonly dispatch: Dispatch<WorkspaceAction>;
}

/** Connects the workspace to the engine and keeps it saved. */
export function useWorkspace(store: WorkspaceStore): WorkspaceView {
  const [workspace, dispatch] = useReducer(updateWorkspace, store, (initial) => initial.load());
  const [isSaved, setIsSaved] = useState(true);
  // What the tour shows is never saved.
  const own = workspace.beforeTour ?? workspace;
  const latest = useRef(own);
  latest.current = own;

  const vocabulary = useVocabulary();
  const { document, corrections, restoreAccents } = workspace;
  const { direction } = document ?? workspace;
  const text = useMemo(() => document?.content.lines.join('\n') ?? workspace.source, [document?.content, workspace.source]);
  const isWithoutAccents = useMemo(
    () => direction === 'ro-md' && vocabulary !== null && lacksAccents(text, vocabulary),
    [direction, vocabulary, text],
  );
  const transliterator = useMemo(
    () => createTransliterators({ vocabulary, restoreAccents: isWithoutAccents && restoreAccents })[direction],
    [vocabulary, isWithoutAccents, restoreAccents, direction],
  );
  const cache = useMemo(() => new TranslationCache(transliterator, corrections), [transliterator, corrections]);
  const lines = useMemo(() => cache.translate(text), [cache, text]);

  const toWordFile = (): Uint8Array<ArrayBuffer> => {
    const canCheckSpelling = direction === 'md-ro';
    if (!document) return createDocument(lines.map(lineText), { canCheckSpelling });
    const translateLine = (line: string): TranslatedLine => transliterator.translateLine(line, corrections);
    return document.content.save({ translateLine, canCheckSpelling });
  };

  useEffect(() => {
    const timer = setTimeout(() => setIsSaved(store.save(own)), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [store, own]);

  useEffect(() => {
    // Closing the tab must not lose the last words typed.
    const saveNow = (): void => void store.save(latest.current);
    window.addEventListener('pagehide', saveNow);
    const stopListening = store.onCorrectionsChanged((corrections) =>
      dispatch({ type: 'corrections-changed-elsewhere', corrections }),
    );
    return () => {
      window.removeEventListener('pagehide', saveNow);
      stopListening();
    };
  }, [store]);

  return { workspace, direction, text, lines, isWithoutAccents, isSaved, toWordFile, dispatch };
}

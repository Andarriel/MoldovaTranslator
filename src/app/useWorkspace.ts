import { useEffect, useMemo, useReducer, useRef, useState, type Dispatch } from 'react';
import { transliterators, type TranslatedLine } from '../engine';
import type { WorkspaceStore } from '../storage/WorkspaceStore';
import { TranslationCache } from './TranslationCache';
import { updateWorkspace, type Workspace, type WorkspaceAction } from './workspace';

const SAVE_DELAY_MS = 300;

export interface WorkspaceView {
  readonly workspace: Workspace;
  readonly lines: readonly TranslatedLine[];
  readonly isSaved: boolean;
  readonly dispatch: Dispatch<WorkspaceAction>;
}

/** Connects the workspace to the engine and keeps it saved. */
export function useWorkspace(store: WorkspaceStore): WorkspaceView {
  const [workspace, dispatch] = useReducer(updateWorkspace, store, (initial) => initial.load());
  const [isSaved, setIsSaved] = useState(true);
  const latest = useRef(workspace);
  latest.current = workspace;

  const cache = useMemo(
    () => new TranslationCache(transliterators[workspace.direction], workspace.corrections),
    [workspace.direction, workspace.corrections],
  );
  const lines = useMemo(() => cache.translate(workspace.source), [cache, workspace.source]);

  useEffect(() => {
    const timer = setTimeout(() => setIsSaved(store.save(workspace)), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [store, workspace]);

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

  return { workspace, lines, isSaved, dispatch };
}

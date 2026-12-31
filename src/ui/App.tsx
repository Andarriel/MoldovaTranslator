import { useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { DocumentError, WordDocument } from '../documents/WordDocument';
import { useWorkspace } from '../app/useWorkspace';
import { FONT_SIZES } from '../app/workspace';
import { lineText, type CorrectedWord, type Segment } from '../engine';
import type { WorkspaceStore } from '../storage/WorkspaceStore';
import { copyText, readText } from './clipboard';
import { CorrectionsDialog } from './CorrectionsDialog';
import { download } from './download';
import { HelpDialog } from './HelpDialog';
import { Icon } from './Icon';
import { LANGUAGES, plural, strings, WORDS } from './strings';
import { isWorthChecking, TargetSheet } from './TargetSheet';
import { Toolbar } from './Toolbar';
import { useFileDrop } from './useFileDrop';
import { useOfflineReady } from './useOfflineReady';
import { WordPanel } from './WordPanel';

const MESSAGE_MS = 7000;
const WORD_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function App({ store }: { readonly store: WorkspaceStore }): JSX.Element {
  const { workspace, direction, text, lines, isWithoutAccents, isSaved, toWordFile, dispatch } = useWorkspace(store);
  const { fontSize, corrections, document } = workspace;
  const cleared = document ? null : workspace.cleared;
  const [selected, setSelected] = useState<Segment | null>(null);
  const [openDialog, setOpenDialog] = useState<'corrections' | 'help' | null>(null);
  const [message, setMessage] = useState('');
  const sourceField = useRef<HTMLTextAreaElement>(null);
  const isOfflineReady = useOfflineReady();

  const isEmpty = text.trim() === '';
  const wordCount = useMemo(() => lines.reduce((sum, line) => sum + line.filter((s) => s.isWord).length, 0), [lines]);
  const doubtful = useMemo(() => {
    const words = new Map<string, Segment>();
    for (const segment of lines.flat()) {
      const key = segment.source.toLowerCase();
      if (isWorthChecking(segment) && !words.has(key)) words.set(key, segment);
    }
    return [...words.values()];
  }, [lines]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [message]);

  const openFile = async (file: File): Promise<void> => {
    setSelected(null);
    try {
      const content = WordDocument.open(new Uint8Array(await file.arrayBuffer()));
      dispatch({ type: 'open-document', name: file.name, content });
      setMessage(strings.document.opened);
    } catch (error) {
      setMessage(strings.document.problems[error instanceof DocumentError ? error.problem : 'not-word']);
    }
  };
  const closeDocument = (): void => {
    setSelected(null);
    setMessage('');
    dispatch({ type: 'close-document' });
  };
  const saveFile = (): void => {
    const fileName = strings.document.fileName(document?.name ?? null, LANGUAGES[direction].target);
    download(toWordFile(), fileName, WORD_TYPE);
    setMessage(strings.document.downloaded);
  };
  useFileDrop((file) => void openFile(file));

  const edit = (text: string): void => {
    setSelected(null);
    dispatch({ type: 'edit', source: text });
  };
  const paste = async (): Promise<void> => {
    const text = await readText();
    const field = sourceField.current;
    field?.focus();
    if (text === null || !field) return setMessage(strings.pasteFailed);
    const { value, selectionStart, selectionEnd } = field;
    edit(value.slice(0, selectionStart) + text + value.slice(selectionEnd));
    setMessage(strings.pasted);
  };
  const copy = async (): Promise<void> => {
    setMessage((await copyText(lines.map(lineText).join('\n'))) ? strings.copied : strings.copyFailed);
  };
  const swap = (): void => {
    setSelected(null);
    dispatch({ type: 'swap', translation: lines.map(lineText).join('\n') });
  };
  const clear = (): void => {
    setSelected(null);
    setMessage('');
    dispatch({ type: 'clear' });
    sourceField.current?.focus();
  };
  const saveWord = (word: Segment, spelling: string): void => {
    const correction = {
      direction,
      source: word.source,
      target: withoutCaseOf(word.source, spelling),
      ...(isWithoutAccents && workspace.restoreAccents && { isWithoutAccents }),
    };
    dispatch({ type: 'correct', correction });
    setSelected(null);
    setMessage(strings.remembered);
  };
  const forget = (word: CorrectedWord): void => {
    dispatch({ type: 'forget', word });
    setSelected(null);
    setMessage(strings.forgotten);
  };

  return (
    <div className="app" style={{ '--text-size': `${fontSize}px` } as React.CSSProperties}>
      <header className="title-bar">
        <Icon name="app" size={26} />
        <h1>{strings.title}</h1>
        <span className="spacer" />
        <span role="status">
          {message || (document ? strings.document.status : cleared !== null ? strings.cleared : isSaved ? strings.saved : strings.notSaved)}
        </span>
        {cleared !== null && (
          <button type="button" className="restore" onClick={() => dispatch({ type: 'restore' })}>{strings.restore}</button>
        )}
      </header>

      <Toolbar
        hasText={!isEmpty}
        hasDocument={document !== null}
        onOpen={(file) => void openFile(file)}
        onSave={saveFile}
        onPaste={() => void paste()}
        onCopy={() => void copy()}
        onSwap={swap}
        onClear={clear}
        onResize={(steps) => dispatch({ type: 'resize', by: steps * FONT_SIZES.step })}
        onOpenCorrections={() => setOpenDialog('corrections')}
        onOpenHelp={() => setOpenDialog('help')}
      />

      <div className="desk">
        <main className="sheets">
          <section className="sheet">
            <h2>
              <label htmlFor="source">{LANGUAGES[direction].source}</label>
              {document && (
                <>
                  <span className="file-name" title={document.name}>{document.name}</span>
                  <button type="button" className="close-file" onClick={closeDocument}>{strings.document.close}</button>
                </>
              )}
            </h2>
            <textarea
              id="source"
              ref={sourceField}
              className="paper"
              value={text}
              readOnly={document !== null}
              title={document ? strings.document.readOnly : undefined}
              onChange={(event) => edit(event.target.value)}
              placeholder={strings.sourcePlaceholder}
              lang={direction === 'ro-md' ? 'ro' : 'ro-Cyrl'}
              spellCheck={false}
              autoFocus
            />
          </section>
          <section className="sheet">
            <h2>{LANGUAGES[direction].target}</h2>
            <TargetSheet
              lines={lines}
              isEmpty={isEmpty}
              selected={selected?.source.toLowerCase() ?? null}
              onSelect={setSelected}
            />
          </section>
        </main>
        <WordPanel
          doubtful={doubtful}
          selected={selected}
          isEmpty={isEmpty}
          restoreAccents={isWithoutAccents ? workspace.restoreAccents : null}
          onRestoreAccents={(isOn) => {
            setSelected(null);
            dispatch({ type: 'set-restore-accents', isOn });
          }}
          onSelect={setSelected}
          onSave={saveWord}
          onForget={forget}
          onCancel={() => setSelected(null)}
        />
      </div>

      <footer className="status-bar">
        <span>Слов: {wordCount}</span>
        <span>Проверить: {plural(doubtful.length, WORDS)}</span>
        {isOfflineReady && <span>{strings.offline}</span>}
      </footer>

      {openDialog === 'corrections' && (
        <CorrectionsDialog
          corrections={corrections}
          onForget={forget}
          onImport={(imported) => dispatch({ type: 'import', corrections: imported })}
          onClose={() => setOpenDialog(null)}
        />
      )}
      {openDialog === 'help' && <HelpDialog onClose={() => setOpenDialog(null)} />}
    </div>
  );
}

/** "Сяра" typed for "Seara" is stored as "сяра", so it also fits "seara" and "SEARA". */
function withoutCaseOf(source: string, spelling: string): string {
  return source === source.toLowerCase() ? spelling : spelling.toLowerCase();
}

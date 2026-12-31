import { useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { DocumentError, WordDocument } from '../documents/WordDocument';
import { useSiteUpdate } from '../app/useSiteUpdate';
import { useWorkspace } from '../app/useWorkspace';
import { FONT_SIZES } from '../app/workspace';
import { lineText, type CorrectedWord, type Segment } from '../engine';
import type { HintMemory } from '../storage/HintMemory';
import type { WorkspaceStore } from '../storage/WorkspaceStore';
import type { LessonId } from '../tour/lessons';
import { Tour } from '../tour/Tour';
import { AboutDialog } from './AboutDialog';
import { copyText, readText } from './clipboard';
import { CorrectionsDialog } from './CorrectionsDialog';
import { download } from './download';
import { HelpDialog } from './HelpDialog';
import { Icon } from './Icon';
import { OpenFileDialog } from './OpenFileDialog';
import { StartChoices } from './StartChoices';
import { LANGUAGES, plural, strings, WORDS } from './strings';
import { isWorthChecking, TargetSheet } from './TargetSheet';
import { Toolbar } from './Toolbar';
import { useFileDrop } from './useFileDrop';
import { useOfflineReady } from './useOfflineReady';
import { WelcomeDialog } from './WelcomeDialog';
import { WordPanel } from './WordPanel';

const MESSAGE_MS = 9000;
/** Old .doc files can be chosen too, so that the user is told what to do with them. */
const WORD_FILES = '.docx,.doc';
const WORD_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

interface AppProps {
  readonly store: WorkspaceStore;
  readonly hints: HintMemory;
}

type OpenDialog = 'welcome' | 'open-file' | 'corrections' | 'help' | 'about';

export function App({ store, hints }: AppProps): JSX.Element {
  const { workspace, direction, text, lines, isWithoutAccents, isSaved, toWordFile, dispatch } = useWorkspace(store);
  const { fontSize, corrections, document } = workspace;
  const cleared = document ? null : workspace.cleared;
  const [selected, setSelected] = useState<Segment | null>(null);
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(hints.has('tour-offered') ? null : 'welcome');
  /** The lesson being shown, 'all' for the whole tour, or null. */
  const [tour, setTour] = useState<LessonId | 'all' | null>(null);
  const [message, setMessage] = useState('');
  const sourceField = useRef<HTMLTextAreaElement>(null);
  const fileField = useRef<HTMLInputElement>(null);
  const isOfflineReady = useOfflineReady();
  const isUpdateWaiting = useSiteUpdate(document !== null || tour !== null || openDialog !== null);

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
    setMessage(strings.document.downloaded(fileName));
  };
  useFileDrop((file) => {
    if (tour) return;
    setOpenDialog(null);
    void openFile(file);
  });
  const chooseFile = (): void => fileField.current?.click();
  const startOpening = (): void => (hints.has('file-help-off') ? chooseFile() : setOpenDialog('open-file'));

  const startTour = (lesson: LessonId | null): void => {
    hints.set('tour-offered', true);
    setOpenDialog(null);
    setMessage('');
    setTour(lesson ?? 'all');
  };
  const endTour = (): void => {
    setTour(null);
    setSelected(null);
    setMessage('');
    dispatch({ type: 'end-tour' });
  };
  const postponeTour = (): void => {
    hints.set('tour-offered', true);
    setOpenDialog(null);
    setMessage(strings.tour.offerLater);
  };

  const edit = (text: string): void => {
    setSelected(null);
    dispatch({ type: 'edit', source: text });
  };
  const paste = async (): Promise<void> => {
    const text = await readText();
    const field = sourceField.current;
    field?.focus();
    if (text === null || !field) return setMessage(strings.pasteFailed);
    if (!text.trim()) return setMessage(strings.nothingCopied);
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
    <>
      <div className="app" inert={tour !== null} style={{ '--text-size': `${fontSize}px` } as React.CSSProperties}>
        <header className="title-bar">
          <Icon name="app" size={26} />
          <h1>{strings.title}</h1>
          <span className="spacer" />
          <span>{document ? strings.document.status : cleared !== null ? strings.cleared : isSaved ? strings.saved : strings.notSaved}</span>
          {cleared !== null && (
            <button type="button" className="restore" onClick={() => dispatch({ type: 'restore' })}>{strings.restore}</button>
          )}
        </header>

        <Toolbar
          hasText={!isEmpty}
          hasDocument={document !== null}
          onOpen={startOpening}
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
          <main className="sheets" data-tour="sheets">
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
              <div className="sheet-body">
                <textarea
                  id="source"
                  data-tour="source"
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
                {text === '' && <StartChoices onPaste={() => void paste()} onOpen={startOpening} />}
              </div>
            </section>
            <section className="sheet" data-tour="translation">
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

        {isUpdateWaiting && (
          <div className="update-bar" role="status">
            <Icon name="tip" size={24} />
            <p>{document ? strings.update.readyWithDocument : strings.update.ready}</p>
            <button type="button" className="button" onClick={() => window.location.reload()}>{strings.update.open}</button>
          </div>
        )}
        <footer className="status-bar">
          <span>Слов: {wordCount}</span>
          <span>Проверить: {plural(doubtful.length, WORDS)}</span>
          {isOfflineReady && <span>{strings.offline}</span>}
          <button type="button" onClick={() => setOpenDialog('about')}>{strings.about.title}</button>
        </footer>

        <input
          ref={fileField}
          id="word-file"
          type="file"
          accept={WORD_FILES}
          hidden
          onChange={({ target }) => {
            const file = target.files?.[0];
            if (file) void openFile(file);
            // Choosing the same file again must also work.
            target.value = '';
          }}
        />
        <div role="status">
          {message && (
            <div className="message" key={message}>
              <Icon name="tip" size={26} />
              <p>{message}</p>
              <button type="button" aria-label={strings.close} onClick={() => setMessage('')}><Icon name="close" size={14} /></button>
            </div>
          )}
        </div>

        {openDialog === 'welcome' && <WelcomeDialog onStart={() => startTour(null)} onClose={postponeTour} />}
        {openDialog === 'open-file' && (
          <OpenFileDialog
            onChoose={(skipNextTime) => {
              hints.set('file-help-off', skipNextTime);
              setOpenDialog(null);
              chooseFile();
            }}
            onClose={() => setOpenDialog(null)}
          />
        )}
        {openDialog === 'corrections' && (
          <CorrectionsDialog
            corrections={corrections}
            onForget={forget}
            onImport={(imported) => dispatch({ type: 'import', corrections: imported })}
            onClose={() => setOpenDialog(null)}
          />
        )}
        {openDialog === 'about' && <AboutDialog onClose={() => setOpenDialog(null)} />}
        {openDialog === 'help' && <HelpDialog onPlay={startTour} onClose={() => setOpenDialog(null)} />}
      </div>
      {tour && (
        <Tour
          only={tour === 'all' ? null : tour}
          onReset={(scene) => {
            setSelected(null);
            setMessage('');
            dispatch({ type: 'reset-scene', scene });
          }}
          onShow={(scene) => dispatch({ type: 'show-scene', scene })}
          onClose={endTour}
        />
      )}
    </>
  );
}

/** "Сяра" typed for "Seara" is stored as "сяра", so it also fits "seara" and "SEARA". */
function withoutCaseOf(source: string, spelling: string): string {
  return source === source.toLowerCase() ? spelling : spelling.toLowerCase();
}

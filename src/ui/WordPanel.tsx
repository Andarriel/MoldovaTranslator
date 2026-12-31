import { useEffect, useRef, useState, type FormEvent, type JSX } from 'react';
import type { CorrectedWord, Segment } from '../engine';
import { Icon } from './Icon';
import { strings } from './strings';

interface WordPanelProps {
  readonly doubtful: readonly Segment[];
  readonly selected: Segment | null;
  readonly isEmpty: boolean;
  /** Null when the text has its accents and there is nothing to restore. */
  readonly restoreAccents: boolean | null;
  readonly onRestoreAccents: (isOn: boolean) => void;
  readonly onSelect: (word: Segment) => void;
  readonly onSave: (word: Segment, spelling: string) => void;
  readonly onForget: (word: CorrectedWord) => void;
  readonly onCancel: () => void;
}

export function WordPanel(props: WordPanelProps): JSX.Element {
  const { doubtful, selected, isEmpty, restoreAccents, onRestoreAccents, onSelect } = props;
  const text = strings.panel;
  return (
    <aside className="panel" aria-label={text.title} data-tour="panel">
      <h2>{text.title}</h2>
      {restoreAccents !== null && (
        <div className="notice">
          <p>{text.noAccents}</p>
          <label className="option">
            <input type="checkbox" checked={restoreAccents} onChange={(event) => onRestoreAccents(event.target.checked)} />
            {text.restoreAccents}
          </label>
        </div>
      )}
      {doubtful.length > 0 ? (
        <>
          <p>{text.intro}</p>
          <ul className="word-list">
            {doubtful.map((word) => (
              <li key={word.source}>
                <button type="button" onClick={() => onSelect(word)} aria-pressed={selected?.source === word.source}>
                  <span>{word.source}</span>
                  <b>{word.output}</b>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="all-clear">
          {isEmpty ? text.empty : <><Icon name="ok" size={20} /> {text.nothing}</>}
        </p>
      )}
      {selected ? <WordEditor key={selected.source} {...props} word={selected} /> : !isEmpty && <p>{text.anyWord}</p>}
    </aside>
  );
}

function WordEditor({ word, onSave, onForget, onCancel }: WordPanelProps & { readonly word: Segment }): JSX.Element {
  const [spelling, setSpelling] = useState(word.output);
  const form = useRef<HTMLFormElement>(null);
  const text = strings.panel;
  const options = [...new Set([word.output, ...word.alternatives])];

  // On a phone the panel is below the text, so the editor would open out of sight.
  // The braces matter: newer browsers return a promise here, which React would take for a clean-up function.
  useEffect(() => {
    form.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (spelling.trim()) onSave(word, spelling.trim());
  };

  return (
    <form ref={form} className="word-editor" onSubmit={submit} onKeyDown={(event) => event.key === 'Escape' && onCancel()}>
      <h3>{text.question(word.source)}</h3>
      {options.length > 1 && (
        <div data-tour="spellings">
          {options.map((option) => (
            <label key={option} className="option">
              <input type="radio" name="spelling" checked={spelling === option} onChange={() => setSpelling(option)} />
              {option}
            </label>
          ))}
        </div>
      )}
      <label className="own" htmlFor="own-spelling">{text.own}</label>
      <input
        id="own-spelling"
        type="text"
        value={spelling}
        onChange={(event) => setSpelling(event.target.value)}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
      <div className="buttons">
        <button type="submit" className="button default" data-tour="remember" disabled={!spelling.trim()}>{text.save}</button>
        <button type="button" className="button" onClick={onCancel}>{text.cancel}</button>
        {word.correctedBy && (
          <button type="button" className="button" onClick={() => word.correctedBy && onForget(word.correctedBy)}>{text.forget}</button>
        )}
      </div>
    </form>
  );
}

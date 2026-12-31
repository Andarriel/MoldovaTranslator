import { useState, type ChangeEvent, type JSX } from 'react';
import type { Correction, CorrectionBook } from '../engine';
import { parseCorrections, serializeCorrections } from '../storage/correctionsFile';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { strings } from './strings';

interface CorrectionsDialogProps {
  readonly corrections: CorrectionBook;
  readonly onForget: (correction: Correction) => void;
  readonly onImport: (corrections: readonly Correction[]) => void;
  readonly onClose: () => void;
}

export function CorrectionsDialog({ corrections, onForget, onImport, onClose }: CorrectionsDialogProps): JSX.Element {
  const [message, setMessage] = useState('');
  const text = strings.book;
  const list = corrections.list();

  const importFile = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const imported = parseCorrections(await file.text());
      onImport(imported);
      setMessage(text.imported(imported.length));
    } catch {
      setMessage(text.importFailed);
    }
    input.value = '';
  };

  return (
    <Dialog title={strings.corrections} onClose={onClose}>
      <p>{list.length ? text.intro : text.empty}</p>
      {list.length > 0 && (
        <ul className="book">
          {list.map((entry) => (
            <li key={`${entry.direction}:${entry.source}`}>
              <span>{entry.source}</span>
              <b>{entry.target}</b>
              <button type="button" aria-label={text.remove(entry.source)} title={text.remove(entry.source)} onClick={() => onForget(entry)}>
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="buttons">
        <button type="button" className="button" disabled={!list.length} onClick={() => download(serializeCorrections(list))}>
          {text.export}
        </button>
        <label className="button file">
          {text.import}
          <input type="file" accept=".json,application/json" onChange={(event) => void importFile(event)} />
        </label>
      </div>
      <p role="status">{message}</p>
    </Dialog>
  );
}

function download(content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: strings.book.fileName });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

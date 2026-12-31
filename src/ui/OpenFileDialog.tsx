import { useState, type JSX } from 'react';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { strings } from './strings';

interface OpenFileDialogProps {
  readonly onChoose: (skipNextTime: boolean) => void;
  readonly onClose: () => void;
}

/** Explains which file to look for, because the browser's own window explains nothing. */
export function OpenFileDialog({ onChoose, onClose }: OpenFileDialogProps): JSX.Element {
  const [skip, setSkip] = useState(false);
  const text = strings.openFile;
  const [where, look, safe] = text.points;
  return (
    <Dialog title={text.title} onClose={onClose}>
      <p>{text.intro}</p>
      <ol className="points">
        <li><b>{where[0]}</b> {where[1]}</li>
        <li className="with-picture"><span><b>{look[0]}</b> {look[1]}</span> <Icon name="wordFile" size={48} /></li>
        <li><b>{safe[0]}</b> {safe[1]}</li>
      </ol>
      <p>{text.drop}</p>
      <label className="option">
        <input type="checkbox" checked={skip} onChange={(event) => setSkip(event.target.checked)} />
        {text.skip}
      </label>
      <div className="buttons">
        <button type="button" className="button default" autoFocus onClick={() => onChoose(skip)}>{text.choose}</button>
        <button type="button" className="button" onClick={onClose}>{text.cancel}</button>
      </div>
    </Dialog>
  );
}

import type { JSX } from 'react';
import { Icon } from './Icon';
import { strings } from './strings';

/** Shown on the empty sheet, so that nobody has to guess what to do first. */
export function StartChoices({ onPaste, onOpen }: { readonly onPaste: () => void; readonly onOpen: () => void }): JSX.Element {
  const text = strings.start;
  return (
    <div className="start">
      <p>{text.or}</p>
      <button type="button" onClick={onPaste}>
        <Icon name="paste" size={36} />
        <span><b>{text.paste}</b> <small>{text.pasteHow}</small></span>
      </button>
      <button type="button" onClick={onOpen}>
        <Icon name="wordFile" size={36} />
        <span><b>{text.open}</b> <small>{text.openHow}</small></span>
      </button>
    </div>
  );
}

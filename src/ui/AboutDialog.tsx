import type { JSX } from 'react';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { strings } from './strings';

export function AboutDialog({ onClose }: { readonly onClose: () => void }): JSX.Element {
  const text = strings.about;
  return (
    <Dialog title={text.title} onClose={onClose}>
      <div className="welcome">
        <Icon name="app" size={64} />
        <p>{text.purpose}</p>
      </div>
      <ul className="authors">
        {text.authors.map(({ name, link, work }) => (
          <li key={name}>
            <Icon name="medal" size={64} />
            <a href={link} target="_blank" rel="noreferrer">{name}</a>
            <span>{work}</span>
          </li>
        ))}
      </ul>
      <p className="dedication">{text.dedication}</p>
      <div className="buttons">
        <button type="button" className="button default" onClick={onClose}>{strings.close}</button>
      </div>
      <small>
        {text.wordList} <a href="./vocabulary-credits.txt" target="_blank" rel="noreferrer">{text.wordListLink}</a>
      </small>
    </Dialog>
  );
}

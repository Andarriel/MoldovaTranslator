import type { JSX } from 'react';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import photo from './images/andarriel.webp';
import { Mascot } from './Mascot';
import { strings } from './strings';

export function AboutDialog({ onClose }: { readonly onClose: () => void }): JSX.Element {
  const text = strings.about;
  return (
    <Dialog title={text.title} onClose={onClose}>
      <Authors />
      {text.story.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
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

/** Looks like choosing a user when Windows XP starts, with Claude on top of the author's head. */
const Authors = (): JSX.Element => (
  <div className="login-screen">
    <div className="user">
      <div className="user-picture">
        <img src={photo} alt={strings.about.picture} width="112" height="112" />
        <Mascot />
        <span className="speech">{strings.about.speech}</span>
      </div>
      <p>
        <a href="https://github.com/Andarriel" target="_blank" rel="noreferrer">Andarriel</a>
        <span>
          {strings.about.and} <a href="https://claude.ai" target="_blank" rel="noreferrer">Claude</a>
        </span>
      </p>
    </div>
    {/* Where Windows XP has its button to turn off the computer. */}
    <a className="source-code" href="https://github.com/Andarriel/MoldovaTranslator" target="_blank" rel="noreferrer">
      <span><Icon name="github" size={20} /></span>
      {strings.about.sourceCode}
    </a>
  </div>
);

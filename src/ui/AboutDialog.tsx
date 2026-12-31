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
      <Scene />
      <p className="authors">
        <a href="https://github.com/Andarriel" target="_blank" rel="noreferrer">Andarriel</a> {text.and}{' '}
        <a href="https://claude.ai" target="_blank" rel="noreferrer">Claude</a>
      </p>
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

/** The author with Claude on top of the head, on a certain well-known green hill. */
const Scene = (): JSX.Element => (
  <div className="scene" role="img" aria-label={strings.about.picture}>
    <svg className="landscape" viewBox="0 0 520 250" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#2f78dd" /><stop offset="1" stopColor="#bfe0ff" /></linearGradient>
        <linearGradient id="hill" x2="0" y2="1"><stop stopColor="#8ccf3f" /><stop offset="1" stopColor="#3f8f1f" /></linearGradient>
      </defs>
      <path d="M0 0h520v250H0z" fill="url(#sky)" />
      <g className="clouds" fill="#fff" opacity="0.9">
        <path d="M40 78a16 16 0 0 1 6-31 24 24 0 0 1 45-5 19 19 0 0 1 22 36z" />
        <path d="M392 104a13 13 0 0 1 4-25 20 20 0 0 1 38-4 15 15 0 0 1 20 29z" />
      </g>
      <path d="M0 205c110-40 190-30 290-8s170 0 230-26v79H0z" fill="#6fb52e" />
      <path d="M0 226c130-46 330-46 520 4v20H0z" fill="url(#hill)" />
    </svg>
    {strings.about.letters.map(([latin, cyrillic], index) => (
      <span key={latin} className={`letter-pair at-${index}`}><b>{latin}</b><b>{cyrillic}</b></span>
    ))}
    <div className="portrait">
      <Mascot />
      <span className="greeting">{strings.about.greeting}</span>
      <img src={photo} alt="" width="120" height="120" />
      <Icon name="medal" size={56} />
    </div>
  </div>
);

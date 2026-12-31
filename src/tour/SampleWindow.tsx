import type { JSX } from 'react';
import { Icon, type IconName } from '../ui/Icon';
import { strings } from '../ui/strings';

/** Pictures of other windows, for steps that happen outside this page. */
export type SampleWindowName = 'word' | 'word-selected' | 'choose-file' | 'file-chosen' | 'downloads';

const text = strings.tour.windows;

export function SampleWindow({ name }: { readonly name: SampleWindowName }): JSX.Element {
  switch (name) {
    case 'word':
    case 'word-selected':
      return (
        <Frame title={text.word} icon="wordFile">
          <div className="sample-bar">
            <span className="sample-button" data-tour="sample-copy"><Icon name="copy" size={18} /> {text.copy}</span>
          </div>
          <p className="sample-page" data-tour="sample-text">
            <span className={name === 'word-selected' ? 'selecting' : ''}>{strings.tour.sampleText}</span>
          </p>
        </Frame>
      );
    case 'choose-file':
    case 'file-chosen':
      return (
        <Frame title={text.documents} icon="open">
          <Files names={text.files} chosen={name === 'file-chosen' ? strings.tour.sampleFile : null} />
          <div className="sample-bar end">
            <span className="sample-button" data-tour="sample-open">{text.open}</span>
          </div>
        </Frame>
      );
    case 'downloads':
      return (
        <Frame title={text.downloads} icon="open">
          <Files names={[text.savedFile]} chosen={text.savedFile} />
        </Frame>
      );
  }
}

const Frame = ({ title, icon, children }: { title: string; icon: IconName; children: React.ReactNode }): JSX.Element => (
  <div className="sample-window" aria-hidden="true">
    <header><Icon name={icon} size={20} /> {title}</header>
    {children}
  </div>
);

const Files = ({ names, chosen }: { names: readonly string[]; chosen: string | null }): JSX.Element => (
  <ul>
    {names.map((name) => {
      const isWord = name.endsWith('.docx');
      return (
        <li key={name} className={name === chosen ? 'chosen' : ''} {...(isWord && { 'data-tour': 'sample-file' })}>
          <Icon name={isWord ? 'wordFile' : 'otherFile'} size={26} /> {name}
        </li>
      );
    })}
  </ul>
);

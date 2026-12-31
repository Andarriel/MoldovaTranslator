import type { JSX } from 'react';
import type { LessonId } from '../tour/lessons';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { strings } from './strings';

interface HelpDialogProps {
  /** Plays one lesson, or all of them when null. */
  readonly onPlay: (lesson: LessonId | null) => void;
  readonly onClose: () => void;
}

export const HelpDialog = ({ onPlay, onClose }: HelpDialogProps): JSX.Element => (
  <Dialog title={strings.help} onClose={onClose}>
    <p>{strings.helpIntro}</p>
    <ul className="questions">
      {(Object.keys(strings.tour.lessons) as LessonId[]).map((id) => (
        <li key={id}>
          <button type="button" onClick={() => onPlay(id)}>
            <Icon name="play" size={18} />
            {strings.tour.lessons[id].question}
          </button>
        </li>
      ))}
    </ul>
    <div className="buttons">
      <button type="button" className="button default" onClick={() => onPlay(null)}>{strings.helpAll}</button>
      <button type="button" className="button" onClick={onClose}>{strings.close}</button>
    </div>
    <p>{strings.helpDocuments}</p>
    <p>{strings.helpFixed}</p>
    <p>{strings.helpStorage}</p>
  </Dialog>
);

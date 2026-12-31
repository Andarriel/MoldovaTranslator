import type { JSX } from 'react';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { strings } from './strings';

export function WelcomeDialog({ onStart, onClose }: { readonly onStart: () => void; readonly onClose: () => void }): JSX.Element {
  const text = strings.tour;
  return (
    <Dialog title={text.welcome} onClose={onClose}>
      <div className="welcome">
        <Icon name="app" size={64} />
        <p>{text.offer}</p>
      </div>
      <div className="buttons">
        <button type="button" className="button default" autoFocus onClick={onStart}>{text.start}</button>
        <button type="button" className="button" onClick={onClose}>{text.later}</button>
      </div>
    </Dialog>
  );
}

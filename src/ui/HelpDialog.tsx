import type { JSX } from 'react';
import { Dialog } from './Dialog';
import { strings } from './strings';

export const HelpDialog = ({ onClose }: { readonly onClose: () => void }): JSX.Element => (
  <Dialog title={strings.help} onClose={onClose}>
    <ol className="steps">
      {strings.helpSteps.map(([action, details]) => (
        <li key={action}>
          <b>{action}</b> {details}
        </li>
      ))}
    </ol>
    <p>{strings.helpDocuments}</p>
    <p>{strings.helpFixed}</p>
    <p>{strings.helpStorage}</p>
    <div className="buttons">
      <button type="button" className="button default" onClick={onClose}>{strings.close}</button>
    </div>
  </Dialog>
);

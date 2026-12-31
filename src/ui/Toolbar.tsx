import type { ChangeEvent, JSX } from 'react';
import { Icon, type IconName } from './Icon';
import { strings } from './strings';

interface ToolbarProps {
  readonly hasText: boolean;
  readonly hasDocument: boolean;
  readonly onOpen: (file: File) => void;
  readonly onSave: () => void;
  readonly onPaste: () => void;
  readonly onCopy: () => void;
  readonly onSwap: () => void;
  readonly onClear: () => void;
  readonly onResize: (steps: 1 | -1) => void;
  readonly onOpenCorrections: () => void;
  readonly onOpenHelp: () => void;
}

/** Old .doc files can be chosen too, so that the user is told what to do with them. */
const WORD_FILES = '.docx,.doc';

export function Toolbar(props: ToolbarProps): JSX.Element {
  const openFile = ({ target }: ChangeEvent<HTMLInputElement>): void => {
    const file = target.files?.[0];
    if (file) props.onOpen(file);
    // Choosing the same file again must also work.
    target.value = '';
  };
  return (
    <div className="toolbar" role="toolbar" aria-label="Действия">
      <label className="tool file" title={strings.openHint}>
        <Icon name="open" />
        {strings.open}
        <input type="file" accept={WORD_FILES} aria-label={strings.openHint} onChange={openFile} />
      </label>
      <Tool icon="save" label={strings.save} onClick={props.onSave} disabled={!props.hasText} />
      <i className="divider" />
      <Tool icon="paste" label={strings.paste} onClick={props.onPaste} disabled={props.hasDocument} />
      <Tool icon="copy" label={strings.copy} hint={strings.copyHint} onClick={props.onCopy} disabled={!props.hasText} />
      <i className="divider" />
      <Tool icon="swap" label={strings.swap} onClick={props.onSwap} />
      <i className="divider" />
      <Tool icon="clear" label={strings.clear} onClick={props.onClear} disabled={!props.hasText || props.hasDocument} />
      <i className="divider" />
      <button type="button" className="tool letter small" aria-label={strings.smaller} title={strings.smaller} onClick={() => props.onResize(-1)}>
        А
      </button>
      <button type="button" className="tool letter" aria-label={strings.bigger} title={strings.bigger} onClick={() => props.onResize(1)}>
        А
      </button>
      <span className="spacer" />
      <Tool icon="book" label={strings.corrections} onClick={props.onOpenCorrections} />
      <Tool icon="help" label={strings.help} onClick={props.onOpenHelp} />
    </div>
  );
}

interface ToolProps {
  readonly icon: IconName;
  readonly label: string;
  readonly hint?: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
}

const Tool = ({ icon, label, hint, onClick, disabled = false }: ToolProps): JSX.Element => (
  <button type="button" className="tool" title={hint} onClick={onClick} disabled={disabled}>
    <Icon name={icon} />
    {label}
  </button>
);

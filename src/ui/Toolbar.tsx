import type { JSX } from 'react';
import { Icon, type IconName } from './Icon';
import { strings } from './strings';

interface ToolbarProps {
  readonly hasSource: boolean;
  readonly onPaste: () => void;
  readonly onCopy: () => void;
  readonly onSwap: () => void;
  readonly onClear: () => void;
  readonly onResize: (steps: 1 | -1) => void;
  readonly onOpenCorrections: () => void;
  readonly onOpenHelp: () => void;
}

export function Toolbar(props: ToolbarProps): JSX.Element {
  return (
    <div className="toolbar" role="toolbar" aria-label="Действия">
      <Tool icon="paste" label={strings.paste} onClick={props.onPaste} />
      <Tool icon="copy" label={strings.copy} onClick={props.onCopy} disabled={!props.hasSource} />
      <i className="divider" />
      <Tool icon="swap" label={strings.swap} onClick={props.onSwap} />
      <i className="divider" />
      <Tool icon="clear" label={strings.clear} onClick={props.onClear} disabled={!props.hasSource} />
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
  readonly onClick: () => void;
  readonly disabled?: boolean;
}

const Tool = ({ icon, label, onClick, disabled = false }: ToolProps): JSX.Element => (
  <button type="button" className="tool" onClick={onClick} disabled={disabled}>
    <Icon name={icon} />
    {label}
  </button>
);

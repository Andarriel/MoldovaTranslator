import type { JSX } from 'react';
import { Icon } from './Icon';
import { strings } from './strings';

interface ToolbarProps {
  readonly hasText: boolean;
  readonly hasDocument: boolean;
  readonly onOpen: () => void;
  readonly onSave: () => void;
  readonly onPaste: () => void;
  readonly onCopy: () => void;
  readonly onSwap: () => void;
  readonly onClear: () => void;
  readonly onResize: (steps: 1 | -1) => void;
  readonly onOpenCorrections: () => void;
  readonly onOpenHelp: () => void;
}

export function Toolbar(props: ToolbarProps): JSX.Element {
  const { hasText, hasDocument } = props;
  return (
    <div className="toolbar" role="toolbar" aria-label="Действия">
      <Tool name="open" onClick={props.onOpen} />
      <Tool name="save" onClick={props.onSave} disabled={!hasText} />
      <i className="divider" />
      <Tool name="paste" onClick={props.onPaste} disabled={hasDocument} />
      <Tool name="copy" onClick={props.onCopy} disabled={!hasText} />
      <i className="divider" />
      <Tool name="swap" onClick={props.onSwap} />
      <Tool name="clear" onClick={props.onClear} disabled={!hasText || hasDocument} />
      <i className="divider" />
      <span className="letters" data-tour="letters">
        <button type="button" className="tool letter small" aria-label={strings.smaller} data-tip={strings.smaller} onClick={() => props.onResize(-1)}>
          А
        </button>
        <button type="button" className="tool letter" aria-label={strings.bigger} data-tip={strings.bigger} data-tour="bigger" onClick={() => props.onResize(1)}>
          А
        </button>
      </span>
      <span className="spacer" />
      <Tool name="book" onClick={props.onOpenCorrections} />
      <Tool name="help" onClick={props.onOpenHelp} />
    </div>
  );
}

interface ToolProps {
  readonly name: keyof typeof strings.tools;
  readonly onClick: () => void;
  readonly disabled?: boolean;
}

function Tool({ name, onClick, disabled = false }: ToolProps): JSX.Element {
  const [action, object, explanation] = strings.tools[name];
  return (
    <button type="button" className="tool" data-tour={name} data-tip={explanation} aria-description={explanation} onClick={onClick} disabled={disabled}>
      <Icon name={name} size={28} />
      <span>
        <b>{action}</b> <small>{object}</small>
      </span>
    </button>
  );
}

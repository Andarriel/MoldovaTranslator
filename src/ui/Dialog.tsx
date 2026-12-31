import { useEffect, useRef, type JSX, type ReactNode } from 'react';
import { Icon } from './Icon';
import { strings } from './strings';

interface DialogProps {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

export function Dialog({ title, onClose, children }: DialogProps): JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Otherwise the browser starts at the close button.
    dialog?.querySelector<HTMLElement>('.button.default')?.focus({ preventScroll: true });
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" className="dialog-close" aria-label={strings.close} onClick={onClose}>
          <Icon name="close" size={16} />
        </button>
      </header>
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}

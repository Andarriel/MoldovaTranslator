import { memo, type ClipboardEvent, type JSX, type KeyboardEvent, type MouseEvent } from 'react';
import type { Segment, TranslatedLine } from '../engine';
import { strings } from './strings';

interface TargetSheetProps {
  readonly lines: readonly TranslatedLine[];
  /** The selected word, lower-case. */
  readonly selected: string | null;
  readonly isEmpty: boolean;
  readonly onSelect: (word: Segment) => void;
}

/** The translation. It is one block of plain text, so selecting and copying by hand works as expected. */
export function TargetSheet({ lines, selected, isEmpty, onSelect }: TargetSheetProps): JSX.Element {
  const select = (target: EventTarget): boolean => {
    const element = (target as HTMLElement).closest<HTMLElement>('[data-word]');
    const [line, word] = element?.dataset.word?.split(':').map(Number) ?? [];
    const segment = lines[line ?? -1]?.[word ?? -1];
    if (segment) onSelect(segment);
    return segment !== undefined;
  };
  const onClick = (event: MouseEvent): void => {
    if (window.getSelection()?.isCollapsed !== false) select(event.target);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if ((event.key === 'Enter' || event.key === ' ') && select(event.target)) event.preventDefault();
  };
  const onCopy = (event: ClipboardEvent): void => {
    // Without this Word would also receive the highlight colours.
    event.clipboardData.setData('text/plain', window.getSelection()?.toString() ?? '');
    event.preventDefault();
  };

  if (isEmpty) return <div className="paper placeholder">{strings.targetPlaceholder}</div>;
  return (
    <div className="paper" onClick={onClick} onKeyDown={onKeyDown} onCopy={onCopy} tabIndex={0} aria-label="Перевод" role="group">
      {lines.map((line, index) => (
        <Line
          key={index}
          line={line}
          index={index}
          isLast={index === lines.length - 1}
          selected={selected !== null && line.some((s) => s.source.toLowerCase() === selected) ? selected : null}
        />
      ))}
    </div>
  );
}

interface LineProps {
  readonly line: TranslatedLine;
  readonly index: number;
  readonly isLast: boolean;
  readonly selected: string | null;
}

const Line = memo(({ line, index, isLast, selected }: LineProps): JSX.Element => (
  <>
    {line.map((segment, position) => {
      if (!segment.isWord) return segment.output;
      const isDoubtful = isWorthChecking(segment);
      const className = [
        'word',
        isDoubtful && 'doubtful',
        segment.source.toLowerCase() === selected && 'selected',
      ].filter(Boolean).join(' ');
      return (
        <span
          key={position}
          className={className}
          data-word={`${index}:${position}`}
          {...(isDoubtful ? { role: 'button', tabIndex: 0 } : {})}
        >
          {segment.output}
        </span>
      );
    })}
    {isLast ? null : '\n'}
  </>
));

export const isWorthChecking = (segment: Segment): boolean =>
  segment.isWord && !segment.isCorrected && segment.alternatives.length > 0;

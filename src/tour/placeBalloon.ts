export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface BalloonPlace {
  readonly left: number;
  readonly top: number;
  /** Which side of the balloon the tail is on, or none when it covers part of a large target. */
  readonly tail: 'top' | 'bottom' | 'right' | 'none';
  /** Where the tail is along that side. */
  readonly tailAt: number;
}

const GAP = 18;
const MARGIN = 12;
const TAIL_INSET = 24;
const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(value, Math.max(min, max)));

/** Puts the balloon below its target, or above it, or to the left of it, or else over its lower part. */
export function placeBalloon(target: Box, balloon: { width: number; height: number }, screen: { width: number; height: number }): BalloonPlace {
  const middle = target.left + target.width / 2;
  const left = clamp(middle - balloon.width / 2, MARGIN, screen.width - balloon.width - MARGIN);
  const tailAt = clamp(middle - left, TAIL_INSET, balloon.width - TAIL_INSET);
  const below = target.top + target.height + GAP;
  if (below + balloon.height + MARGIN <= screen.height) return { left, top: below, tail: 'top', tailAt };
  const above = target.top - GAP - balloon.height;
  if (above >= MARGIN) return { left, top: above, tail: 'bottom', tailAt };
  const beside = target.left - GAP - balloon.width;
  if (beside >= MARGIN) {
    const top = clamp(target.top + target.height / 2 - balloon.height / 2, MARGIN, screen.height - balloon.height - MARGIN);
    return { left: beside, top, tail: 'right', tailAt: balloon.height / 2 };
  }
  return { left, top: screen.height - balloon.height - MARGIN, tail: 'none', tailAt };
}

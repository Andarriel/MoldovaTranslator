import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type JSX } from 'react';
import type { DemoScene } from '../app/workspace';
import { Icon } from '../ui/Icon';
import { strings } from '../ui/strings';
import { createLessons, type LessonId } from './lessons';
import { LessonPlayer, NO_MOTION, NORMAL_PACE } from './LessonPlayer';
import { SampleWindow, type SampleWindowName } from './SampleWindow';
import { placeBalloon, type BalloonPlace, type Box } from './placeBalloon';

interface TourProps {
  /** Only this lesson, or the whole tour when null. */
  readonly only: LessonId | null;
  readonly onReset: (scene: DemoScene) => void;
  readonly onShow: (scene: DemoScene) => void;
  readonly onClose: () => void;
}

interface Pointer {
  readonly x: number;
  readonly y: number;
  readonly presses: number;
}

const SPOTLIGHT_MARGIN = 6;
const START_BELOW = 120;
const text = strings.tour;

/** Shows how to use the program: one part stays bright, a pointer acts, a balloon explains. */
export function Tour({ only, onReset, onShow, onClose }: TourProps): JSX.Element {
  const lessons = useMemo(() => createLessons().filter(({ id }) => only === null || id === only), [only]);
  const [index, setIndex] = useState(0);
  const [replays, setReplays] = useState(0);
  const [pointer, setPointer] = useState<Pointer | null>(null);
  const [sampleWindow, setSampleWindow] = useState<SampleWindowName | null>(null);
  const callbacks = useRef({ onReset, onShow });
  callbacks.current = { onReset, onShow };

  const lesson = lessons[index]!;
  const isLast = index === lessons.length - 1;
  const box = useBoxOf(lesson.target);

  useEffect(() => {
    const find = (selector: string): HTMLElement | null => document.querySelector<HTMLElement>(selector);
    find(lesson.target)?.scrollIntoView({ block: 'center' });
    const controller = new AbortController();
    const player = new LessonPlayer(
      {
        reset: (scene) => callbacks.current.onReset(scene),
        show: (scene) => callbacks.current.onShow(scene),
        openWindow: setSampleWindow,
        find,
        movePointer: (element) => {
          const { left, top, width, height } = element.getBoundingClientRect();
          setPointer((old) => ({ x: left + width / 2, y: top + Math.min(height / 2, START_BELOW), presses: old?.presses ?? 0 }));
        },
        pressPointer: () => setPointer((old) => old && { ...old, presses: old.presses + 1 }),
      },
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? NO_MOTION : NORMAL_PACE,
      controller.signal,
    );
    setPointer(null);
    void player.play(lesson);
    // Once the page moves, the pointer would point at the wrong thing.
    const hidePointer = (): void => setPointer(null);
    window.addEventListener('scroll', hidePointer, { signal: controller.signal });
    return () => controller.abort();
  }, [lesson, replays]);

  const { title, details } = text.lessons[lesson.id];
  return (
    <div className="tour">
      {box && <div className="spotlight" style={outline(box)} />}
      {sampleWindow && <SampleWindow name={sampleWindow} />}
      {pointer && (
        <div className="pointer" style={{ transform: `translate(${pointer.x}px, ${pointer.y}px)` }}>
          {pointer.presses > 0 && <i key={pointer.presses} />}
          <Icon name="pointer" size={34} />
        </div>
      )}
      <Balloon key={lesson.id} title={title} box={box} onClose={onClose}>
        <p>{details}</p>
        <div className="buttons">
          {index > 0 && <button type="button" className="button" onClick={() => setIndex(index - 1)}>{text.back}</button>}
          <button type="button" className="button" onClick={() => setReplays(replays + 1)}>{text.again}</button>
          <button type="button" className="button default" autoFocus onClick={() => (isLast ? onClose() : setIndex(index + 1))}>
            {isLast ? text.done : text.next}
          </button>
          {lessons.length > 1 && <small>{text.progress(index + 1, lessons.length)}</small>}
        </div>
      </Balloon>
    </div>
  );
}

interface BalloonProps {
  readonly title: string;
  readonly box: Box | null;
  readonly onClose: () => void;
  readonly children: React.ReactNode;
}

function Balloon({ title, box, onClose, children }: BalloonProps): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<BalloonPlace | null>(null);
  useLayoutEffect(() => {
    const { offsetWidth: width, offsetHeight: height } = ref.current!;
    if (box) setPlace(placeBalloon(box, { width, height }, { width: window.innerWidth, height: window.innerHeight }));
  }, [box]);

  return (
    <div
      ref={ref}
      className="balloon"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-tail={place?.tail}
      style={{ left: place?.left, top: place?.top, '--tail-at': `${place?.tailAt ?? 0}px` } as CSSProperties}
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
    >
      <header>
        <Icon name="tip" size={22} />
        <h2>{title}</h2>
        <button type="button" aria-label={text.close} title={text.close} onClick={onClose}><Icon name="close" size={14} /></button>
      </header>
      {children}
    </div>
  );
}

const outline = ({ left, top, width, height }: Box): CSSProperties => ({
  left: left - SPOTLIGHT_MARGIN,
  top: top - SPOTLIGHT_MARGIN,
  width: width + 2 * SPOTLIGHT_MARGIN,
  height: height + 2 * SPOTLIGHT_MARGIN,
});

/** Follows an element while the page scrolls, resizes or redraws. */
function useBoxOf(selector: string): Box | null {
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    let frame = 0;
    const measure = (): void => {
      const found = document.querySelector(selector)?.getBoundingClientRect();
      if (found) {
        const { left, top, width, height } = found;
        setBox((old) =>
          old?.left === left && old.top === top && old.width === width && old.height === height ? old : { left, top, width, height },
        );
      }
      frame = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(frame);
  }, [selector]);
  return box;
}

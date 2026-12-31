// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { emptyWorkspace, updateWorkspace, type DemoScene } from '../src/app/workspace';
import { HintMemory } from '../src/storage/HintMemory';
import { createLessons } from '../src/tour/lessons';
import { LessonPlayer, NO_MOTION, NORMAL_PACE, type Stage } from '../src/tour/LessonPlayer';
import { placeBalloon } from '../src/tour/placeBalloon';
import { strings } from '../src/ui/strings';

describe('the user’s work during the tour', () => {
  const own = { ...emptyWorkspace, source: 'Textul meu', fontSize: 24 };
  const touring = updateWorkspace(own, { type: 'reset-scene', scene: { source: 'demo' } });

  it('is put aside and comes back unchanged', () => {
    expect(touring).toMatchObject({ source: 'demo', fontSize: 24, beforeTour: own });
    const later = updateWorkspace(updateWorkspace(touring, { type: 'reset-scene', scene: {} }), { type: 'resize', by: 2 });
    expect(updateWorkspace(later, { type: 'end-tour' })).toBe(own);
  });

  it('receives corrections made in another tab', () => {
    const corrections = own.corrections;
    const changed = updateWorkspace(touring, { type: 'corrections-changed-elsewhere', corrections });
    expect(changed.source).toBe('demo');
    expect(changed.beforeTour?.corrections).toBe(corrections);
  });

  it('is not touched by a scene that arrives after the end', () => {
    expect(updateWorkspace(own, { type: 'show-scene', scene: { source: 'demo' } })).toBe(own);
  });
});

describe('lessons', () => {
  it('cover every question in the help, in the same order', () => {
    expect(createLessons().map(({ id }) => id)).toEqual(Object.keys(strings.tour.lessons));
  });
});

describe('LessonPlayer', () => {
  const recorder = (signal = new AbortController().signal) => {
    const log: string[] = [];
    const element = { click: () => log.push('click') } as unknown as HTMLElement;
    const describeScene = (scene: DemoScene): string => scene.source ?? (scene.document ? 'document' : 'empty');
    const stage: Stage = {
      reset: (scene) => log.push(`reset ${describeScene(scene)}`),
      show: (scene) => log.push(`show ${describeScene(scene)}`),
      openWindow: (name) => log.push(`window ${name}`),
      find: () => element,
      movePointer: () => log.push('move'),
      pressPointer: () => log.push('press'),
    };
    return { log, stage, player: (pace = NO_MOTION) => new LessonPlayer(stage, pace, signal) };
  };
  const lesson = (id: string) => createLessons().find((item) => item.id === id)!;

  it('never really clicks the buttons that open or save files', async () => {
    for (const id of ['open', 'save', 'paste', 'copy']) {
      const { log, player } = recorder();
      await player().play(lesson(id));
      expect(log).not.toContain('click');
    }
  });

  it('ends without motion on the finished picture', async () => {
    const { log, player } = recorder();
    await player().play(lesson('type'));
    expect(log).toEqual(['window null', 'reset empty', `show ${strings.tour.sampleText}`]);
  });

  it('stops at once when the user moves on', async () => {
    const controller = new AbortController();
    const { log, player } = recorder(controller.signal);
    const playing = player({ ...NORMAL_PACE, beforeStart: 5 }).play(lesson('swap'));
    controller.abort();
    await playing;
    expect(log).toEqual(['window null', 'reset empty'.replace('empty', strings.tour.sampleText)]);
  });
});

describe('placeBalloon', () => {
  const screen = { width: 1000, height: 800 };
  const balloon = { width: 400, height: 200 };
  it.each([
    ['below a button', { left: 0, top: 50, width: 100, height: 50 }, 'top'],
    ['above something at the bottom', { left: 300, top: 700, width: 100, height: 50 }, 'bottom'],
    ['beside a tall column', { left: 700, top: 50, width: 300, height: 750 }, 'right'],
    ['over something that fills the screen', { left: 0, top: 0, width: 1000, height: 800 }, 'none'],
  ])('goes %s and stays on the screen', (_, target, tail) => {
    const place = placeBalloon(target, balloon, screen);
    expect(place.tail).toBe(tail);
    expect(place.left).toBeGreaterThanOrEqual(0);
    expect(place.left + balloon.width).toBeLessThanOrEqual(screen.width);
    expect(place.top + balloon.height).toBeLessThanOrEqual(screen.height);
  });
});

describe('HintMemory', () => {
  const storageWith = (value: string | null) => {
    const box = { value };
    return { getItem: () => box.value, setItem: (_: string, next: string) => void (box.value = next) };
  };
  it('remembers between visits and can forget', () => {
    const storage = storageWith(null);
    new HintMemory(storage).set('tour-offered', true);
    expect(new HintMemory(storage).has('tour-offered')).toBe(true);
    new HintMemory(storage).set('tour-offered', false);
    expect(new HintMemory(storage).has('tour-offered')).toBe(false);
  });
  it('survives damaged storage', () => expect(new HintMemory(storageWith('{oops')).has('tour-offered')).toBe(false));
});

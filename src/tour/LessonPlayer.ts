import type { DemoScene } from '../app/workspace';
import type { Action, Lesson } from './lessons';
import type { SampleWindowName } from './SampleWindow';

/** Where a lesson is played: the real interface, holding sample text. */
export interface Stage {
  /** Starts from an empty page with this on it. */
  reset(scene: DemoScene): void;
  /** Changes only what is given. */
  show(scene: DemoScene): void;
  /** Shows a picture of another window, or none. */
  openWindow(name: SampleWindowName | null): void;
  find(selector: string): HTMLElement | null;
  movePointer(to: HTMLElement): void;
  pressPointer(): void;
}

export interface Pace {
  readonly beforeStart: number;
  readonly move: number;
  readonly press: number;
  readonly letter: number;
  readonly window: number;
}

export const NORMAL_PACE: Pace = { beforeStart: 700, move: 900, press: 450, letter: 45, window: 1100 };
/** For people who asked their computer for less motion. */
export const NO_MOTION: Pace = { beforeStart: 0, move: 0, press: 0, letter: 0, window: 0 };

const ELEMENT_TIMEOUT_MS = 2000;
const FRAME_MS = 30;

/** Plays the actions of a lesson one after another. Aborting the signal stops it at once. */
export class LessonPlayer {
  constructor(
    private readonly stage: Stage,
    private readonly pace: Pace,
    private readonly signal: AbortSignal,
  ) {}

  async play({ start, prepare = [], actions }: Lesson): Promise<void> {
    try {
      this.stage.openWindow(null);
      this.stage.reset(start);
      for (const action of prepare) await this.perform(action, NO_MOTION);
      await this.wait(this.pace.beforeStart);
      for (const action of actions) await this.perform(action, this.pace);
    } catch (error) {
      if (!this.signal.aborted) throw error;
    }
  }

  private async perform(action: Action, pace: Pace): Promise<void> {
    switch (action.do) {
      case 'type':
        for (let end = pace.letter ? 1 : action.text.length; end <= action.text.length; end++) {
          this.stage.show({ source: action.text.slice(0, end) });
          await this.wait(pace.letter);
        }
        return;
      case 'show':
        return this.stage.show(action.scene);
      case 'window':
        this.stage.openWindow(action.name);
        return this.wait(pace.window);
      case 'press':
      case 'click': {
        const element = await this.waitFor(action.at);
        if (!element) return;
        if (pace !== NO_MOTION) {
          this.stage.movePointer(element);
          await this.wait(pace.move);
          this.stage.pressPointer();
        }
        if (action.do === 'click') element.click();
        await this.wait(pace.press);
      }
    }
  }

  /** The interface needs a moment to draw what the previous action caused. */
  private async waitFor(selector: string): Promise<HTMLElement | null> {
    for (let waited = 0; waited < ELEMENT_TIMEOUT_MS; waited += FRAME_MS) {
      await this.wait(FRAME_MS);
      const element = this.stage.find(selector);
      if (element) return element;
    }
    return null;
  }

  private async wait(ms: number): Promise<void> {
    if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms));
    this.signal.throwIfAborted();
  }
}

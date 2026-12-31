import type { DemoScene } from '../app/workspace';
import { createDocument } from '../documents/newDocument';
import { WordDocument } from '../documents/WordDocument';
import { strings } from '../ui/strings';
import type { SampleWindowName } from './SampleWindow';

/** A part of the interface, marked in the components with data-tour="…". */
export const part = (name: string): string => `[data-tour="${name}"]`;

/** What the animated pointer does. Times are in the player, so lessons only say what happens. */
export type Action =
  | { readonly do: 'type'; readonly text: string }
  /** Moves to the element and really clicks it. */
  | { readonly do: 'click'; readonly at: string }
  /** Moves to the element and only pretends to click, for buttons that would open or save files. */
  | { readonly do: 'press'; readonly at: string }
  | { readonly do: 'show'; readonly scene: DemoScene }
  /** Shows a picture of a window outside this page, or closes it. */
  | { readonly do: 'window'; readonly name: SampleWindowName | null };

export type LessonId = keyof typeof strings.tour.lessons;

export interface Lesson {
  readonly id: LessonId;
  /** The element that stays bright. */
  readonly target: string;
  /** What is on screen when the lesson starts. */
  readonly start: DemoScene;
  /** Done at once, before the animation, to get the screen ready. */
  readonly prepare?: readonly Action[];
  readonly actions: readonly Action[];
}

const { sampleText: TEXT, sampleFile: FILE, sampleDocument } = strings.tour;
const DOUBTFUL_WORD = `${part('translation')} .doubtful`;

export function createLessons(): readonly Lesson[] {
  const content = WordDocument.open(createDocument(sampleDocument, { canCheckSpelling: true }));
  const document = { name: FILE, direction: 'ro-md', content } as const;
  const typed: DemoScene = { source: TEXT };
  return [
    { id: 'type', target: part('sheets'), start: {}, actions: [{ do: 'press', at: part('source') }, { do: 'type', text: TEXT }] },
    {
      id: 'paste',
      target: part('paste'),
      start: {},
      actions: [
        { do: 'window', name: 'word' },
        { do: 'press', at: part('sample-text') },
        { do: 'window', name: 'word-selected' },
        { do: 'press', at: part('sample-copy') },
        { do: 'window', name: null },
        { do: 'press', at: part('paste') },
        { do: 'show', scene: typed },
      ],
    },
    { id: 'check', target: part('translation'), start: typed, actions: [{ do: 'click', at: DOUBTFUL_WORD }] },
    {
      id: 'correct',
      target: part('panel'),
      start: typed,
      prepare: [{ do: 'click', at: DOUBTFUL_WORD }],
      actions: [{ do: 'click', at: `${part('spellings')} .option:nth-of-type(2) input` }, { do: 'click', at: part('remember') }],
    },
    {
      id: 'open',
      target: part('open'),
      start: {},
      actions: [
        { do: 'press', at: part('open') },
        { do: 'window', name: 'choose-file' },
        { do: 'press', at: part('sample-file') },
        { do: 'window', name: 'file-chosen' },
        { do: 'press', at: part('sample-open') },
        { do: 'window', name: null },
        { do: 'show', scene: { document } },
      ],
    },
    { id: 'save', target: part('save'), start: { document }, actions: [{ do: 'press', at: part('save') }, { do: 'window', name: 'downloads' }] },
    { id: 'copy', target: part('copy'), start: typed, actions: [{ do: 'press', at: part('copy') }] },
    { id: 'swap', target: part('swap'), start: typed, actions: [{ do: 'click', at: part('swap') }] },
    {
      id: 'letters',
      target: part('letters'),
      start: typed,
      actions: [{ do: 'click', at: part('bigger') }, { do: 'click', at: part('bigger') }],
    },
    { id: 'corrections', target: part('book'), start: typed, actions: [{ do: 'press', at: part('book') }] },
    { id: 'help', target: part('help'), start: typed, actions: [{ do: 'press', at: part('help') }] },
  ];
}

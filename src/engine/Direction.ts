export type Direction = 'ro-md' | 'md-ro';

export const DIRECTIONS: readonly Direction[] = ['ro-md', 'md-ro'];

export const opposite = (direction: Direction): Direction => (direction === 'ro-md' ? 'md-ro' : 'ro-md');

/** Guesses what to translate from the alphabet most of the text is written in. */
export function directionOf(text: string): Direction {
  const count = (letters: RegExp): number => text.match(letters)?.length ?? 0;
  return count(/\p{Script=Cyrillic}/gu) > count(/\p{Script=Latin}/gu) ? 'md-ro' : 'ro-md';
}

export const isDirection = (value: unknown): value is Direction => DIRECTIONS.includes(value as Direction);

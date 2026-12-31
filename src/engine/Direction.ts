export type Direction = 'ro-md' | 'md-ro';

export const DIRECTIONS: readonly Direction[] = ['ro-md', 'md-ro'];

export const opposite = (direction: Direction): Direction => (direction === 'ro-md' ? 'md-ro' : 'ro-md');

export const isDirection = (value: unknown): value is Direction => DIRECTIONS.includes(value as Direction);

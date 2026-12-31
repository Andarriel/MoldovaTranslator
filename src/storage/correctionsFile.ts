import { isDirection, type Correction } from '../engine';

/** Reads corrections from JSON, silently skipping entries that make no sense. Throws if it is not JSON at all. */
export function parseCorrections(json: string): Correction[] {
  const data: unknown = JSON.parse(json);
  if (!Array.isArray(data)) throw new Error('Expected a list of corrections');
  return data.flatMap((entry: Partial<Correction> | null) =>
    entry && isDirection(entry.direction) && isFilled(entry.source) && isFilled(entry.target)
      ? [
          {
            direction: entry.direction,
            source: entry.source.toLowerCase(),
            target: entry.target,
            ...(entry.isWithoutAccents === true && { isWithoutAccents: true }),
          },
        ]
      : [],
  );
}

export const serializeCorrections = (corrections: readonly Correction[]): string => JSON.stringify(corrections, null, 1);

const isFilled = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

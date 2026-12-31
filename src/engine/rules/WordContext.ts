/** Everything a rule may look at besides the letters under the cursor. All words are lower-case. */
export interface WordContext {
  /** The word joined on the left by a hyphen ("dă" for "mi" in "dă-mi"), or null. */
  readonly joinedBefore: string | null;
  /** The word joined on the right by a hyphen ("a" for "mi" in "mi-a"), or null. */
  readonly joinedAfter: string | null;
  /** Earlier words of the same phrase, nearest first. */
  readonly previousWords: readonly string[];
  /** The next word of the same phrase, or null. */
  readonly nextWord: string | null;
}

export const NO_CONTEXT: WordContext = { joinedBefore: null, joinedAfter: null, previousWords: [], nextWord: null };

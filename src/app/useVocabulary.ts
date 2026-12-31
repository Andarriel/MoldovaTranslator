import { useEffect, useState } from 'react';
import { Vocabulary } from '../engine';

const FILE = 'vocabulary.bin';

async function loadVocabulary(): Promise<Vocabulary> {
  const response = await fetch(FILE);
  if (!response.ok || !response.body) throw new Error(`No word list: ${response.status}`);
  const unpacked = response.body.pipeThrough(new DecompressionStream('gzip'));
  return Vocabulary.parse(await new Response(unpacked).arrayBuffer());
}

/** The word list, or null while it loads. If it cannot be loaded the program still works from its rules. */
export function useVocabulary(): Vocabulary | null {
  const [vocabulary, setVocabulary] = useState<Vocabulary | null>(null);
  useEffect(() => {
    loadVocabulary().then(setVocabulary, (error: unknown) => console.warn('Working without the word list.', error));
  }, []);
  return vocabulary;
}

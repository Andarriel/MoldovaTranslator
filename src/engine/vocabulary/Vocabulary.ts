import { WordGraph, type SpellingPattern } from './WordGraph.ts';

/** How rare a word is: 0 for the most common; five steps mean about ten times rarer. */
export type Rarity = number;
const NOT_COUNTED: Rarity = 35;

/** The Romanian words the program knows, and how common they are. */
export class Vocabulary {
  constructor(
    private readonly graph: WordGraph,
    private readonly rarities: ReadonlyMap<string, Rarity>,
  ) {}

  has(word: string): boolean {
    return this.graph.has(word);
  }

  rarityOf(word: string): Rarity {
    return this.rarities.get(word) ?? NOT_COUNTED;
  }

  /** Every known word that fits the pattern, the most common first. */
  match(pattern: SpellingPattern): string[] {
    return this.graph.match(pattern).sort((a, b) => this.rarityOf(a) - this.rarityOf(b));
  }

  /** The file is: number of edges, the edges, then words with one base-36 digit for their rarity ("casăe casad"). */
  static parse(data: ArrayBuffer): Vocabulary {
    const size = new DataView(data).getUint32(0, true);
    const edges = new Uint32Array(data, 4, size);
    const counted = new TextDecoder().decode(new Uint8Array(data, 4 + size * 4)).split(' ');
    return new Vocabulary(new WordGraph(edges), new Map(counted.map((entry) => [entry.slice(0, -1), parseInt(entry.slice(-1), 36)])));
  }

  static serialize(sortedWords: Iterable<string>, rarities: ReadonlyMap<string, Rarity>): Uint8Array<ArrayBuffer> {
    const edges = WordGraph.build(sortedWords);
    const counted = new TextEncoder().encode([...rarities].map(([word, rarity]) => word + rarity.toString(36)).join(' '));
    const result = new Uint8Array(4 + edges.byteLength + counted.length);
    new DataView(result.buffer).setUint32(0, edges.length, true);
    result.set(new Uint8Array(edges.buffer), 4);
    result.set(counted, 4 + edges.byteLength);
    return result;
  }
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyzăâîșț';

/** One edge per number: letter (5 bits), "last edge of its node", "a word ends here", then the next node. */
const LETTER_MASK = 0b11111;
const IS_LAST = 1 << 5;
const ENDS_WORD = 1 << 6;
const TARGET_SHIFT = 7;
const ROOT = 1;

/** For each place in a word, the letters that may stand there. */
export type SpellingPattern = ReadonlyArray<readonly string[]>;

/**
 * A million word forms in less than a megabyte: words share their common beginnings and endings.
 * It can be asked for every word that fits a pattern without looking through the whole list.
 */
export class WordGraph {
  constructor(private readonly edges: Uint32Array) {}

  has(word: string): boolean {
    return this.match([[word]]).length > 0;
  }

  match(pattern: SpellingPattern): string[] {
    const found = new Set<string>();
    const visit = (place: number, node: number, isWord: boolean, prefix: string): void => {
      if (place === pattern.length) {
        if (isWord) found.add(prefix);
        return;
      }
      for (const letters of pattern[place]!) {
        const end = this.follow(node, isWord, letters);
        if (end) visit(place + 1, end.node, end.isWord, prefix + letters);
      }
    };
    visit(0, ROOT, false, '');
    return [...found];
  }

  private follow(node: number, isWord: boolean, letters: string): { node: number; isWord: boolean } | null {
    for (const letter of letters) {
      const edge = this.edgeOf(node, LETTERS.indexOf(letter));
      if (!edge) return null;
      node = edge >>> TARGET_SHIFT;
      isWord = (edge & ENDS_WORD) !== 0;
    }
    return { node, isWord };
  }

  private edgeOf(node: number, letter: number): number {
    if (!node || letter < 0) return 0;
    for (let index = node; ; index++) {
      const edge = this.edges[index]!;
      if ((edge & LETTER_MASK) === letter) return edge;
      if (edge & IS_LAST) return 0;
    }
  }

  /** Used by scripts/build-vocabulary.mjs. The words must be sorted by the order of LETTERS and unique. */
  static build(words: Iterable<string>): Uint32Array<ArrayBuffer> {
    return new GraphBuilder().build(words);
  }
}

interface DraftNode {
  isWord: boolean;
  readonly children: Array<[letter: number, child: DraftNode]>;
  /** Place among the edges once written; also identifies the node while building. */
  id: number;
}

/** Builds the graph word by word, merging equal endings as soon as they cannot change any more. */
class GraphBuilder {
  private readonly known = new Map<string, DraftNode>();
  private nextId = 1;

  build(words: Iterable<string>): Uint32Array<ArrayBuffer> {
    const root = this.create();
    let path: DraftNode[] = [root];
    let previous = '';
    for (const word of words) {
      let shared = 0;
      while (shared < previous.length && previous[shared] === word[shared]) shared++;
      this.merge(path, shared);
      path = path.slice(0, shared + 1);
      for (const letter of word.slice(shared)) {
        const child = this.create();
        path.at(-1)!.children.push([LETTERS.indexOf(letter), child]);
        path.push(child);
      }
      path.at(-1)!.isWord = true;
      previous = word;
    }
    this.merge(path, 0);
    return this.write(root);
  }

  private create(): DraftNode {
    return { isWord: false, children: [], id: this.nextId++ };
  }

  /** Replaces the nodes below `depth` on the current path by equal ones that already exist. */
  private merge(path: readonly DraftNode[], depth: number): void {
    for (let i = path.length - 1; i > depth; i--) {
      const node = path[i]!;
      const key = `${node.isWord}${node.children.map(([letter, child]) => `,${letter}:${child.id}`).join('')}`;
      const same = this.known.get(key);
      if (same) path[i - 1]!.children.at(-1)![1] = same;
      else this.known.set(key, node);
    }
  }

  private write(root: DraftNode): Uint32Array<ArrayBuffer> {
    const places = new Map<DraftNode, number>();
    const order: DraftNode[] = [];
    let size = ROOT;
    const place = (node: DraftNode): void => {
      if (places.has(node) || !node.children.length) return;
      places.set(node, size);
      order.push(node);
      size += node.children.length;
      for (const [, child] of node.children) place(child);
    };
    place(root);
    const edges = new Uint32Array(size);
    for (const node of order) {
      node.children.forEach(([letter, child], i) => {
        const isLast = i === node.children.length - 1;
        edges[places.get(node)! + i] =
          ((places.get(child) ?? 0) << TARGET_SHIFT) | (child.isWord ? ENDS_WORD : 0) | (isLast ? IS_LAST : 0) | letter;
      });
    }
    return edges;
  }
}

import { isLabial, isRomanianVowel as isVowel } from '../text/letters';
import { AlphabetRule, RememberedWordsRule, SpellingRule, type Cursor, type Spelling } from './SpellingRule';

const spell = (length: number, output: string, ...alternatives: string[]): Spelling =>
  alternatives.length ? { length, output, alternatives } : { length, output };

const isConsonant = (letter: string): boolean => letter !== '' && !isVowel(letter);
const hasVowel = (letters: string): boolean => [...letters].some(isVowel);

/** The only thing the rules need from a word list. */
export interface KnownWords {
  has(word: string): boolean;
}

/** ce, ci, che, chi and plain c. */
class LetterCRule extends SpellingRule {
  apply(cursor: Cursor): Spelling | null {
    if (cursor.letter !== 'c') return null;
    const { next, word } = cursor;
    if (next === 'h') return spell(2, 'к');
    // After "ч" the Moldovan spelling is "а", never "я": această → ачастэ.
    if (cursor.startsWith('cea') && !word.startsWith('ocean')) return spell(3, 'ча');
    if (cursor.startsWith('cio') || cursor.startsWith('ciu')) {
      return /^(a)?soci/.test(word) ? spell(1, 'ч') : spell(2, 'ч');
    }
    return next === 'e' || next === 'i' ? spell(1, 'ч') : spell(1, 'к');
  }
}

/** ge, gi, ghe, ghi and plain g. */
class LetterGRule extends SpellingRule {
  apply(cursor: Cursor): Spelling | null {
    if (cursor.letter !== 'g') return null;
    if (cursor.next === 'h') return spell(2, 'г');
    const isHardened = /^gi(a(?!$|n)|[ou])/.test(cursor.word.slice(cursor.index));
    // giuvaier → ӂуваер, but religios → релиӂиос.
    if (isHardened && !isVowel(cursor.previous)) return spell(2, 'ӂ');
    return cursor.next === 'e' || cursor.next === 'i' ? spell(1, 'ӂ') : spell(1, 'г');
  }
}

/** exista → екзиста, but text → текст. */
class LetterXRule extends SpellingRule {
  apply(cursor: Cursor): Spelling | null {
    if (cursor.letter !== 'x') return null;
    const isVoiced = /^(in|co|re)?ex$/.test(cursor.word.slice(0, cursor.index + 1)) && isVowel(cursor.next);
    return spell(1, isVoiced ? 'кз' : 'кс');
  }
}

/** Shortcuts people use on a keyboard without Romanian letters. */
class KeyboardShortcutRule extends SpellingRule {
  apply(cursor: Cursor): Spelling | null {
    // deshide is des + hide, not a typed-out "ș".
    if (cursor.startsWith('sh') && !/de$/.test(cursor.word.slice(0, cursor.index))) return spell(2, 'ш');
    if (cursor.startsWith('kh')) return spell(2, 'к');
    return cursor.endsWith('ts') ? spell(2, 'ц') : null;
  }
}

/** seara → сяра, but real → реал, where "e" and "a" are separate sounds. */
class EaRule extends SpellingRule {
  private static readonly SEPARATE =
    /^(re|ne|pre)(?=a(b|c[ct]|d|e|f|g|j|l(?!ă)|m[aeip]|n|p[^ă]|r|s|ș|t[^ă]|u|v))|cre(?=a)|(?<=t)e(?=atr)|(?<=id)e(?=al)|(?<=oc)e(?=an)|(?<=(n|l|r|b|t))e(?=(ar(ă|e|i|ul)?$|al(ă|e|i|ul)?$|bil))/;
  private static readonly TOGETHER = /^(neam|neag|rea$|rele|reav|treab)/;

  apply(cursor: Cursor): Spelling | null {
    if (!cursor.startsWith('ea')) return null;
    if (!EaRule.TOGETHER.test(cursor.word) && this.isSeparate(cursor)) return spell(1, 'е');
    return cursor.previous === 'ș' ? spell(2, 'я', 'а') : spell(2, 'я');
  }
  private isSeparate({ word, index }: Cursor): boolean {
    const match = EaRule.SEPARATE.exec(word);
    return match !== null && match.index + match[0].length - 1 === index;
  }
}

/** câine → кыне, pâine → пыне. */
class LongIRule extends SpellingRule {
  apply(cursor: Cursor): Spelling | null {
    return /^[âî]in/.test(cursor.word.slice(cursor.index)) ? spell(3, 'ын') : null;
  }
}

/** "i" between a consonant (or nothing) and a vowel: iarnă, piatră, familie, iubit. */
class IBeforeVowelRule extends SpellingRule {
  /** After p, b, m, f, v these words have one sound "я"; others keep "и": viață but material. */
  private static readonly SOFT_IA = /^(piatr|pietr|viaț|viez|fiar|abia|amiaz|miaz|biat|piaț|piaz|diavol|spiaz|împiat)/;
  /** Common words where "ье" is certain, so there is no need to ask. */
  private static readonly KNOWN_SOFT_IE =
    /^(a)?(mierc|miere|miel|obiect|subiect|piept|piel|piele|fier|pierd|piers|piedic|pies|vierm|viers)/;
  private static readonly NAMES = /^(ion|ioan|iosif|iorda)/;

  apply(cursor: Cursor): Spelling | null {
    if (cursor.letter !== 'i' || !'aeou'.includes(cursor.next) || cursor.next === '') return null;
    const { previous, next, word, index } = cursor;
    const opensSyllable = cursor.isFirst || isVowel(previous);
    const afterHardC = previous === 'h' && 'cg'.includes(cursor.at(-2)) && cursor.at(-2) !== '';

    if (next === 'o') {
      if (opensSyllable && !IBeforeVowelRule.NAMES.test(word)) return previous === 'i' ? null : spell(1, 'й');
      return afterHardC ? spell(1, 'ь') : null;
    }
    const single = { a: 'я', e: 'е', u: 'ю' }[next as 'a' | 'e' | 'u'];
    if ((opensSyllable && previous !== 'i') || afterHardC) return spell(2, single);
    if (next === 'a') {
      if (cursor.endsWith('ia') && word !== 'abia') return spell(2, 'ия');
      return IBeforeVowelRule.SOFT_IA.test(word) && index < 5 ? spell(2, 'я') : null;
    }
    if (next === 'e' && isLabial(previous) && this.isSoftIe(cursor)) {
      return IBeforeVowelRule.KNOWN_SOFT_IE.test(word) ? spell(2, 'ье') : spell(2, 'ье', 'ие');
    }
    return null;
  }

  /** miercuri → мьеркурь, but familie → фамилие, fiecare → фиекаре, copiei → копией. */
  private isSoftIe(cursor: Cursor): boolean {
    const rest = cursor.word.slice(cursor.index);
    return isConsonant(cursor.at(2)) && !/^(fie(care|șier|rul)|știe)/.test(cursor.word) && !/^ie(i|lor|ț[ei])/.test(rest);
  }
}

/** "i" after a vowel: mai → май, but aici → аичь, trăit → трэит. */
class IAfterVowelRule extends SpellingRule {
  private static readonly SEPARATE_AFTER: Readonly<Record<string, RegExp>> = {
    a: /^i(c[iăe]|cul|n(te|ti|iu)|ns|v|sm|st)/,
    e: /^i(st|sm|n[ăae]|t|c$|că|ci|ncl|ntr|n[vțt])/,
    o: /^i(st|sm|c|n[cț]|t|d)/,
    ă: /^i(t|ț|m|nd|r|es)/,
    u: /^i(t|ț|m(?!i)|nd|r|n|sm|st|e?sc|d|b|v|c)/,
    i: /^i[^\s]/,
  };

  apply(cursor: Cursor): Spelling | null {
    if (cursor.letter !== 'i' || !isVowel(cursor.previous)) return null;
    if (cursor.endsWith('i')) return spell(1, 'й');
    if (isVowel(cursor.next)) return null;
    if (/^ui/.test(cursor.word) && cursor.index === 1) return spell(1, 'й');
    const separate = IAfterVowelRule.SEPARATE_AFTER[cursor.previous];
    return spell(1, separate?.test(cursor.word.slice(cursor.index)) ? 'и' : 'й');
  }
}

/** "i" at the end of a word after a consonant: ani → ань, but zi → зи, codri → кодри. */
class FinalIRule extends SpellingRule {
  /** Little words that may stand between "a" and its verb: "a se odihni", "a nu vorbi". */
  private static readonly CLITICS = new Set('se ne vă te mă îmi îți își le îi o l i mi ți și nu mai n'.split(' '));
  private static readonly FUTURE_MARKERS = new Set('va vei vom veți vor aș'.split(' '));

  constructor(private readonly vocabulary: KnownWords | null) {
    super();
  }

  apply(cursor: Cursor): Spelling | null {
    if (!cursor.endsWith('i')) return null;
    const { word, previous, context } = cursor;
    const { joinedBefore, joinedAfter } = context;

    if (word === 'i') return spell(1, joinedBefore !== null || joinedAfter !== null ? 'й' : 'и');
    if (joinedAfter !== null && previous !== '') {
      // mi-a → мь-а, duceți-vă → дучець-вэ, but mi-l → ми-л, dați-mi → даци-мь.
      const nextHasSyllable = hasVowel(joinedAfter.replace(/i$/, ''));
      return spell(1, nextHasSyllable ? 'ь' : 'и');
    }
    const stem = word.slice(0, -1);
    if (!hasVowel(stem)) return spell(1, joinedBefore !== null && stem.length === 1 ? 'ь' : 'и');
    if (/[bcdfgkpstvzșț][lr]$/.test(stem)) return spell(1, 'и');
    const marker = context.previousWords.find((candidate) => !FinalIRule.CLITICS.has(candidate));
    if (marker === 'a') return spell(1, 'и');
    // "vor citi" is a verb, but "vor cărți" is "they want books".
    if (!FinalIRule.FUTURE_MARKERS.has(marker ?? '')) return spell(1, 'ь');
    if (!this.vocabulary?.has(word)) return spell(1, 'и', 'ь');
    // A verb in -i has a participle in -it: citi, citit. A noun does not: cărți.
    return spell(1, this.vocabulary.has(`${word}t`) ? 'и' : 'ь');
  }
}

const ALPHABET: Readonly<Record<string, string>> = {
  a: 'а', ă: 'э', â: 'ы', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', î: 'ы', j: 'ж', k: 'к',
  l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', ș: 'ш', t: 'т', ț: 'ц', u: 'у', v: 'в', w: 'в',
  x: 'кс', y: 'и', z: 'з',
};

const REMEMBERED: Readonly<Record<string, string>> = {
  'sunt$': 'сынт',
  suntem: 'сынтем',
  sunteți: 'сынтець',
  'taxi$': 'такси',
  // Letter by letter it would become "км", a kilometre.
  'cm$': 'см',
};

/** Order matters: the first rule that answers wins. */
export const createRomanianToMoldovanRules = (vocabulary: KnownWords | null): readonly SpellingRule[] => [
  new RememberedWordsRule(REMEMBERED),
  new KeyboardShortcutRule(),
  new LetterCRule(),
  new LetterGRule(),
  new LetterXRule(),
  new EaRule(),
  new LongIRule(),
  new IBeforeVowelRule(),
  new IAfterVowelRule(),
  new FinalIRule(vocabulary),
  new AlphabetRule(ALPHABET),
];

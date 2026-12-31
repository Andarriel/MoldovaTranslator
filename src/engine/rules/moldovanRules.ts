import { isMoldovanVowel as isVowel } from '../text/letters';
import { AlphabetRule, RememberedWordsRule, SpellingRule, type Cursor, type Spelling } from './SpellingRule';

const spell = (length: number, output: string, ...alternatives: string[]): Spelling =>
  alternatives.length ? { length, output, alternatives } : { length, output };

/** ч and ӂ carry their own softness: ча → cea, чо → cio, ч at the end → ci. */
class SoftConsonantRule extends SpellingRule {
  private static readonly LATIN: Readonly<Record<string, string>> = { ч: 'c', ӂ: 'g' };

  apply(cursor: Cursor): Spelling | null {
    const latin = SoftConsonantRule.LATIN[cursor.letter];
    if (!latin) return null;
    const { next } = cursor;
    if (next === 'а' || next === 'я') return spell(2, `${latin}ea`);
    return 'еиь'.includes(next) && next !== '' ? spell(1, latin) : spell(1, `${latin}i`);
  }
}

/** к and г before a soft vowel need an "h": кяр → chiar, окь → ochi. */
class HardConsonantRule extends SpellingRule {
  apply(cursor: Cursor): Spelling | null {
    if (cursor.letter === 'к' && cursor.next === 'с') return spell(2, 'x');
    if (cursor.letter === 'к' && cursor.next === 'з') return spell(2, 'x');
    if (cursor.letter !== 'к' && cursor.letter !== 'г') return null;
    const latin = cursor.letter === 'к' ? 'c' : 'g';
    const { next } = cursor;
    if (next === '' || !'еиьяю'.includes(next)) return spell(1, latin);
    if (next === 'я') return cursor.endsWith(`${cursor.letter}я`) ? spell(2, `${latin}hea`) : spell(2, `${latin}hea`, `${latin}hia`);
    return spell(1, `${latin}h`);
  }
}

/** я → ia or ea, depending on what stands before it. */
class YaRule extends SpellingRule {
  private static readonly IA_WORDS = /^(пят[рч]|вяц|фяр|абя|амяз|мяз|бят|пяц|дявол)/;

  apply(cursor: Cursor): Spelling | null {
    if (cursor.startsWith('ия')) return cursor.endsWith('ия') ? spell(2, 'ia') : spell(2, 'iia');
    if (cursor.letter !== 'я') return null;
    if (cursor.word === 'я') return spell(1, 'ea', 'ia');
    if (cursor.isFirst) return spell(1, 'ia');
    if (isVowel(cursor.previous)) {
      if (cursor.startsWith('язэ')) return spell(1, 'ea');
      return cursor.previous === 'е' ? spell(1, 'ia', 'a') : spell(1, 'ia');
    }
    return spell(1, YaRule.IA_WORDS.test(cursor.word) ? 'ia' : 'ea');
  }
}

/** After a vowel "е" was written "ie": требуе → trebuie, but поет → poet. */
class YeRule extends SpellingRule {
  private static readonly PLAIN_AFTER: Readonly<Record<string, RegExp>> = {
    а: /^е(р|д|ф|с[тр]|л(?!ор|е))/,
    о: /^е(?!$|вод|рь|лор$|шт)./,
    е: /^е./,
    у: /^е(з|л|нт|нц|т)/,
  };

  apply(cursor: Cursor): Spelling | null {
    if (cursor.letter !== 'е' || cursor.isFirst) return null;
    const { previous } = cursor;
    if (!isVowel(previous) || previous === 'и') return null;
    const isPlain = YeRule.PLAIN_AFTER[previous]?.test(cursor.word.slice(cursor.index));
    return spell(1, isPlain ? 'e' : 'ie');
  }
}

/** ы is "î" at the edges of a word and "â" inside it. */
class YRule extends SpellingRule {
  apply(cursor: Cursor): Spelling | null {
    if (cursor.letter !== 'ы') return null;
    const isEdge = cursor.isFirst || cursor.next === '';
    const afterPrefix = /^(ре|не|пре|суб|дез|бине|супра|пря|ауто)$/.test(cursor.word.slice(0, cursor.index)) && 'нм'.includes(cursor.next);
    return spell(1, isEdge || afterPrefix ? 'î' : 'â');
  }
}

const ALPHABET: Readonly<Record<string, string>> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'io', ж: 'j', з: 'z', и: 'i', й: 'i', к: 'c', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ț', ч: 'c', ш: 'ș', щ: 'șc', ъ: '',
  ы: 'â', ь: 'i', э: 'ă', ю: 'iu', я: 'ia', ӂ: 'g',
};

const REMEMBERED: Readonly<Record<string, string>> = {
  'сынт$': 'sunt',
  'сынтем$': 'suntem',
  'сынтець$': 'sunteți',
  'чя$': 'cea',
  'ачея$': 'aceea',
  'чея$': 'ceea',
  идея: 'ideea',
  'идее$': 'idee',
  'пын(?=[еий])': 'pâin',
  'мын(?=[еий])': 'mâin',
  'кын(?=[еий])': 'câin',
  'ерь$': 'ieri',
  'епур': 'iepur',
  'еш(?=[иь])': 'ieș',
  'ес$': 'ies',
  'ерт': 'iert',
  'ефтин': 'ieftin',
  'кяр$': 'chiar',
  'мынь$': 'mâini',
  'кг$': 'kg',
  'км$': 'km',
  'см$': 'cm',
};

/** Order matters: the first rule that answers wins. */
export const moldovanToRomanianRules: readonly SpellingRule[] = [
  new RememberedWordsRule(REMEMBERED),
  new SoftConsonantRule(),
  new HardConsonantRule(),
  new YaRule(),
  new YeRule(),
  new YRule(),
  new AlphabetRule(ALPHABET),
];

import { isAllCaps, normalizeLetters } from './letters';

export type TokenKind =
  /** A word to transliterate. */
  | 'word'
  /** Something that must stay exactly as typed: a formula, a Roman numeral, a link. */
  | 'literal'
  /** Spaces, punctuation and digits between words. */
  | 'separator';

export interface Token {
  readonly kind: TokenKind;
  readonly text: string;
}

const LINK = /(?:https?:\/\/|www\.)[^\s<>«»„”"]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const BRACKET_FORMULA = /(?:[A-Z][a-z]?\d*)+(?:\((?:[A-Z][a-z]?\d*)+\)\d*)+/;
const DIGITS = '0-9₀-₉⁰¹²³⁴-⁹⁺⁻';
const CHUNK = new RegExp(`(?:[\\p{L}\\p{M}]|(?<=\\p{L})[${DIGITS}])+`, 'u');
const PIECES = new RegExp(`(${LINK.source})|(${BRACKET_FORMULA.source})|(${CHUNK.source})`, 'gu');

const ELEMENTS = new Set(
  ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo ' +
    'Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg ' +
    'Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm').split(' '),
);
/** Formulas written only in capitals look like ordinary shouted words, so they are listed. */
const CAPITAL_FORMULAS = new Set(['KOH', 'CO', 'HF', 'KF', 'HCN', 'KI', 'HI']);

const ROMAN_NUMERAL = /^(?=[IVXLCDM])M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/;
/** Valid Roman numerals that are also everyday Romanian words. */
const NUMERAL_LOOKALIKES = new Set(['MI', 'DI', 'LI', 'CI', 'VI', 'MII', 'VII', 'CD', 'DC']);
/** After these words a single letter is a number or a name, not a word. */
const NUMBERED = new Set(
  ('capitolul capitol cap secolul secol sec clasa volumul volum vol partea tomul tom articolul art paragraful punctul ' +
    'grupa vitamina congresul regele papa carol ludovic petru ștefan nicolae').split(' '),
);

/** The unit in "20 °C". In Moldovan text it may be typed with the Cyrillic letter. */
const isDegreeUnit = (text: string, before: string): boolean => /^[CFСК]$/.test(text) && /[°º]\s?$/.test(before);

/** Splits one line of Romanian text into words, fixed pieces and separators. */
export class RomanianTokenizer {
  tokenize(line: string): Token[] {
    const text = normalizeLetters(line);
    const tokens: Token[] = [];
    let end = 0;
    for (const match of text.matchAll(PIECES)) {
      if (match.index > end) tokens.push({ kind: 'separator', text: text.slice(end, match.index) });
      const [piece, link, bracketFormula] = match;
      if (link || (bracketFormula && isFormula(bracketFormula))) tokens.push({ kind: 'literal', text: piece });
      else if (bracketFormula) tokens.push(...splitDigits(piece));
      else tokens.push(...splitDigits(piece));
      end = match.index + piece.length;
    }
    if (end < text.length) tokens.push({ kind: 'separator', text: text.slice(end) });
    return tokens.map((token, i) => (isFixed(token, i, tokens) ? { kind: 'literal', text: token.text } : token));
  }
}

function splitDigits(piece: string): Token[] {
  if (isFormula(piece) || /^[A-Z][0-9]+$/.test(piece)) return [{ kind: 'literal', text: piece }];
  return (piece.match(/[\p{L}\p{M}]+|[^\p{L}\p{M}]+/gu) ?? []).map((text) => ({
    kind: /\p{L}/u.test(text) ? 'word' : 'separator',
    text,
  }));
}

function isFormula(text: string): boolean {
  if (CAPITAL_FORMULAS.has(text)) return true;
  const plain = text.replace(/[()]/g, '').replace(new RegExp(`[${DIGITS}]`, 'gu'), '1');
  const parts = plain.match(/[A-Z][a-z]?|1+/g);
  if (!parts || parts.join('') !== plain) return false;
  const elements = parts.filter((part) => part !== '1' && !/^1+$/.test(part));
  if (!elements.length || !elements.every((element) => ELEMENTS.has(element))) return false;
  const hasDigits = plain.includes('1');
  // Without digits only a mix such as "NaCl" is clearly a formula: "La", "Ce" and "MOLDOVA" are not.
  return hasDigits || (elements.length > 1 && /[a-z]/.test(text));
}

function isFixed(token: Token, index: number, tokens: readonly Token[]): boolean {
  if (token.kind !== 'word') return false;
  const { text } = token;
  const before = tokens[index - 1]?.text ?? '';
  const after = tokens[index + 1]?.text ?? '';
  if (isDegreeUnit(text, before)) return true;
  if (ELEMENTS.has(text) && (/[+→⟶=]\s*\d*$/.test(before) || /^\s*[+→⟶=]/.test(after))) return true;
  if (!ROMAN_NUMERAL.test(text)) return false;

  const previousWord = tokens[index - 2]?.text ?? '';
  const isNumbered = NUMBERED.has(previousWord.toLowerCase()) && /^[\s.]+$/.test(before);
  const isOrdinal = after === '-' && /^(lea|a)$/i.test(tokens[index + 2]?.text ?? '');
  if (isNumbered || isOrdinal) return true;
  if (text.length > 1) return !(NUMERAL_LOOKALIKES.has(text) && hasShoutingNeighbour(index, tokens));
  const isListMarker = index === 0 && /^[.)]/.test(after);
  return isListMarker || ((text === 'V' || text === 'X') && !after.startsWith('.'));
}

function hasShoutingNeighbour(index: number, tokens: readonly Token[]): boolean {
  return [tokens[index - 2], tokens[index + 2]].some(
    (neighbour) => neighbour?.kind === 'word' && isAllCaps(neighbour.text) && !ROMAN_NUMERAL.test(neighbour.text),
  );
}

/** Splits one line of Moldovan text. Latin pieces are already in the target alphabet and stay as they are. */
export class MoldovanTokenizer {
  tokenize(line: string): Token[] {
    return (line.normalize('NFC').match(/[\p{Script=Cyrillic}\p{M}]+|[^\p{Script=Cyrillic}]+/gu) ?? []).map((text, i, all) => {
      if (!/^\p{Script=Cyrillic}/u.test(text)) return { kind: 'separator', text };
      return { kind: isDegreeUnit(text, all[i - 1] ?? '') ? 'literal' : 'word', text };
    });
  }
}

export interface Tokenizer {
  tokenize(line: string): Token[];
}

// @vitest-environment jsdom
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { createDocument } from '../src/documents/newDocument';
import { DocumentError, WordDocument } from '../src/documents/WordDocument';
import { WORD_NAMESPACE } from '../src/documents/wordXml';
import { CorrectionBook, createTransliterators, type Direction } from '../src/engine';

const transliterators = createTransliterators();

const MAIN = 'word/document.xml';
const PICTURE = new Uint8Array([1, 2, 3, 250]);

const docx = (body: string, others: Record<string, string> = {}): Uint8Array => {
  const root = (name: string, xml: string) =>
    strToU8(`<w:${name} xmlns:w="${WORD_NAMESPACE}" xmlns:mc="urn:mc">${xml}</w:${name}>`);
  return zipSync({
    [MAIN]: root('document', `<w:body>${body}</w:body>`),
    'word/media/image1.png': PICTURE,
    ...Object.fromEntries(Object.entries(others).map(([name, xml]) => [name, root('hdr', xml)])),
  });
};
const run = (text: string, properties = ''): string =>
  `<w:r>${properties && `<w:rPr>${properties}</w:rPr>`}<w:t xml:space="preserve">${text}</w:t></w:r>`;

function translate(file: Uint8Array, direction: Direction = 'ro-md', corrections = new CorrectionBook()) {
  const saved = WordDocument.open(file).save({
    translateLine: (line) => transliterators[direction].translateLine(line, corrections),
    canCheckSpelling: direction === 'md-ro',
  });
  const files = unzipSync(saved);
  const xml = strFromU8(files[MAIN]!);
  const texts = [...xml.matchAll(/<w:t [^>]*?(?:\/>|>([^<]*)<\/w:t>)/g)].map((match) => match[1] ?? '');
  return { files, xml, texts, lines: WordDocument.open(saved).lines };
}

describe('opening a Word document', () => {
  it('shows paragraphs, tabs, line breaks and table cells as lines', () => {
    const body =
      `<w:p><w:pPr><w:tabs><w:tab w:val="left"/></w:tabs></w:pPr><w:r><w:t>a</w:t><w:tab/><w:t>b</w:t><w:br/><w:t>c</w:t></w:r></w:p><w:p/>` +
      `<w:tbl><w:tr><w:tc><w:p>${run('d')}</w:p></w:tc></w:tr></w:tbl>`;
    expect(WordDocument.open(docx(body)).lines).toEqual(['a\tb', 'c', '', 'd']);
  });
  it('shows a text box once, although Word stores it twice', () => {
    const box = `<w:txbxContent><w:p>${run('casă')}</w:p></w:txbxContent>`;
    const body = `<w:p>${run('masă')}<w:r><mc:AlternateContent><mc:Choice>${box}</mc:Choice><mc:Fallback>${box}</mc:Fallback></mc:AlternateContent></w:r></w:p>`;
    expect(WordDocument.open(docx(body)).lines).toEqual(['masă', 'casă']);
    expect(translate(docx(body)).texts).toEqual(['масэ', 'касэ', 'касэ']);
  });
  it('explains what is wrong with other files', () => {
    const problem = (bytes: Uint8Array): unknown => {
      try {
        return WordDocument.open(bytes);
      } catch (error) {
        return error instanceof DocumentError && error.problem;
      }
    };
    expect(problem(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0]))).toBe('old-format');
    expect(problem(strToU8('just text'))).toBe('not-word');
    expect(problem(new Uint8Array())).toBe('not-word');
    expect(problem(zipSync({ 'other.txt': strToU8('x') }))).toBe('not-word');
    expect(problem(zipSync({ [MAIN]: strToU8('<w:broken') }))).toBe('not-word');
  });
});

describe('translating a Word document', () => {
  it('translates a word that Word cut into pieces as one word', () => {
    expect(translate(docx(`<w:p>${run('c')}${run('e')}${run('as')}</w:p>`)).texts.join('')).toBe('час');
  });
  it('keeps formatting at the matching place inside a word', () => {
    const { xml, texts } = translate(docx(`<w:p>${run('Școal')}${run('a', '<w:b/>')}${run(' noastră')}</w:p>`));
    expect(texts).toEqual(['Школ', 'а', ' ноастрэ'].map((t, i) => (i === 0 ? 'Шкоал' : t)));
    expect(xml).toMatch(/<w:b\/><w:noProof\/><\/w:rPr><w:t xml:space="preserve">а</);
  });
  it('leaves formulas alone, with the digits still in their own pieces', () => {
    expect(translate(docx(`<w:p>${run('Apa H')}${run('2', '<w:vertAlign w:val="subscript"/>')}${run('O')}</w:p>`)).texts)
      .toEqual(['Апа H', '2', 'O']);
  });
  it('uses the corrections', () => {
    const corrections = new CorrectionBook([{ direction: 'ro-md', source: 'seara', target: 'сеара' }]);
    expect(translate(docx(`<w:p>${run('Seara')}</w:p>`), 'ro-md', corrections).lines).toEqual(['Сеара']);
  });
  it('translates headers and footnotes and keeps pictures', () => {
    const { files } = translate(docx(`<w:p>${run('casă')}</w:p>`, {
      'word/header1.xml': `<w:p>${run('masă')}</w:p>`,
      'word/footnotes.xml': `<w:p>${run('apă')}</w:p>`,
    }));
    expect(strFromU8(files['word/header1.xml']!)).toContain('масэ');
    expect(strFromU8(files['word/footnotes.xml']!)).toContain('апэ');
    expect([...files['word/media/image1.png']!]).toEqual([...PICTURE]);
  });
  it('handles accents typed as separate characters', () => {
    expect(translate(docx(`<w:p>${run('casa\u0306')}</w:p>`)).lines).toEqual(['касэ']);
  });
  it('never loses text when an accent sits in a piece of its own', () => {
    expect(translate(docx(`<w:p>${run('casa')}${run('\u0306')}${run(' mare')}</w:p>`)).texts.join('')).toBe('касэ маре');
  });
  it('lets Word check the spelling of Romanian only', () => {
    expect(translate(docx(`<w:p>${run('casă', '<w:sz w:val="28"/>')}</w:p>`)).xml).toContain('<w:rPr><w:noProof/><w:sz');
    const romanian = translate(docx(`<w:p>${run('касэ')}</w:p>`), 'md-ro');
    expect(romanian.lines).toEqual(['casă']);
    expect(romanian.xml).not.toContain('noProof');
  });
});

it('makes a new document from typed text', () => {
  const lines = ['Бунэ <зиуа> & «пе»', '', '1.\tКасэ', 'a\u000bb'];
  expect(WordDocument.open(createDocument(lines, { canCheckSpelling: false })).lines).toEqual([...lines.slice(0, 3), 'a b']);
});

import { unzipSync, zipSync, type Unzipped } from 'fflate';
import type { TranslatedLine } from '../engine';
import { linesOf } from './DocumentLine';
import { isWordElement, parseXml, serializeXml, turnOffSpellCheck } from './wordXml';

export type DocumentProblem = 'old-format' | 'not-word';

export class DocumentError extends Error {
  constructor(readonly problem: DocumentProblem) {
    super(problem);
  }
}

export interface SaveOptions {
  readonly translateLine: (line: string) => TranslatedLine;
  /** Whether Word can check the spelling of the translation. */
  readonly canCheckSpelling: boolean;
}

const MAIN_PART = /^word\/document\d*\.xml$/;
const OTHER_PARTS = /^word\/(?:header|footer|footnotes|endnotes)\d*\.xml$/;
/** Files of Word 2003 and older, and files with a password, start with these bytes. */
const OLD_FORMAT = [0xd0, 0xcf, 0x11, 0xe0];

/**
 * An opened .docx file. Only its text is ever changed: formatting, tables and pictures
 * are passed through as they are. The original is never modified, so it can be saved many times.
 */
export class WordDocument {
  /** The text to show, line by line. */
  readonly lines: readonly string[];

  private constructor(
    private readonly files: Unzipped,
    private readonly partNames: readonly string[],
  ) {
    this.lines = partNames.flatMap((name) => {
      const lines = paragraphsOf(this.parse(name))
        .filter((paragraph) => !isDuplicate(paragraph))
        .flatMap((paragraph) => linesOf(paragraph).map((line) => line.text));
      return MAIN_PART.test(name) ? lines : lines.filter((line) => line.trim());
    });
  }

  static open(bytes: Uint8Array): WordDocument {
    if (OLD_FORMAT.every((byte, i) => bytes[i] === byte)) throw new DocumentError('old-format');
    try {
      const files = unzipSync(bytes);
      const names = Object.keys(files);
      const main = names.filter((name) => MAIN_PART.test(name));
      if (!main.length) throw new Error('No document inside');
      return new WordDocument(files, [...main, ...names.filter((name) => OTHER_PARTS.test(name)).sort()]);
    } catch {
      throw new DocumentError('not-word');
    }
  }

  /** Returns a new .docx file with every line translated. */
  save({ translateLine, canCheckSpelling }: SaveOptions): Uint8Array<ArrayBuffer> {
    const files: Unzipped = { ...this.files };
    for (const name of this.partNames) {
      const xml = this.parse(name);
      for (const line of paragraphsOf(xml).flatMap(linesOf)) {
        for (const element of line.replaceWith(translateLine(line.text))) {
          const run = element.parentElement;
          if (!canCheckSpelling && run && isWordElement(run, 'r')) turnOffSpellCheck(run);
        }
      }
      files[name] = serializeXml(xml);
    }
    return zipSync(files);
  }

  private parse(name: string): Document {
    return parseXml(this.files[name]!);
  }
}

const paragraphsOf = (xml: Document): Element[] =>
  [...xml.getElementsByTagNameNS('*', 'p')].filter((element) => isWordElement(element, 'p'));

/** Word stores text boxes twice: the second copy is for old programs and should not be shown. */
const isDuplicate = (paragraph: Element): boolean => {
  for (let parent = paragraph.parentElement; parent; parent = parent.parentElement) {
    if (parent.localName === 'Fallback') return true;
  }
  return false;
};

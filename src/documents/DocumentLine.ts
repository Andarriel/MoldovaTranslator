import type { TranslatedLine } from '../engine';
import { isWordElement } from './wordXml';

/** A part of a line that Word keeps in its own element, usually because its formatting differs. */
interface Piece {
  readonly start: number;
  readonly text: string;
  /** Null for characters that are elements themselves, such as a tab. */
  readonly element: Element | null;
}

/**
 * One line of a document. Word may cut a single word into several pieces, so the line is
 * translated as a whole and the result is then dealt back to the same pieces.
 */
export class DocumentLine {
  private readonly pieces: Piece[] = [];
  text = '';

  add(text: string, element: Element | null): void {
    // The engine works with composed letters; line breaks inside XML text are only spaces.
    const clean = text.normalize('NFC').replace(/[\r\n]/g, ' ');
    this.pieces.push({ start: this.text.length, text: clean, element });
    this.text += clean;
  }

  /** Puts the translation into the document and returns the elements that hold it. */
  replaceWith(translation: TranslatedLine): Element[] {
    const outputs = this.pieces.map(() => '');
    let start = 0;
    for (const { source, output } of translation) {
      const end = start + source.length;
      // A word whose ending is, say, bold keeps the bold part at the matching place.
      const place = (position: number): number =>
        Math.round(((Math.min(end, Math.max(start, position)) - start) * output.length) / source.length);
      this.pieces.forEach((piece, i) => {
        if (piece.start < end && piece.start + piece.text.length > start) {
          outputs[i] += output.slice(place(piece.start), place(piece.start + piece.text.length));
        }
      });
      start = end;
    }

    const changed: Element[] = [];
    this.pieces.forEach(({ element }, i) => {
      if (!element) return;
      element.textContent = outputs[i]!;
      // Without this Word drops spaces at the edges.
      element.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
      changed.push(element);
    });
    return changed;
  }
}

/** Reads the lines of a paragraph; a line break inside it starts a new one. */
export function linesOf(paragraph: Element): DocumentLine[] {
  const lines = [new DocumentLine()];
  const read = (parent: Element): void => {
    for (const child of parent.children) {
      const is = (name: string): boolean => isWordElement(child, name);
      const line = lines.at(-1)!;
      if (is('t')) line.add(child.textContent ?? '', child);
      else if (is('tab')) line.add('\t', null);
      else if (is('noBreakHyphen')) line.add('\u2011', null);
      else if (is('br') || is('cr')) lines.push(new DocumentLine());
      // Text boxes hold paragraphs of their own, which are read separately.
      else if (!is('p') && !is('pPr') && !is('rPr')) read(child);
    }
  };
  read(paragraph);
  return lines;
}

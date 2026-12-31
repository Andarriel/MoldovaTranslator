/** Small helpers for WordprocessingML, the XML inside a .docx file. */

export const WORD_NAMESPACE = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
/** "Strict" documents use a different address for the same elements. */
const WORD_NAMESPACES = new Set([WORD_NAMESPACE, 'http://purl.oclc.org/ooxml/wordprocessingml/main']);

const DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

export const isWordElement = (element: Element, name: string): boolean =>
  element.localName === name && WORD_NAMESPACES.has(element.namespaceURI ?? '');

export function parseXml(bytes: Uint8Array): Document {
  const xml = new DOMParser().parseFromString(new TextDecoder().decode(bytes), 'application/xml');
  if (xml.getElementsByTagName('parsererror').length > 0) throw new Error('Damaged XML');
  return xml;
}

export const serializeXml = (xml: Document): Uint8Array<ArrayBuffer> =>
  new TextEncoder().encode(DECLARATION + new XMLSerializer().serializeToString(xml.documentElement));

/** What the format requires to stand before "noProof" in the properties of a run. */
const BEFORE_NO_PROOF = new Set(
  'rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof'.split(' '),
);

/** Word has no spelling dictionary for Moldovan Cyrillic and would underline every word in red. */
export function turnOffSpellCheck(run: Element): void {
  const create = (name: string): Element =>
    run.ownerDocument.createElementNS(run.namespaceURI, run.prefix ? `${run.prefix}:${name}` : name);
  let properties = [...run.children].find((child) => isWordElement(child, 'rPr'));
  if (!properties) {
    properties = create('rPr');
    run.prepend(properties);
  }
  const existing = [...properties.children];
  if (existing.some((child) => isWordElement(child, 'noProof'))) return;
  const next = existing.find((child) => !BEFORE_NO_PROOF.has(child.localName));
  properties.insertBefore(create('noProof'), next ?? null);
}

import { strToU8, zipSync } from 'fflate';
import { WORD_NAMESPACE } from './wordXml';

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const WORD_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml';

/** The usual look of a school document. Sizes are in half-points, page measures in 1/1440 inch. */
const STYLE = { font: 'Times New Roman', halfPoints: 28, page: { width: 11906, height: 16838, margin: 1134 } };

/** Makes a plain .docx file from typed text, one paragraph per line. */
export function createDocument(lines: readonly string[], { canCheckSpelling }: { canCheckSpelling: boolean }): Uint8Array<ArrayBuffer> {
  const { font, halfPoints, page } = STYLE;
  const files = {
    '[Content_Types].xml':
      `<Types xmlns="${PACKAGE}/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      `<Override PartName="/word/document.xml" ContentType="${WORD_TYPE}.document.main+xml"/>` +
      `<Override PartName="/word/styles.xml" ContentType="${WORD_TYPE}.styles+xml"/></Types>`,
    '_rels/.rels': relationships(`${OFFICE}/officeDocument`, 'word/document.xml'),
    'word/_rels/document.xml.rels': relationships(`${OFFICE}/styles`, 'styles.xml'),
    'word/styles.xml':
      `<w:styles xmlns:w="${WORD_NAMESPACE}"><w:docDefaults><w:rPrDefault><w:rPr>` +
      `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/>` +
      `<w:sz w:val="${halfPoints}"/><w:szCs w:val="${halfPoints}"/>` +
      '</w:rPr></w:rPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>',
    'word/document.xml':
      `<w:document xmlns:w="${WORD_NAMESPACE}"><w:body>` +
      lines.map((line) => paragraph(line, canCheckSpelling)).join('') +
      `<w:sectPr><w:pgSz w:w="${page.width}" w:h="${page.height}"/>` +
      `<w:pgMar w:top="${page.margin}" w:right="${page.margin}" w:bottom="${page.margin}" w:left="${page.margin}"` +
      ' w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>',
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, xml]) => [name, strToU8(XML + xml)])));
}

const relationships = (type: string, target: string): string =>
  `<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${type}" Target="${target}"/></Relationships>`;

function paragraph(line: string, canCheckSpelling: boolean): string {
  if (!line) return '<w:p/>';
  const properties = canCheckSpelling ? '' : '<w:rPr><w:noProof/></w:rPr>';
  const pieces = line.split('\t').map((text) => (text ? `<w:t xml:space="preserve">${escapeXml(text)}</w:t>` : ''));
  return `<w:p><w:r>${properties}${pieces.join('<w:tab/>')}</w:r></w:p>`;
}

const escapeXml = (text: string): string =>
  text
    // Text pasted from other programs may contain control characters, which XML forbids.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

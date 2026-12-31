import { describe, expect, it } from 'vitest';
import { emptyWorkspace, FONT_SIZES, updateWorkspace, type Workspace } from '../src/app/workspace';
import { CorrectionBook } from '../src/engine';
import { parseCorrections, serializeCorrections } from '../src/storage/correctionsFile';
import { LocalWorkspaceStore } from '../src/storage/WorkspaceStore';
import type { WordDocument } from '../src/documents/WordDocument';
import { plural, strings, WORDS } from '../src/ui/strings';

const working: Workspace = { ...emptyWorkspace, source: 'seara' };
const correction = { direction: 'ro-md', source: 'seara', target: 'сеара' } as const;

class MemoryStorage {
  readonly items = new Map<string, string>();
  getItem = (key: string): string | null => this.items.get(key) ?? null;
  setItem = (key: string, value: string): void => void this.items.set(key, value);
}

describe('workspace', () => {
  it('brings cleared text back', () => {
    const cleared = updateWorkspace(working, { type: 'clear' });
    expect(cleared.source).toBe('');
    expect(updateWorkspace(cleared, { type: 'restore' }).source).toBe('seara');
  });
  it('swaps there and back without losing the original', () => {
    const there = updateWorkspace(working, { type: 'swap', translation: 'сяра' });
    expect(there).toMatchObject({ direction: 'md-ro', source: 'сяра' });
    expect(updateWorkspace(there, { type: 'swap', translation: 'different' }).source).toBe('seara');
  });
  it('uses the new translation when the text was edited after a swap', () => {
    const there = updateWorkspace(working, { type: 'swap', translation: 'сяра' });
    const edited = updateWorkspace(there, { type: 'edit', source: 'сярэ' });
    expect(updateWorkspace(edited, { type: 'swap', translation: 'seară' }).source).toBe('seară');
  });
  it('keeps the typed text while a document is open', () => {
    const content = { lines: ['Бунэ зиуа', 'copii'] } as unknown as WordDocument;
    const opened = updateWorkspace(working, { type: 'open-document', name: 'a.docx', content });
    expect(opened.document?.direction).toBe('md-ro');
    const swapped = updateWorkspace(opened, { type: 'swap', translation: 'ignored' });
    expect(swapped.document?.direction).toBe('ro-md');
    expect(updateWorkspace(swapped, { type: 'close-document' })).toEqual(working);
  });
  it('keeps the font size within limits', () => {
    expect(updateWorkspace(working, { type: 'resize', by: 100 }).fontSize).toBe(FONT_SIZES.max);
    expect(updateWorkspace(working, { type: 'resize', by: -100 }).fontSize).toBe(FONT_SIZES.min);
  });
});

describe('storage', () => {
  it('loads what was saved', () => {
    const storage = new MemoryStorage();
    const corrections = new CorrectionBook([correction]);
    expect(new LocalWorkspaceStore(storage).save({ ...working, corrections, fontSize: 25 })).toBe(true);
    const loaded = new LocalWorkspaceStore(storage).load();
    expect(loaded).toMatchObject({ source: 'seara', fontSize: 25, direction: 'ro-md' });
    expect(loaded.corrections.list()).toEqual([correction]);
  });
  it.each(['', 'broken', 'null', '[]', '{"source":5,"fontSize":"x","direction":"up"}'])('survives damaged data: %j', (junk) => {
    const storage = new MemoryStorage();
    for (const key of ['moldova-translator.text', 'moldova-translator.corrections']) storage.setItem(key, junk);
    expect(new LocalWorkspaceStore(storage).load()).toMatchObject({ source: '', fontSize: FONT_SIZES.initial });
  });
  it('reports when the browser refuses to save', () => {
    const full = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    expect(new LocalWorkspaceStore(full).save(working)).toBe(false);
  });
  it('does not overwrite corrections it has not changed', () => {
    const storage = new MemoryStorage();
    const idleTab = new LocalWorkspaceStore(storage);
    const idle = idleTab.load();
    new LocalWorkspaceStore(storage).save({ ...working, corrections: new CorrectionBook([correction]) });
    idleTab.save(idle);
    expect(new LocalWorkspaceStore(storage).load().corrections.size).toBe(1);
  });
});

describe('corrections file', () => {
  it('round-trips', () => expect(parseCorrections(serializeCorrections([correction]))).toEqual([correction]));
  it('skips bad entries', () => {
    expect(parseCorrections(JSON.stringify([null, 5, { source: 'a' }, { ...correction, target: ' ' }, correction]))).toEqual([correction]);
  });
  it('rejects other files', () => expect(() => parseCorrections('{}')).toThrow());
});

it('names the saved file after the original', () => {
  expect(strings.document.fileName('Урок 1.DOCX', 'Молдавский')).toBe('Урок 1 (молдавский).docx');
  expect(strings.document.fileName(null, 'Молдавский')).toBe('Перевод.docx');
});

it('counts words in Russian', () => {
  expect([0, 1, 2, 5, 11, 12, 21, 112].map((n) => plural(n, WORDS))).toEqual([
    '0 слов', '1 слово', '2 слова', '5 слов', '11 слов', '12 слов', '21 слово', '112 слов',
  ]);
});

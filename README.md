# MoldovaTranslator

A website that turns Romanian text (Latin alphabet) into Moldovan Cyrillic, as used in Transnistria, and back.
It runs entirely in the browser: no server, no account, and it keeps working without the internet.

- Translates as you type.
- Opens Word files (`.docx`) and saves the translation with the same formatting, tables and pictures.
- Underlines words that have more than one possible spelling and lists them beside the text.
- Lets you correct any word with a click, and remembers it.
- Leaves formulas (`H2SO4`), Roman numerals (`XX`) and links alone.

## Run it

```bash
npm install
```

```bash
npm run dev
```

`npm test` runs the tests, `npm run build` puts the finished site in `dist/`.

## Publish it

Every push to `main` is tested and published to GitHub Pages. Do this once:
repository **Settings → Pages → Source → GitHub Actions**.

## How the code is organised

| Folder | What it does |
| --- | --- |
| `src/engine/text` | Splits text into words, formulas, numerals and punctuation |
| `src/engine/rules` | Spelling rules: one small class per sound, asked in order, first answer wins |
| `src/engine/corrections` | The user's own spellings, which always beat the rules |
| `src/documents` | Reads and writes Word files, changing only their text |
| `src/app` | The state of the work: text, direction, undo, saving |
| `src/storage` | Saves to the browser behind the `WorkspaceStore` interface |
| `src/ui` | React components; all on-screen text is in `strings.ts` |

To change a spelling, add the word to a test in `tests/`, then adjust the matching rule in
`src/engine/rules/romanianRules.ts` or `moldovanRules.ts`.

Not translated in Word files: comments, charts, SmartArt and tracked deletions. Old `.doc` files must first be saved as `.docx` in Word.

Going from Cyrillic to Latin loses information (`я` may be `ia` or `ea`), so that direction can never be fully certain.

## Old version

The original Windows program is in the Git history, up to commit `f8888c5`.

## License

[AGPL-3.0](LICENSE)

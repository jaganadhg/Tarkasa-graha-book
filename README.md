# Tarkasaṃgraha · तर्कसंग्रहः

An illustrated [Quarto book](https://quarto.org/docs/books/) with all 81 numbered passages of Annaṃbhaṭṭa’s Sanskrit root text, a new plain English translation, a glossary, eight worked examples and eight short quizzes.

## Read the book

Open `_book/index.html` after rendering. For a shared reading position and bookmarks across chapters, serve the directory over HTTP or use GitHub Pages. Readers can use **/** for search, select a script from the header and bookmark individual passages. Preferences are stored in the browser. The published book uses local scripts, fonts and images.

The original language stays Sanskrit. Readers can choose Devanagari, Bengali, Assamese, Gujarati, Gurmukhi, Kannada, Malayalam, Odia, Tamil, Telugu or Roman IAST. Transliteration is automatic. Some scripts represent several Sanskrit sounds with the same letter. Tamil uses raised digits to distinguish stops, and Tamil and Gurmukhi use approximations for vocalic ṛ.

Expand **Key terms** below a passage for definitions and links. The glossary also lets you filter by Sanskrit or English. Searching for `karana` finds both *karaṇa* (instrument) and *kāraṇa* (cause). Type the diacritics to distinguish them.

## Build and check

Use Quarto CLI 1.9.38, Python 3.10+ and Node.js 20+ for the checks. No Python or npm packages are needed. Run from the project root.

```sh
quarto render
python3 scripts/check.py
node scripts/check-scripts.cjs
python3 -m http.server 8000 --directory _book
```

Visit [the local reader](http://localhost:8000). Stop the server with Ctrl+C. Use a full render after changing the chapter order, table of contents, glossary or search metadata.

## Publish on GitHub Pages

1. Add the project source, including `.github/workflows/pages.yml`, to a GitHub repository. The local reference scan, generated site and Quarto cache are ignored by Git.
2. In **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source.
3. Push to `main` or `master`, or run **Publish the Quarto book** from the **Actions** tab. The workflow builds and checks the book and deploys only `_book/`. The deployment job provides the site URL.

The workflow uses [Quarto’s setup action](https://github.com/quarto-dev/quarto-actions/tree/main/setup) and the [GitHub Pages deployment actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). All site paths are relative, so a project subdirectory works.

## Edit the edition

- `_quarto.yml` lists the chapters in order. Each chapter is a readable `.qmd` file with one second-level heading per numbered passage. Preserve the `{#s44}` style anchors and the `[Sanskrit]{.sa lang=sa-Deva}` spans. English follows the Sanskrit. Use the existing example comment to place the interactive figure.
- `scripts/study.py` supplies print page references, glossary entries, exercises and independent word forms used in search. The `related_terms` lists reuse glossary entries in other passages. Where a word has several meanings, add the section number as in `śabda@33` for sound and `śabda@59` for verbal testimony. `scripts/publish.py` adds those elements, navigation and the local search index after Quarto renders the chapters.
- `layout.html` and `assets/` contain the reader interface, styles, illustrations and script conversion tables. The web fonts and their licence are in `assets/fonts/`.

## Source and editorial scope

This reading edition was created with OpenAI models using [the 1930 volume at Sanskrit Documents](https://sanskritdocuments.org/scannedbooks/ebooks/Tarka-SangrahaReprint.pdf) (PDF, 36 MB). The local copy is `book/Tarka-SangrahaReprint.pdf`, DLI 4990010249886, Bombay Sanskrit Series LV, second edition re-impression, 1930. See [About](about.qmd) for attribution and transcription conventions. Each passage links to its starting page in the scan. For example, §44 starts on printed page 34, PDF page 111.

The eight chapters cover the root text on printed pages 1–64. The scan, commentaries, apparatus and historical English translation are excluded. The title page says “All rights reserved”. No copyleft licence was identified in the scan. The Sanskrit transcription and translations should receive a scholarly proofread before being cited as a critical edition.

## Corrections

Please report errors and suggest corrections through this repository’s **Issues** tab. Include the passage number, the text as displayed, the script you selected and your suggested correction.

The GitHub Pages workflow uses `GITHUB_REPOSITORY` to link the About page to a new issue in the publishing repository. Keep Issues enabled for that link to work. A local build without this variable displays reporting instructions. To include the link in a local build, run `GITHUB_REPOSITORY=OWNER/REPO quarto render` with your repository name.

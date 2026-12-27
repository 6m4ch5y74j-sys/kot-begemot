# кот Бегемот — standalone website

A self-contained static website: no build step, no backend, no Perchance runtime,
no external AI services. All text analysis (Hunspell WASM dictionaries, cliché and
trope rules, statistics) runs in the visitor's browser.

## Host it
Upload the contents of this folder to any static host (Netlify, GitHub Pages,
Cloudflare Pages, Vercel, an ordinary web server, etc.). Serving over HTTP(S) is
required — the Hunspell module and dictionaries are loaded with `fetch` and ES
module imports, so opening `index.html` directly via `file://` will not work.

To preview locally:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Structure
- `index.html` — page markup and metadata
- `styles.css` — parchment / brown / gold styling
- `js/` — UI, i18n, lexicons, commentary banks, analyzer, DOCX importer
- `assets/begemot.jpg` — illustration
- `dicts/` — gzipped Hunspell dictionaries (Russian, English)
- `hunspell/` — vendored hunspell-wasm (LGPL/MPL) + WASM binary

## Licence / credits
Hunspell dictionaries from `wooorm/dictionaries`; hunspell-wasm (LGPL/MPL);
Begemot's lines quoted from M. Bulgakov's *The Master and Margarita*.

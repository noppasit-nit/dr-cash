# dr cash

A static briefing for a beginner value investor. It describes how three watchlist businesses make money, what the sourced filings say defends them, and news that could change either. It is not financial advice.

Open the site from a local web server so the page can read the JSON files:

```bash
python3 -m http.server
```

Then visit the URL the server prints (usually http://127.0.0.1:8000/). Opening `index.html` directly will not load the data.

The intended public URL is https://noppasit-nit.github.io/dr-cash/ once GitHub Pages is turned on.

## How to refresh

Edit the JSON files in `data/` and commit. There is no build step. Keep figures, dates, and links copied from a source you can link. Do not add share counts, position sizes, or buy/sell language.

Set `last_updated` and `last_updated_text` in `data/meta.json` whenever you change the other files.

### `data/news.json`

An array, newest dates first on the page (the page sorts by `date` descending). Each object:

| Field | Meaning |
| --- | --- |
| `date` | `YYYY-MM-DD` |
| `symbol` | Ticker the item is about. Use `TISCO`, `KO`, or `BRK-B`, or the depositary-receipt symbol. The stock filter treats `KO` / `KO80` / `KO80X` as one company and `BRK-B` / `BRKB80` / `BRKB80X` as one company, using `aka`, `also_follow`, and `underlying` in the watchlist. |
| `headline` | Short line |
| `summary` | What happened, in sourced words |
| `impact_on_business` | Why it matters for how the business works or what defends it |
| `topic` | One tag: `earnings`, `management`, `regulation`, `competition`, `macro`, or `none` when a checked window had no material item |
| `source_name` | Name of the source |
| `url` | `http` or `https` link |

```json
{
  "date": "2026-11-29",
  "symbol": "TISCO",
  "headline": "Short headline",
  "summary": "What the source reported.",
  "impact_on_business": "Why that matters for the business or what defends it.",
  "topic": "earnings",
  "source_name": "Source name",
  "url": "https://example.com/story"
}
```

### `data/companies.json`

An array, one object per company card. Fields: `symbol`, `heading`, `name`, optional `note`, `business_model` (string or array of paragraphs), `moat`, `competitors`, `how_it_competes`, and `sources` (array of `{ "label", "url" }`).

### `data/focus.json`

`intro` plus `items`. The page shows at most 3 items. Each item has `text` and `links` (array of `{ "label", "url" }`).

### `data/watchlist.json`

`updated`, `holdings`, and `watch_only`. Each name has `symbol`, `aka`, `name`, `market`, `what_it_is`, `sector`, optional `underlying`, and `also_follow`.

### `data/meta.json`

`title`, `last_updated` (`YYYY-MM-DD`), `last_updated_text`, `refresh_cadence`, `summary`, `about`, and `footer`.

## Publishing

The site is the files at the repository root. There is no build step in the browser. `.github/workflows/pages.yml` publishes those files when GitHub Actions is the Pages source.

Pages is not turned on from this repository alone. The owner has to open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**. After this branch is on `main`, a push runs the workflow and the site is served at https://noppasit-nit.github.io/dr-cash/

`.nojekyll` is included so the other source also works: **Deploy from a branch**, branch **main**, folder **/ (root)**. Use one source. The Actions workflow expects **GitHub Actions**; with the branch source selected, that workflow’s deploy step fails.

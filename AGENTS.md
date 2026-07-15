# AGENTS.md

## Cursor Cloud specific instructions

This repository is the **Oil Bulk Pricing Manager**: a single, dependency-free static web app (vanilla HTML/CSS/JS in `index.html`, `app.js`, `styles.css`). There is no backend, database, build step, package manager, or automated test/lint tooling. All state persists in the browser via `localStorage` (key `oilBulkPricing_v2`).

### Running it (dev)
- Serve the folder statically and open it in a browser, e.g. `python3 -m http.server 8080` from the repo root, then visit `http://localhost:8080/index.html`. See `DEPLOY.md` (Option 3) for the same command.
- Serve over `http://localhost` rather than `file://`: `app.js` calls `crypto.randomUUID()`, which requires a secure context. `http://localhost` qualifies; a bare `file://` open may not in all browsers.

### Build / lint / test
- No build, lint, or automated test tooling exists. Testing is manual in the browser: open the app, enter costs under **Grade Costs**, load customers via **Sample** (or import a CSV like `sample-customers.csv`), verify the pricing table/tiers, then **Export CSV**.

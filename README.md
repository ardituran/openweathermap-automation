# OpenWeatherMap Automation

Test automation for the OpenWeatherMap API page, written with Playwright and JavaScript. This repository is a QA automation portfolio piece: it covers scenario design, a Page Object Model, a deterministic suite that runs offline, and a separate smoke suite for the live site.

## About this project

The `https://openweathermap.org/api` page lists OpenWeatherMap products and their subscribe links. The site is a third party. It gets redesigned without warning, and in December 2026 it was: the per-product cards with "API doc" links were replaced by parameter tables under top level headings.

Chasing that markup in every test is a bad deal. So the repository splits the work in two:

| Suite | Target | Runs in | Purpose |
| --- | --- | --- | --- |
| `tests/ui` | `tests/ui/fixture/index.html`, served locally | `npm test` | Deterministic checks of the page object, the card contract, and the assertions themselves |
| `tests/live` | `https://openweathermap.org/api` | `npm run test:live` | Smoke check that the real page is still reachable and still looks like itself |

A failure in `tests/ui` means this repository broke. A failure in `tests/live` may mean the site changed, which is information, not noise, because it is asked for on demand.

## Test scenarios

The fixture suite in `tests/ui/api-page.spec.js` runs twice, once on desktop Chrome and once on a Pixel 5 profile:

1. **Page load** — the page answers with HTTP 200, the main heading is visible and carries the expected text, and the title contains "Weather API".
2. **Product cards** — the page renders exactly the five expected product headings, compared as an ordered list, not a minimum count.
3. **Documentation links** — every product card has a documentation link pointing at the path listed in `helpers/testData.js`.
4. **Subscribe links** — every product card has a subscribe link pointing at the pricing path.
5. **Unknown product** — a product name that does not exist matches zero cards. This is the negative case that proves the locators are specific.
6. **Layout** — the document does not scroll horizontally, and the subscribe link is visible on the current viewport.

The live smoke suite in `tests/live/api-page.spec.js` is tagged `@live` and checks three facts that survive a redesign: HTTP 200 with the right title, a non-empty top level heading, and at least four top level headings plus one subscribe link.

## Tech stack

- Playwright Test (`@playwright/test` version 1.40 and up)
- JavaScript (Node.js 18 or higher)
- Page Object Model in `pages/APIPage.js`
- A dependency free static server for the fixture, `tools/serve-fixture.js`, started by Playwright's `webServer` option

## Project structure

```
openweathermap-automation/
├── pages/
│   └── APIPage.js                 # Page Object Model for the fixture contract
├── helpers/
│   └── testData.js                # product list and live expectations
├── tests/
│   ├── ui/
│   │   ├── api-page.spec.js       # 6 deterministic scenarios
│   │   └── fixture/index.html     # static mirror of the page contract
│   └── live/
│       └── api-page.spec.js       # 3 live smoke scenarios, tagged @live
├── tools/
│   ├── serve-fixture.js           # static server for tests/ui/fixture
│   └── check-no-secrets.sh        # credential scanner, also run by the pre-commit hook
├── .githooks/pre-commit           # runs the scanner on staged changes
├── playwright.config.js           # two targets, three projects
├── package.json
└── README.md
```

What each part does:

- `pages/APIPage.js` hides the selector details behind methods such as `productCard()`, `productDocLink()`, and `getProductNames()`. The tests describe behaviour, not HTML.
- `helpers/testData.js` is the single place to update when the product list changes. No test code needs editing.
- `tests/ui/fixture/index.html` is a static page that mirrors the contract the page object expects. It is deliberately small and readable, so a reviewer can see what the suite is asserting against.
- `tools/check-no-secrets.sh` stops a commit that carries a credential. It prints the pattern name and the file, never the value.

## Getting started

Prerequisites: Node.js 18 or higher and npm.

```bash
git clone <this repository>
cd openweathermap-automation
npm install
npx playwright install chromium
```

Run the deterministic suite:

```bash
npm test
```

Run the live smoke suite against the real site:

```bash
npm run test:live
```

All npm scripts:

| Command | What it does |
| --- | --- |
| `npm test` | run the fixture suite, desktop and mobile |
| `npm run test:live` | run the live smoke suite, tagged `@live` |
| `npm run test:headed` | run the fixture suite with a visible browser |
| `npm run test:debug` | run the fixture suite in debug mode |
| `npm run test:ui` | open the interactive Playwright UI mode |
| `npm run test:report` | open the HTML report of the last run |
| `npm run serve:fixture` | serve the fixture manually on port 8080 |
| `npm run check:secrets` | scan tracked files for credentials |
| `npm run check:secrets:staged` | scan staged changes only, used by the hook |

### Pre-commit hook

The scanner is not installed automatically. Turn it on once per clone:

```bash
git config core.hooksPath .githooks
```

After that, every commit runs `tools/check-no-secrets.sh --staged` and is blocked when a finding appears. The scanner exits 0 when the tree is clean and 1 when there is at least one finding. Run it over the whole tree with `npm run check:secrets`.

## Sample test report

Real runs on 2026-12-15, Node 24.22.3, Playwright 1.66.0, single worker. Output trimmed, test names kept.

```bash
$ npm test
Running 12 tests using 1 worker
  ✓ [ui-desktop] › loads the page with a visible main heading (1.5s)
  ✓ [ui-desktop] › renders exactly the expected product cards (1.5s)
  ✓ [ui-desktop] › every product card has a documentation link to the expected path (1.4s)
  ✓ [ui-desktop] › every product card has a subscribe link pointing at pricing (1.3s)
  ✓ [ui-desktop] › an unknown product name matches nothing (1.0s)
  ✓ [ui-desktop] › the layout does not scroll horizontally (1.8s)
  ✓ [ui-mobile]  › ... the same six scenarios on a Pixel 5 profile
  12 passed (58.5s)
```

```bash
$ npm run test:live
Running 3 tests using 1 worker
  ✓ [live] › @live the API page is reachable and titled correctly (7.5s)
  ✓ [live] › @live the main heading is visible (6.5s)
  ✓ [live] › @live the page still lists products and a subscribe entry point (5.0s)
  3 passed (32.3s)
```

The fixture suite was also checked for the opposite: a single wrong heading in `tests/ui/fixture/index.html` turns three scenarios red, and reverting it turns them green again. A suite that cannot fail is decoration.

## Configuration

Main settings in `playwright.config.js`:

- Three projects: `ui-desktop` and `ui-mobile` run `tests/ui` against `http://127.0.0.1:8080`, `live` runs `tests/live` against `https://openweathermap.org` and only picks up `@live` tests.
- `webServer` starts `node tools/serve-fixture.js` and waits for it to answer on `/api`. `reuseExistingServer` is on locally, off on CI.
- Timeout 30 seconds per test, 5 seconds per assertion, 10 seconds per action.
- One worker by default, because the suite is small and the target is local. Set `PW_WORKERS` on a bigger runner.
- On CI: 2 retries, 1 worker, HTML report written without opening a browser.
- Failure evidence: screenshot on failure, video kept on failure, trace on the first retry.

## Notes and limitations

- The live page is a third party. It was redesigned in December 2026: product cards with "API doc" links became parameter tables under top level headings such as `One Call API v 4.0`. That is why the live suite is smoke only and the product level assertions run against the fixture.
- The fixture is a hand written mirror, not a recording of the real page. When the live contract changes in a way that matters, update the fixture and `helpers/testData.js` together, and say so in the pull request.
- Nothing here calls the OpenWeatherMap API with a key. Request level testing, including 200, 401, and 429 responses, is a separate scope and is not implemented yet.
- No continuous integration workflow exists yet. The suites are run locally.

## AI disclosure

Parts of this repository were written by AI coding agents, and the disclosure here is written to be checkable rather than comfortable.

- Documentation commits in November 2026 were produced by a Multica agent (`Multica Agent` as commit author). `git log --author="Multica Agent"` lists them.
- Commit `9c60e97` added `tools/check-no-secrets.sh` and `.githooks/pre-commit`. That commit was made by the agent, so an earlier version of this section was wrong when it said the agent only ever touched `README.md`.
- The December 2026 refactor that split the fixture suite from the live suite, tightened the assertions, and rewrote this README was written by a Multica agent operating on behalf of Idris Ardi, with Idris Ardi as the commit author and reviewer. Every commit carries that author, so the honest signal is the review trail in the pull request, not the author field.

If a claim above does not match `git log`, the log wins.

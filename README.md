# OpenWeatherMap Automation

[![CI](https://github.com/ardituran/openweathermap-automation/actions/workflows/ci.yml/badge.svg)](https://github.com/ardituran/openweathermap-automation/actions/workflows/ci.yml)

Test automation for the OpenWeatherMap API page, written with Playwright and JavaScript. This repository is a QA automation portfolio piece: it covers scenario design, a Page Object Model, a deterministic suite that runs offline, a separate smoke suite for the live site, an API contract suite, and continuous integration.

## About this project

The `https://openweathermap.org/api` page lists OpenWeatherMap products and their subscribe links. The site is a third party. It gets redesigned without warning, and in December 2026 it was: the per-product cards with "API doc" links were replaced by parameter tables under top level headings.

Chasing that markup in every test is a bad deal. So the repository splits the work in two:

| Suite | Target | Runs in | Purpose |
| --- | --- | --- | --- |
| `tests/ui` | `tests/ui/fixture/index.html`, served locally | `npm test` | Deterministic checks of the page object, the card contract, and the assertions themselves |
| `tests/api` | `tools/serve-api-stub.js`, served locally | `npm test` | Contract checks on the current weather endpoint: status handling, body schema, parameters |
| `tests/live` and `tests/api/live` | `openweathermap.org/api` and `api.openweathermap.org` | `npm run test:live` | Smoke check that the real page and the real API still behave like themselves |

A failure in `tests/ui` or `tests/api` means this repository broke. A failure in the live suites may mean the third party changed, which is information, not noise, because it is asked for on demand.

## Test scenarios

The fixture suite in `tests/ui/api-page.spec.js` runs twice, once on desktop Chrome and once on a Pixel 5 profile:

1. **Page load** — the page answers with HTTP 200, the main heading is visible and carries the expected text, and the title contains "Weather API".
2. **Product cards** — the page renders exactly the five expected product headings, compared as an ordered list, not a minimum count.
3. **Documentation links** — every product card has a documentation link pointing at the path listed in `helpers/testData.js`.
4. **Subscribe links** — every product card has a subscribe link pointing at the pricing path.
5. **Unknown product** — a product name that does not exist matches zero cards. This is the negative case that proves the locators are specific.
6. **Layout** — the document does not scroll horizontally, and the subscribe link is visible on the current viewport.

The live smoke suite in `tests/live/api-page.spec.js` is tagged `@live` and checks three facts that survive a redesign: HTTP 200 with the right title, a non-empty top level heading, and at least four top level headings plus one subscribe link.

The API suite in `tests/api/stub.spec.js` runs against a local stub of `GET /data/2.5/weather` and covers nine cases:

1. **Valid request** — 200 with a body that matches the JSON schema in `helpers/apiSchema.js`.
2. **Missing key** — 401, with `cod` and `message` in the body.
3. **Wrong key** — 401.
4. **Unknown city** — 404, not an empty 200.
5. **Rate limit** — 429 with a `Retry-After` header.
6. **Coordinates out of range** — 400.
7. **Coordinates in range** — 200, coordinates echoed back.
8. **Units** — `units=metric` returns a number inside the Celsius range.
9. **Unknown path** — 404 with an error body.

The live API suite in `tests/api/live/live.spec.js` repeats the three cases worth confirming against the real service: 200 with a valid key, 401 with a wrong key, and 404 for an unknown city. It is tagged `@live`, needs `OPENWEATHER_API_KEY`, and skips with a reason when the key is absent. The reasoning behind the split is written in `docs/api-test-plan.md`, including what is deliberately out of scope and why.

## Tech stack

- Playwright Test (`@playwright/test` version 1.40 and up), including its built in API request client
- `ajv` for JSON schema validation of API responses
- JavaScript (Node.js 18 or higher)
- Page Object Model in `pages/APIPage.js`
- Two dependency free local servers: `tools/serve-fixture.js` for the UI fixture and `tools/serve-api-stub.js` for the API contract, both started by Playwright's `webServer` option

## Project structure

```
openweathermap-automation/
├── pages/
│   └── APIPage.js                 # Page Object Model for the fixture contract
├── helpers/
│   ├── testData.js                # product list and live UI expectations
│   └── apiSchema.js               # JSON schema for the API response and error bodies
├── tests/
│   ├── ui/
│   │   ├── api-page.spec.js       # 6 deterministic UI scenarios
│   │   └── fixture/index.html     # static mirror of the page contract
│   ├── api/
│   │   ├── stub.spec.js           # 9 API contract cases against the local stub
│   │   └── live/live.spec.js      # 3 live API cases, tagged @live
│   └── live/
│       └── api-page.spec.js       # 3 live UI smoke cases, tagged @live
├── tools/
│   ├── serve-fixture.js           # static server for tests/ui/fixture
│   ├── serve-api-stub.js          # local stand-in for /data/2.5/weather
│   └── check-no-secrets.sh        # credential scanner, also run by the pre-commit hook
├── docs/
│   └── api-test-plan.md           # scope, cases, data, and out of scope decisions
├── .github/workflows/
│   ├── ci.yml                     # static checks plus the offline suites, Node 20 and 22
│   └── nightly-live.yml           # live suites at 01.00 WIB, or on demand
├── .githooks/pre-commit           # runs the scanner on staged changes
├── playwright.config.js           # three local projects, one live project
├── package.json
└── README.md
```

What each part does:

- `pages/APIPage.js` hides the selector details behind methods such as `productCard()`, `productDocLink()`, and `getProductNames()`. The tests describe behaviour, not HTML.
- `helpers/testData.js` is the single place to update when the product list changes. No test code needs editing.
- `tests/ui/fixture/index.html` is a static page that mirrors the contract the page object expects. It is deliberately small and readable, so a reviewer can see what the suite is asserting against.
- `tools/serve-api-stub.js` is a hand written stand-in for `GET /data/2.5/weather`. It returns realistic bodies and the documented error codes, so the API cases can run offline and without a key. It is a stub, not a record and replay tool: every response is readable in the file.
- `helpers/apiSchema.js` holds the JSON schemas, so the stub suite and the live suite check the same shape.
- `tools/check-no-secrets.sh` stops a commit that carries a credential. It prints the pattern name and the file, never the value.

## Getting started

Prerequisites: Node.js 18 or higher and npm.

```bash
git clone <this repository>
cd openweathermap-automation
npm install
npx playwright install chromium
```

Run the deterministic suites:

```bash
npm test
```

That runs the UI suite on desktop and mobile, and the API contract suite. No key, no network.

Run the live suites against the real site and the real API:

```bash
OPENWEATHER_API_KEY=your-key npm run test:live
```

Without `OPENWEATHER_API_KEY` the live API cases are skipped with a stated reason, and the live UI smoke cases still run. Copy `.env.example` to `.env` if you prefer a file; `.env` is ignored by git.

All npm scripts:

| Command | What it does |
| --- | --- |
| `npm test` | run the UI suite and the API contract suite |
| `npm run test:api` | run the API contract suite only |
| `npm run test:live` | run the live suites, tagged `@live` |
| `npm run test:headed` | run the UI suite with a visible browser |
| `npm run test:debug` | run the UI suite in debug mode |
| `npm run test:ui` | open the interactive Playwright UI mode |
| `npm run test:report` | open the HTML report of the last run |
| `npm run serve:fixture` | serve the UI fixture manually on port 8080 |
| `npm run serve:api-stub` | serve the API stub manually on port 8081 |
| `npm run check:secrets` | scan tracked files for credentials |
| `npm run check:secrets:staged` | scan staged changes only, used by the hook |

### Pre-commit hook

The scanner is not installed automatically. Turn it on once per clone:

```bash
git config core.hooksPath .githooks
```

After that, every commit runs `tools/check-no-secrets.sh --staged` and is blocked when a finding appears. The scanner exits 0 when the tree is clean and 1 when there is at least one finding. Run it over the whole tree with `npm run check:secrets`.

## Continuous integration

Two workflows, with different jobs.

`ci.yml` runs on every push to `main` and on every pull request:

| Job | What it does |
| --- | --- |
| Static checks | `node --check` on every JavaScript file, then `tools/check-no-secrets.sh --all` |
| Test, Node 20 and 22 | `npm ci`, install Chromium, `npm test`, upload the HTML report as an artifact for 7 days |

Both suites in `npm test` are offline, so this workflow needs no secrets and no network access beyond npm and the browser download.

`nightly-live.yml` runs at 18:00 UTC, which is 01:00 WIB, and can also be started by hand from the Actions tab. It runs `npm run test:live` and keeps the report for 14 days.

Reading a failure:

1. Open the failing run in the Actions tab.
2. Download the `playwright-report` artifact for that Node version.
3. Unzip it and open `index.html`. Traces, screenshots, and videos are inside.
4. To reproduce locally, run the same command from the job log with the same Node version.

### Adding the API key as a secret

The nightly workflow reads `OPENWEATHER_API_KEY` from repository secrets. Without it, the three live API cases are skipped and the live UI smoke cases still run.

Through the browser:

1. Open the repository on GitHub, then **Settings**.
2. In the left sidebar, **Secrets and variables**, then **Actions**.
3. Click **New repository secret**.
4. Name it `OPENWEATHER_API_KEY` and paste the key as the value.
5. Click **Add secret**.

Through the web address, once you are signed in: `https://github.com/ardituran/openweathermap-automation/settings/secrets/actions`.

Through the `gh` command line:

```bash
gh secret set OPENWEATHER_API_KEY --repo ardituran/openweathermap-automation
# paste the key when prompted, or pipe it with --body
```

GitHub never shows a secret value again after it is saved. It only shows the name and the last update time, so the way to confirm the key works is to run the nightly workflow by hand and read the result.

## Sample test report

Real runs on 2026-12-15, Node 24.22.3, Playwright 1.66.0, single worker. Output trimmed, test names kept.

```bash
$ npm test
Running 21 tests using 1 worker
  ✓ [ui-desktop] › loads the page with a visible main heading (1.5s)
  ✓ [ui-desktop] › ... the other five UI scenarios
  ✓ [ui-mobile]  › ... the same six scenarios on a Pixel 5 profile
  ✓ [api-stub]   › ... the nine API contract cases
  21 passed (30.2s)
```

```bash
$ npm run test:live
Running 6 tests using 1 worker
  ✓ [live] › @live the API page is reachable and titled correctly (3.9s)
  ✓ [live] › @live the main heading is visible (2.9s)
  ✓ [live] › @live the page still lists products and a subscribe entry point (2.9s)
  - [live] › 3 live API cases skipped, OPENWEATHER_API_KEY is not set
  3 passed, 3 skipped (15.8s)
```

Both suites were also checked for the opposite. A single wrong heading in `tests/ui/fixture/index.html` turns three UI scenarios red, and reverting it turns them green again. On the API side, the first draft of the schema capped temperature at 100, which failed immediately against a Kelvin response and was corrected. A suite that cannot fail is decoration.

## Configuration

Main settings in `playwright.config.js`:

- Four projects: `ui-desktop` and `ui-mobile` run `tests/ui`, `api-stub` runs `tests/api` against `http://127.0.0.1:8081`, and `live` picks up everything tagged `@live` against the real site.
- Two `webServer` entries start `node tools/serve-fixture.js` and `node tools/serve-api-stub.js`, and wait for each to answer. `reuseExistingServer` is on locally, off on CI.
- Timeout 30 seconds per test, 5 seconds per assertion, 10 seconds per action.
- One worker by default, because the suite is small and the target is local. Set `PW_WORKERS` on a bigger runner.
- On CI: 2 retries, 1 worker, HTML report written without opening a browser.
- Failure evidence: screenshot on failure, video kept on failure, trace on the first retry.

## Notes and limitations

- The live page is a third party. It was redesigned in December 2026: product cards with "API doc" links became parameter tables under top level headings such as `One Call API v 4.0`. That is why the live suite is smoke only and the product level assertions run against the fixture.
- The fixture is a hand written mirror, not a recording of the real page. When the live contract changes in a way that matters, update the fixture and `helpers/testData.js` together, and say so in the pull request.
- The API contract suite runs against a stub, so it proves the suite can tell a correct response from a wrong one. It does not prove the provider behaves that way today. The three live API cases cover the part where the stub could be lying, and they need `OPENWEATHER_API_KEY`.
- There is no key in this repository and none in git history. The live API cases skip without one.
- Real rate limit exhaustion is not tested. It needs a paid plan or a long loop against a shared key, and the 429 path is asserted on the stub instead. The full scope decision is in `docs/api-test-plan.md`.
- `ci.yml` and `nightly-live.yml` wait for a push before they run. The nightly report after the first scheduled run is the real proof that the cron entry works, and there was no scheduled run before this file existed.
- The nightly workflow degrades instead of failing when `OPENWEATHER_API_KEY` is missing: it skips the three live API cases and stays green on the UI smoke cases. A green nightly run therefore does not prove the API key works. Read the skip count in the log.

## AI disclosure

Parts of this repository were written by AI coding agents, and the disclosure here is written to be checkable rather than comfortable.

- Documentation commits in November 2026 were produced by a Multica agent (`Multica Agent` as commit author). `git log --author="Multica Agent"` lists them.
- Commit `9c60e97` added `tools/check-no-secrets.sh` and `.githooks/pre-commit`. That commit was made by the agent, so an earlier version of this section was wrong when it said the agent only ever touched `README.md`.
- The December 2026 refactor that split the fixture suite from the live suite, tightened the assertions, and rewrote this README was written by a Multica agent operating on behalf of Idris Ardi, with Idris Ardi as the commit author and reviewer. Every commit carries that author, so the honest signal is the review trail in the pull request, not the author field.

If a claim above does not match `git log`, the log wins.

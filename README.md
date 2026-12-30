# OpenWeatherMap Automation

[![CI](https://github.com/ardituran/openweathermap-automation/actions/workflows/ci.yml/badge.svg)](https://github.com/ardituran/openweathermap-automation/actions/workflows/ci.yml)

Test automation for the OpenWeatherMap API page, written with Playwright and JavaScript. This repository is a QA automation portfolio piece: it covers scenario design, a Page Object Model, a deterministic suite that runs offline, a separate smoke suite for the live site, an API contract suite, and continuous integration.

How it works, in plain language: [English](docs/how-it-works.md) | [Bahasa Indonesia](docs/cara-kerja.md).

New to this repo? Start here: [Onboarding, setup to first green run](docs/onboarding.md) | [Onboarding, dari nol sampai hijau](docs/onboarding-id.md).

## Repo card

- **What is this?** A Playwright + JavaScript test suite for the OpenWeatherMap API page and its two main endpoints.
- **What is it for?** A QA automation portfolio piece. It shows a deterministic offline suite, a separate live smoke suite, an API contract suite, and CI with guardrails.
- **How does it run?** `npm install`, `npx playwright install chromium`, then `npm test`. No API key and no network needed. The live suites need `OPENWEATHER_API_KEY` and run with `npm run test:live`.
- **What do I need?** Node.js 20 or higher and npm. An OpenWeatherMap key only for the live API cases.
- **What are the limits?** The UI and API suites run against a local fixture and a local stub, not the real service. The live suites are smoke only, because the third party page was redesigned without warning in December 2026.

### Frequently asked questions

**Why do the live API cases say `skipped`?** `OPENWEATHER_API_KEY` is not set. The cases skip with a stated reason and the rest of the run stays green. A green nightly run therefore does not prove the key works; read the skip count.

**Why does the visual test skip on my laptop?** The baseline image was rendered on the ubuntu-24.04 CI runner. Font metrics differ between machines, so the case runs on CI only and skips locally with a reason.

**Can I use an AI assistant on this repo?** Yes. Read [docs/maintain-with-ai.md](docs/maintain-with-ai.md) first. It lists ready-to-paste prompts and the guardrails an AI must respect.

## Docs

- [docs/onboarding.md](docs/onboarding.md): from clone to first green run, in simple English.
- [docs/onboarding-id.md](docs/onboarding-id.md): panduan yang sama dalam bahasa Indonesia.
- [docs/how-it-works.md](docs/how-it-works.md): design, suites, and folders in simple English.
- [docs/cara-kerja.md](docs/cara-kerja.md): cara kerja repo dalam bahasa Indonesia.
- [docs/api-test-plan.md](docs/api-test-plan.md): scope and reasoning of the API suites, including what is out of scope.
- [docs/maintain-with-ai.md](docs/maintain-with-ai.md): how to change this repo with an AI assistant, with prompts and rules.

## About this project

The `https://openweathermap.org/api` page lists OpenWeatherMap products and their subscribe links. The site is a third party. It gets redesigned without warning, and in December 2026 it was: the per-product cards with "API doc" links were replaced by parameter tables under top level headings.

Chasing that markup in every test is a bad deal. So the repository splits the work in two:

| Suite | Target | Runs in | Purpose |
| --- | --- | --- | --- |
| `tests/ui` | `tests/ui/fixture/index.html`, served locally | `npm test` | Deterministic checks of the page object, the card contract, the visual baseline, and the assertions themselves |
| `tests/api` | `tools/serve-api-stub.js`, served locally | `npm test` | Contract checks on the current weather and forecast endpoints: status handling, body schema, parameters |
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
7. **Visual baseline** — `tests/ui/visual.spec.js` compares a full page screenshot against a stored baseline, one per project, with a 1% pixel tolerance.
8. **Accessibility** — `tests/ui/a11y.spec.js` runs axe on the fixture and fails on serious or critical findings only.

The live smoke suite in `tests/live/api-page.spec.js` is tagged `@live` and checks three facts that survive a redesign: HTTP 200 with the right title, a non-empty top level heading, and at least four top level headings plus one subscribe link.

The API suite runs against a local stub of two endpoints, `GET /data/2.5/weather` and `GET /data/2.5/forecast`.

Current weather, positive cases in `tests/api/stub.spec.js`:

1. **Valid request** — 200 with a body that matches the JSON schema in `helpers/apiSchema.js`.
2. **Coordinates in range** — 200, coordinates echoed back.
3. **Units** — `units=metric` returns a number inside the Celsius range.

Forecast, positive cases in `tests/api/forecast.spec.js`, a list shape instead of one object:

1. **Valid request** — 200, body matches the forecast schema, `list` not empty, `cnt` equals list length.
2. **Slot order** — every slot is 3 hours apart.
3. **`cnt=2`** — the list is cut to exactly two slots.
4. **Units** — every slot falls inside the Celsius range with `units=metric`.

Error cases live in one table, `tests/api/data/errorCases.json`, run by `tests/api/error-cases.spec.js`. One row per case: missing key on weather, wrong key on weather, unknown city on weather, rate limit with `Retry-After`, latitude above 90, unknown path, missing key on forecast, unknown city on forecast.

The live API suite in `tests/api/live/live.spec.js` repeats the cases worth confirming against the real service: 200 with a valid key, 401 with a wrong key, 404 for an unknown city, a response inside the 2 second budget, forecast 200 with a schema-valid list, and forecast with `cnt=3`. It is tagged `@live`, needs `OPENWEATHER_API_KEY`, and skips with a reason when the key is absent. The reasoning behind the split is written in `docs/api-test-plan.md`, including what is deliberately out of scope and why.

## Tech stack

- Playwright Test (`@playwright/test` version 1.40 and up), including its built in API request client
- `ajv` for JSON schema validation of API responses
- `@axe-core/playwright` for the accessibility check on the fixture page
- JavaScript (Node.js 20 or higher, because Playwright 1.66 needs it)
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
│   │   ├── a11y.spec.js           # accessibility check on the fixture
│   │   ├── visual.spec.js         # stores and compares a screenshot baseline
│   │   ├── visual.spec.js-snapshots/  # one baseline per project, rendered on Linux
│   │   └── fixture/index.html     # static mirror of the page contract
│   ├── api/
│   │   ├── stub.spec.js           # 3 current weather contract cases against the local stub
│   │   ├── forecast.spec.js       # 4 forecast contract cases against the local stub
│   │   ├── error-cases.spec.js    # runs the rows in data/errorCases.json
│   │   ├── data/errorCases.json   # 8 negative cases, one row each
│   │   └── live/live.spec.js      # 6 live API cases, tagged @live
│   └── live/
│       └── api-page.spec.js       # 3 live UI smoke cases, tagged @live
├── tools/
│   ├── serve-fixture.js           # static server for tests/ui/fixture
│   ├── serve-api-stub.js          # local stand-in for weather and forecast
│   ├── check-no-secrets.sh        # credential scanner, also run by the pre-commit hook
│   ├── check-test-patterns.sh     # fails when a banned test pattern comes back
│   └── check-tests-catch.js       # breaks the suite on purpose and expects red
├── docs/
│   ├── api-test-plan.md
│   ├── cara-kerja.md
│   ├── how-it-works.md
│   ├── maintain-with-ai.md
│   ├── onboarding-id.md
│   └── onboarding.md
│   ├── api-test-plan.md           # scope, cases, data, and out of scope decisions
│   ├── how-it-works.md            # plain language guide, English
│   ├── cara-kerja.md              # plain language guide, Bahasa Indonesia
│   ├── onboarding.md              # setup, troubleshooting, path by level, English
│   └── onboarding-id.md           # setup, troubleshooting, path by level, Bahasa Indonesia
├── .github/
│   ├── dependabot.yml             # weekly npm and GitHub Actions updates
│   └── workflows/
│       ├── ci.yml                 # static checks plus the offline suites, Node 20 and 22
│       ├── nightly-live.yml       # live suites at 22.00 WIB, or on demand
│       ├── nightly-watch.yml      # fails when the last nightly run is over 26 hours old
│       └── update-baselines.yml   # by hand: re-render the two visual baselines on ubuntu-24.04
├── .githooks/pre-commit           # runs the scanner on staged changes
├── playwright.config.js           # three local projects, one live project
├── package.json
└── README.md
```

What each part does:

- `pages/APIPage.js` hides the selector details behind methods such as `productCard()`, `productDocLink()`, and `getProductNames()`. The tests describe behaviour, not HTML.
- `helpers/testData.js` is the single place to update when the product list changes. No test code needs editing.
- `tests/ui/fixture/index.html` is a static page that mirrors the contract the page object expects. It is deliberately small and readable, so a reviewer can see what the suite is asserting against.
- `tools/serve-api-stub.js` is a hand written stand-in for `GET /data/2.5/weather` and `GET /data/2.5/forecast`. It returns realistic bodies and the documented error codes, so the API cases can run offline and without a key. It is a stub, not a record and replay tool: every response is readable in the file.
- `helpers/apiSchema.js` holds the JSON schemas, so the stub suite and the live suite check the same shape.
- `tools/check-no-secrets.sh` stops a commit that carries a credential. It prints the pattern name and the file, never the value.
- `tools/check-test-patterns.sh` fails the build when a pattern this suite decided against comes back: `waitForTimeout`, `networkidle`, upward `xpath=..` traversal, or `expect(true).toBeTruthy()`. Each one carries its reason in the script.
- `tests/api/data/errorCases.json` holds the negative API cases as a table. Adding one is a row, not a new code block.
- `tools/check-tests-catch.js` proves the suite can still fail. It renames a product in the fixture and expects the UI case to notice, makes the stub answer 200 for an unknown city and expects the contract case to notice, then makes the forecast stub return an empty slot list and expects the forecast case to notice. Files are restored afterwards.

## Getting started

Prerequisites: Node.js 20 or higher and npm. First time here? `docs/onboarding.md` walks the same steps with expected output, common errors, and a path for junior, mid, and senior levels.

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
| `npm test` | run the UI suite, the API contract suite, the accessibility check, and the visual check |
| `npm run test:api` | run the API contract suite only |
| `npm run test:stability` | run the offline suites three times in a row |
| `npm run test:live` | run the live suites, tagged `@live` |
| `npm run test:headed` | run the UI suite with a visible browser |
| `npm run test:debug` | run the UI suite in debug mode |
| `npm run test:ui` | open the interactive Playwright UI mode |
| `npm run test:report` | open the HTML report of the last run |
| `npm run serve:fixture` | serve the UI fixture manually on port 8080 |
| `npm run serve:api-stub` | serve the API stub manually on port 8081 |
| `npm run check:secrets` | scan tracked files for credentials |
| `npm run check:patterns` | fail if a banned test pattern came back |
| `npm run check:mutation` | break the suite on purpose and expect a red run |
| `npm run check:secrets:staged` | scan staged changes only, used by the hook |

### Pre-commit hook

The scanner is not installed automatically. Turn it on once per clone:

```bash
git config core.hooksPath .githooks
```

After that, every commit runs `tools/check-no-secrets.sh --staged` and is blocked when a finding appears. The scanner exits 0 when the tree is clean and 1 when there is at least one finding. Run it over the whole tree with `npm run check:secrets`.

## Continuous integration

Four workflows, with different jobs.

`ci.yml` runs on every push to `main` and on every pull request:

| Job | What it does |
| --- | --- |
| Static checks | `node --check` on every JavaScript file, `tools/check-no-secrets.sh --all`, then `tools/check-test-patterns.sh` |
| Test, Node 20 and 22 | `npm ci`, install Chromium, `npm test`, upload the HTML report and the JUnit results as artifacts for 7 days |
| Stability, 3 repeats | `npm run test:stability`, to catch a test that passes once by luck |
| Mutation check | `npm run check:mutation`, which breaks the suite on purpose and fails if it stays green |

Every suite in `npm test` is offline, so this workflow needs no secrets and no network access beyond npm and the browser download.

`nightly-live.yml` runs at 15:00 UTC, which is 22:00 WIB, and can also be started by hand from the Actions tab. It runs `npm run test:live` and keeps the report for 14 days.

`update-baselines.yml` has no trigger except the Run workflow button. It renders the two visual screenshots on `ubuntu-24.04`, uploads them as the `visual-baselines` artifact for 7 days, and never writes to the repo. That is the only supported way to refresh a baseline, because the baseline has to come from the same image CI uses.

`nightly-watch.yml` runs at 02:00 UTC, which is 09:00 WIB. It looks up the newest run of `nightly-live.yml` and goes red when that run is older than 26 hours. A scheduled workflow cannot notice its own absence, so this is the observer that turns a missing night into a visible failure instead of silence. What it cannot do is report a dead scheduler: if GitHub drops cron entirely, the watcher is queued away with everything else.

Reading a failure:

1. Open the failing run in the Actions tab.
2. Download the `playwright-report` artifact for that Node version.
3. Unzip it and open `index.html`. Traces, screenshots, and videos are inside.
4. To reproduce locally, run the same command from the job log with the same Node version.

### Adding the API key as a secret

The nightly workflow reads `OPENWEATHER_API_KEY` from repository secrets. Without it, the six live API cases are skipped and the live UI smoke cases still run.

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

Real runs on 2026-12-28, Node 24.22.3, Playwright 1.57.0, single worker. Output trimmed, test names kept. After the Dependabot bump to Playwright 1.66.1 the same 34 checks stayed green on CI; the sample below is from the 1.57.0 run.

```bash
$ npm test
Running 34 tests using 1 worker
  ✓ [ui-desktop] › loads the page with a visible main heading
  ✓ [ui-desktop] › ... the other five UI scenarios
  - [ui-desktop] › the API fixture page matches its stored screenshot (skipped, CI only)
  ✓ [ui-desktop] › has no serious or critical accessibility violations
  - [ui-mobile]  › the same screenshot case, skipped for the same reason
  ✓ [ui-mobile]  › ... the other seven scenarios on a Pixel 5 profile
  ✓ [api-stub]   › ... the 18 API contract cases across weather, forecast, and the error table
  32 passed, 2 skipped
```

```bash
$ npm run test:live
Running 9 tests using 1 worker
  ✓ [live] › @live the API page is reachable and titled correctly
  ✓ [live] › @live the main heading is visible
  ✓ [live] › @live the page still lists products and a subscribe entry point
  - [live] › 6 live API cases skipped, OPENWEATHER_API_KEY is not set
  3 passed, 6 skipped
```

On CI the same command reports 34 passed, because the visual case runs there against a baseline rendered on the same ubuntu-24.04 image. Locally it skips with a stated reason: font metrics differ between machines, so a baseline from one image fails on another by a few pixels. The visual case therefore proves the markup on CI, not on a laptop.

The "cannot fail" check is now automated instead of a note. `npm run check:mutation` renames a product in the fixture, makes the stub answer 200 for an unknown city, and makes the forecast stub return an empty slot list; the suite has to go red all three times. It exits non-zero when a mutation slips through, and the CI job runs it on every push. Earlier manual proofs are still worth reading: one wrong heading used to turn three UI scenarios red, and the first draft of the schema capped temperature at 100, which failed against a Kelvin response.

## Configuration

Main settings in `playwright.config.js`:

- Four projects: `ui-desktop` and `ui-mobile` run `tests/ui`, `api-stub` runs `tests/api` against `http://127.0.0.1:8081`, and `live` picks up everything tagged `@live` against the real site.
- Reporters: `list` and `html` locally. On CI a `junit` reporter is added, writing `test-results/junit.xml`.
- `PW_OWN_SERVERS=1` skips the `webServer` block, which `tools/check-tests-catch.js` needs so it can restart the servers on a mutated file.
- Two `webServer` entries start `node tools/serve-fixture.js` and `node tools/serve-api-stub.js`, and wait for each to answer. `reuseExistingServer` is on locally, off on CI.
- Timeout 30 seconds per test, 5 seconds per assertion, 10 seconds per action.
- One worker by default, because the suite is small and the target is local. Set `PW_WORKERS` on a bigger runner.
- On CI: 2 retries, 1 worker, HTML report written without opening a browser.
- Failure evidence: screenshot on failure, video kept on failure, trace on the first retry.

## Notes and limitations

- The live page is a third party. It was redesigned in December 2026: product cards with "API doc" links became parameter tables under top level headings such as `One Call API v 4.0`. That is why the live suite is smoke only and the product level assertions run against the fixture.
- The fixture is a hand written mirror, not a recording of the real page. When the live contract changes in a way that matters, update the fixture and `helpers/testData.js` together, and say so in the pull request.
- The API contract suite runs against a stub, so it proves the suite can tell a correct response from a wrong one. It does not prove the provider behaves that way today. The six live API cases cover the part where the stub could be lying, and they need `OPENWEATHER_API_KEY`.
- There is no key in this repository and none in git history. The live API cases skip without one.
- Real rate limit exhaustion is not tested. It needs a paid plan or a long loop against a shared key, and the 429 path is asserted on the stub instead. The full scope decision is in `docs/api-test-plan.md`.
- `ci.yml` and `nightly-live.yml` wait for a push before they run. The nightly report after the first scheduled run is the real proof that the cron entry works, and there was no scheduled run before this file existed.
- The first scheduled nightly run started 5 hours 41 minutes after its target time, 23:41 UTC instead of 18:00 UTC. The slot was moved to 15:00 UTC so a queue that long still lands at night, and `nightly-watch.yml` now fails when a night is missed instead of leaving it invisible.
- The nightly workflow degrades instead of failing when `OPENWEATHER_API_KEY` is missing: it skips the six live API cases and stays green on the UI smoke cases. A green nightly run therefore does not prove the API key works. Read the skip count in the log.
- The accessibility check runs on the fixture, not on the live page. A rule that fails on someone else's page cannot be fixed here, so it would only become noise. Nothing in this repository measures the accessibility of the real site.
- The response time budget in the live API suite is 2000 ms, deliberately loose. It is there to catch a dependency that went badly slow, not to measure normal speed. A tighter bound would make the nightly flaky.
- The visual baseline is rendered on the ubuntu-24.04 CI runner, so the visual case runs on CI only and skips locally with a stated reason. Font metrics differ between machines, so a baseline from one image would fail on another by a few pixels. The refresh steps are written in the maintenance guide in the qa-workspace-guide repo.
- `.github/dependabot.yml` opens weekly pull requests for npm and GitHub Actions updates. A Playwright bump is the one to watch: it changes the browser build, so the visual baseline may need a fresh render from `update-baselines.yml` in the same pull request.
- While the guardrails were added, one stability run reported a single flaky UI case. Eleven later repeats did not reproduce it and the cause was never found. The stability job exists because of runs like that one. A second sighting on 2026-12-28 happened while the host load average was 98 on one CPU, and the same run also hit teardown timeouts, so slow hardware is the likely cause there, not a logic race. Still unproven. A third sighting later that day, load average 56 on one CPU, hit the same case alongside two accessibility teardown timeouts; the case passed on its own 27 seconds later, so the timing is the suspect, not the assertion.

## AI disclosure

Parts of this repository were written by AI coding agents, and the disclosure here is written to be checkable rather than comfortable.

- Documentation commits in November 2026 were produced by a Multica agent (`Multica Agent` as commit author). `git log --author="Multica Agent"` lists them.
- Commit `9c60e97` added `tools/check-no-secrets.sh` and `.githooks/pre-commit`. That commit was made by the agent, so an earlier version of this section was wrong when it said the agent only ever touched `README.md`.
- The December 2026 refactor that split the fixture suite from the live suite, tightened the assertions, and rewrote this README was written by a Multica agent operating on behalf of Idris Ardi, with Idris Ardi as the commit author and reviewer. Every commit carries that author, so the honest signal is the review trail in the pull request, not the author field.

If a claim above does not match `git log`, the log wins.

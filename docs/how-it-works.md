# How this automation works

A guide for reading this repo, running it, and explaining it to someone else without sounding like a manual.

## What this thing actually does

It runs automated checks against the OpenWeatherMap API page and two of its endpoints, current weather and forecast. That's it. Not the whole product, just one page and two endpoints, and that's on purpose.

The interesting bit is that it keeps those checks repeatable. Same input, same result, on my laptop, on yours, and on the CI runner. So when a run goes red, it actually tells you something: either the code broke, or the outside world moved.

## What it's built with

Plain JavaScript on Node. No TypeScript, no Babel, no bundler, no test framework wrapper on top of Playwright. The idea was to keep the tooling small enough that anyone reading the repo can follow every line.

| Piece | What's used | Why |
| --- | --- | --- |
| Language | JavaScript, CommonJS (`require`) | No build step, so what you read is what runs. Node 20 or newer. |
| Test runner | Playwright Test 1.66 | Gives a browser, an HTTP request client, projects, retries, and an HTML report in one dependency. |
| Schema validation | ajv 8.20 | Checks that a response body matches a JSON schema, which is the core of the contract layer. |
| Local servers | Node's built-in `http` module | The fixture server and the API stub are about 40 and 190 lines. Pulling in Express for that would be more moving parts, not fewer. |
| Fixture page | Plain HTML and CSS | One file, no framework, no build. It just has to look like the real page's shape. |
| Secret scanning | Bash (`tools/check-no-secrets.sh`) | Runs before commit and in CI. Plain grep patterns, no external tool to install. |
| CI | GitHub Actions on `ubuntu-24.04`, Node 20 and 22 | Runs the offline suites on every push and PR, a nightly job for the live checks at 22.00 WIB, and a watcher that goes red when a night is missed. |

No database, no API client library, no reporting service. The whole dependency list is three packages, and that's deliberate: every dependency is something you have to explain later.

## Why it's built this way

Automation that talks to a live website is a pain to maintain. Pages get redesigned, rate limits kick in, a key expires. And every time a test goes red, you're stuck with the same expensive question: did I break something, or did the site change?

That question is the whole reason for the split. Most checks run against local files that never change on their own. A handful of smoke checks run against the real site and the real API, on a schedule, and their only job is to tell you when the local copies stop matching reality.

## The three layers

```
                 ┌──────────────────────────────┐
                 │  npm test  (offline, 34)     │
                 │  green with no network       │
                 └──────────────┬───────────────┘
           ┌────────────────────┴────────────────────┐
           │                                         │
┌──────────▼───────────┐              ┌──────────────▼─────────────┐
│ UI, 8 checks         │              │ API contract, 18 checks    │
│ fake page on :8080   │              │ fake API on :8081          │
│ tests/ui/fixture     │              │ tools/serve-api-stub.js    │
└──────────────────────┘              └────────────────────────────┘

                 ┌──────────────────────────────┐
                 │  npm run test:live (9)       │
                 │  real site, needs network    │
                 │  and, for 6 of them, a key   │
                 └──────────────────────────────┘
```

### Layer 1: UI checks, but against a local page

`tests/ui/fixture/index.html` is a page I wrote by hand with five product cards. It's there so the UI checks have something stable to point at. `tools/serve-fixture.js` serves it on port 8080, no dependencies needed.

The checks assert rules, and one of them asserts pixels: there's a visible main heading, the page renders exactly the product names I expect, every card has a doc link at the right path, every card has a subscribe link, a made-up product name matches nothing, and the layout doesn't scroll sideways. The pixel check is a single screenshot baseline `tests/ui/visual.spec.js` compares against, stored per project. A diff there means the markup or the CSS changed on purpose or by mistake, and either way it should be a conscious decision.

Each one runs twice, once desktop-sized and once phone-sized, because layout rules break differently at each width.

Why not just point at the real page? Because I tried that first. The real page got redesigned and the old suites died with `Expected: >= 5, Received: 0`, since every selector they used was pointing at markup that no longer existed. Now the product knowledge lives in `helpers/testData.js`. When the real page renames something, I update one test instead of twelve.

### Layer 2: API contract checks against a local stub

`tools/serve-api-stub.js` is a small fake of two endpoints, answering on port 8081. It knows London and Jakarta. Anything else gets a 404. It can also fake the failures a local machine can't trigger on demand: 429 with `Retry-After` when an account is rate limited, 400 for coordinates out of range, 401 for a missing or wrong key.

The checks assert the contract: a valid key returns 200 with a body matching a JSON schema (`helpers/apiSchema.js`, validated with ajv), errors come back with `cod` and `message`, an unknown city returns 404 and not an empty 200, and a metric request returns a temperature that's plausible in Celsius.

The second endpoint, `forecast`, answers a different shape: a list of 3 hour slots plus a city block. That is the whole point of adding it. A suite that only ever checks one object can pass by accident. The forecast cases check the list is not empty, the slots are 3 hours apart, `cnt=2` cuts the list to two, and every slot stays inside the Celsius range when the unit asks for it.

The negative cases (401, 404, 429, 400) don't live in the spec file. They sit in one table, `tests/api/data/errorCases.json`, and one small spec loops through it. Each row says the name, the endpoint, the query, and what to expect. A new negative case is one row, not another block of code, and the whole list reads in one screen.

This is my favourite layer, honestly. A contract is where integration bugs actually live, and a server can return 200 and still be completely wrong.

### Layer 3: live smoke checks

Nine checks tagged `@live` hit the real site and the real API. Three UI smoke (page is reachable, heading is visible, products and a subscribe entry point still exist) and six API smoke (valid key returns 200 with a schema-valid body, wrong key returns 401, unknown city returns 404, a normal request finishes inside a two second budget, forecast returns a schema-valid list, forecast `cnt=3` returns three slots).

They assert very little, and that's the point. All they answer is: does my local copy still describe reality? If the fixture drifts from the real page, these go red first. That's the signal to go update the fixture.

Without `OPENWEATHER_API_KEY` in the environment, the six API smoke checks skip with a printed reason. They don't fail. Someone who just cloned the repo and has no key still gets a green run, and knows exactly what wasn't covered.

## Running it

You need Node 20 or newer, because Playwright 1.66 requires it. Then:

```bash
git clone https://github.com/ardituran/openweathermap-automation.git
cd openweathermap-automation
npm ci
npx playwright install chromium
```

And after that:

| Command | What it runs | Network? | Key? |
| --- | --- | --- | --- |
| `npm test` | UI desktop, UI mobile, API contract for two endpoints, accessibility, visual. 34 checks, 32 of them on a laptop because the visual check only runs on CI. | No | No |
| `npm run test:live` | The nine `@live` smoke checks. | Yes | For 6 of them |
| `npm run check:patterns` | Fails if a banned pattern came back. | No | No |
| `npm run check:mutation` | Breaks things on purpose, expects red. | No | No |
| `npm run test:stability` | Offline suites, three times in a row. | No | No |
| `npm run test:headed` | UI checks, browser visible. | No | No |
| `npm run test:ui` | Playwright's interactive mode. | No | No |
| `npm run test:report` | Opens the last HTML report. | No | No |

`npm test` starts both local servers on its own. No second terminal needed. Just make sure ports 8080 and 8081 are free.

Running the live checks with a key:

```bash
export OPENWEATHER_API_KEY=your_key_here
npm run test:live
```

Keep the key out of files. `.env.example` only shows the variable name, and `tools/check-no-secrets.sh` fails the build if something that looks like a credential sneaks into a commit.

## Reading a result

Green means it tells you how many checks passed. Red means it tells you three things per failure: what it expected, what it got, and the file and line that made the claim. That last one is the one you want, because it points at the assertion instead of the whole suite.

When something goes red, I read it in this order:

1. **Which project failed?** `ui-desktop`, `ui-mobile`, `api-stub`, `live`. Project name tells you the layer, and the layer tells you whether the outside world is even involved.
2. **Contract problem or data problem?** A status code mismatch is usually contract. A wrong count or a name that doesn't match is almost always data, and the fix lives in `helpers/testData.js` or in that case's own data.
3. **Is there evidence?** On failure Playwright keeps a screenshot, a video, and a trace. The HTML report also goes up as a CI artifact, 7 days for `npm test` and 14 for the nightly.

Two failures from this repo are worth remembering, because both were real:

| What it looked like | What it actually was |
| --- | --- |
| `Expected: 200, Received: 401` on a valid key. Looks like a dead key or broken code. | The key was five minutes old. OpenWeatherMap hadn't activated it yet. Same check passed two hours later with zero code changes. |
| `Expected: 404, Received: 200` on an unknown city. Looks like an API bug or a bad assertion. | The city name was `Atlantis`, which is a real place name and resolves just fine. My test data was wrong, not the code. |

Both are written down in `docs/api-test-plan.md`. A test plan that only lists what you planned teaches less than one that admits where the plan was wrong.

## Six guardrails, and why each one exists

A suite that is green today can rot quietly. Someone adds a `waitForTimeout`, a selector starts depending on layout order, an assertion quietly stops asserting. None of that shows up as a failure. These six are the cheap countermeasures, all wired into CI so they run without anyone remembering them.

| Guardrail | What it prevents | How to explain it in one line |
| --- | --- | --- |
| Banned-pattern scan (`tools/check-test-patterns.sh`) | `waitForTimeout`, `networkidle`, `xpath=..` and `expect(true).toBeTruthy()` coming back | "The bad patterns we removed stay removed, and the build enforces it." |
| Mutation check (`tools/check-tests-catch.js`) | Assertions that no longer assert | "The build breaks one value on purpose and expects red. If it stays green, the test was lying." |
| JUnit output in CI | Failures only visible inside a log nobody opens | "Failures land next to the code, not in a wall of text." |
| Stability job (3 repeats) | Tests that pass once by luck | "We run the offline suites three times. Luck does not survive three times." |
| Response-time budget on the live API | Silent degradation of a dependency | "We do not police milliseconds, we catch a dependency that got three times slower." |
| Accessibility check with axe | A page that works but cannot be used by everyone | "Quality is not just features running, it is features people can actually use." |

The mutation check is the one people ask about, so here is the honest version of what it does. It edits one product name in the fixture, runs the UI test that should notice, and expects a failure. Then it makes the stub answer 200 for an unknown city, runs the contract test that should notice, and expects failure again. Then it makes the forecast stub return an empty slot list, and expects the forecast case to fail. All files are restored afterwards. Three mutations is not a rigorous mutation score. It is enough to prove the assertions still bite on the UI layer and on both API endpoints, and it costs under two minutes on a small machine.

The accessibility check runs on the fixture, not on the real page, and that is deliberate. A rule that fails on someone else's page cannot be fixed in this repo, so it would just become noise people learn to scroll past. On the fixture the rule is ours to keep green, which is what makes it worth having.

The response-time budget in the live suite is 2000 ms, which is loose on purpose. A tight number on a shared public API produces a flaky test, and a flaky test gets ignored within a week. The budget is there to catch a dependency that went badly slow, not to measure normal speed.

The visual baseline is rendered on the ubuntu-24.04 CI runner, so the case runs on CI only and skips on any laptop with a stated reason. Font metrics differ between systems and even between Linux images, so a baseline from one image fails on another by a few pixels. The refresh steps are in the maintenance guide in the qa-workspace-guide repo.

## Explaining it to someone else

**Thirty seconds, no jargon.**

> I built an automated test suite for the OpenWeatherMap API page and two of its endpoints, weather and forecast. Most checks run against local copies of the page and the API, so they never go red because of the internet. A few smoke checks run against the real thing every night, and their only job is to warn me when my local copies stop matching reality. It also runs on every push, so nobody has to remember to run it.

**Two minutes, for an interviewer or a teammate.**

> The interesting part isn't the assertions, it's the split. Run everything against the live site and a red build means three things at once: the code broke, the site changed, or the network hiccuped. You can't tell which without digging.
>
> So I keep the product knowledge in one file, a fixture that copies the real page's shape, plus a stub that pretends to be the API. Those run offline and they're deterministic, which means a red run there is always my fault. Then nine smoke checks hit the real site and the real API on a schedule. Their assertions are deliberately shallow. They're a drift detector, not a test suite.
>
> The API layer is where the real QA thinking sits. Two endpoints, weather and forecast, with different shapes: one object and one list. I assert the contract, not the happy path: 200 with a schema-valid body, 401 for a missing key, 404 for an unknown city instead of an empty 200, 429 with `Retry-After`, 400 for coordinates out of range. The negative cases sit in one JSON table, so adding one is a single row. Those are the cases that break production, and a happy-path test never sees them.

**Questions you'll get, and short answers.**

*Why not test the real site only?* Because then every red run is ambiguous. The whole value of automation is a clear signal, and clear signals come from a target you control.

*Why a stub instead of a mocking library?* A stub over HTTP exercises the real request path: query params, headers, status codes, JSON parsing. A function mock skips all of that.

*How do you know the tests catch bugs?* Because they caught two, and I broke one on purpose to check. Renamed a heading in the fixture, watched three checks go red, renamed it back. A test you've never seen fail is just a guess.

*What's not covered?* Auth flows, other endpoints, pagination, load, and anything behind a paid tier. All in `docs/api-test-plan.md` with the reason.

*What if the API key expires?* The nightly goes red. That's the feature, not the bug. The key is a dependency, and a suite that hides a dead dependency is lying to you.

## Words people get stuck on

| Term | What it means here |
| --- | --- |
| Fixture | A local copy of the page, so the checks have a target that won't change on its own. |
| Stub | A local fake server that answers like the real API, error cases included. |
| Contract | The promised shape of a response: status code, fields, types, ranges. |
| Smoke check | A shallow check that answers "is it still there", not "is it perfect". |
| Project | A named target inside one Playwright config, like `ui-mobile` or `api-stub`. |
| Artifact | A file the CI run keeps for later, here the HTML report and the JUnit results. |
| Mutation check | Breaking a value on purpose to prove the suite can still fail. |
| Visual baseline | A stored screenshot to compare against, so a markup or CSS change shows up as a diff. |
| Data-driven | Cases listed as rows in a data file, run by one test loop instead of one block each. |
| Flaky | Passes sometimes and fails sometimes on the same code. |

## Where this stops

- One page, two endpoints. It's a sample of how to build a suite, not a full product suite.
- No auth flow, no rate-limit recovery strategy, no load testing.
- A green nightly proves the key works, not that every API case ran. Read the skipped count, not just the colour.
- A scheduled workflow cannot notice its own absence, so `nightly-watch.yml` checks the age of the newest nightly run and fails past 26 hours. It cannot report a dead scheduler: if GitHub drops cron entirely, the watcher is queued away too.
- The first scheduled night started 5 hours 41 minutes late. That is why the slot is 22.00 WIB and not 01.00 WIB.
- One worker by default, so it stays predictable on a single-core box. Bump it with `PW_WORKERS` on a bigger runner.
- The accessibility check covers the fixture, not the real page. Nothing here measures the real page's accessibility.
- The visual baseline is rendered on the CI image, so the visual case runs on CI only. Locally it skips with a reason, because font metrics differ between machines and a CI baseline would fail on a laptop for no useful cause. Refreshing it means pressing Run workflow on `update-baselines.yml` and committing the downloaded PNG files.
- One stability run reported a flaky UI case while the guardrails were being added. Eleven later repeats did not reproduce it, and the cause was never identified. The stability job exists because of runs like that one. A second sighting on 2026-12-28 happened while the host load average was 98 on one CPU, and the same run also hit teardown timeouts, so slow hardware is the likely cause there, not a logic race. Still unproven.

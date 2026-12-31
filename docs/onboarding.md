# Onboarding: from a fresh clone to a green run

This guide is for whoever opens this repository for the first time, whether that is a junior QA who has never run Playwright, a mid level QA who wants to add cases, or a senior who wants to judge whether the coverage is worth anything. You do not need to read the code first. Run it, then read.

If you only have five minutes, run the four setup commands in the next section. If the last line says `32 passed, 2 skipped`, you are done with setup.

## What you need

| Item | Version | Notes |
| --- | --- | --- |
| Node.js | 20 or higher | `node -v` is the check. Playwright 1.66 needs 20. CI uses 20 and 22. |
| npm | Comes with Node | Used for `npm ci` and the scripts. |
| git | Any recent version | To clone. |
| Chromium | Installed by Playwright | One download, about 170 MB. |
| Disk | Around 500 MB | Chromium and the browsers cache eat most of it. |
| CPU | One core is enough | The suite runs one worker by default. |

You do not need an API key to run the offline suite, and you do not need one to see the live site smoke checks pass. The key only matters for six live API cases.

## Setup from zero to green

Copy these four commands in order. Expected output is on the right so you can tell whether something went wrong before the next command.

```bash
git clone https://github.com/ardituran/openweathermap-automation.git
cd openweathermap-automation
node -v
```

You want `v18.x` or newer. On this machine it printed `v24.22.3`.

```bash
npm ci
```

Installs the three dev dependencies. Last lines look like `added 3 packages, and audited 4 packages in 3s` and `found 0 vulnerabilities`. Use `npm ci`, not `npm install`, so you get the exact versions from `package-lock.json`.

```bash
npx playwright install chromium
```

Downloads Chromium and the headless shell. It prints progress bars, then stops. On Playwright 1.66 it fetches Chromium 161 and Chrome Headless Shell 161. If you have run another Playwright project on this machine before, this step may finish in a second.

```bash
npm test
```

The final line is `32 passed, 2 skipped`. On CI the same command reports `34 passed`, because the two visual checks only run there. The run starts two local servers by itself, on ports 8080 and 8081, so leave those ports free. Expect a couple of minutes on one core, less on a laptop with more.

Check the counts against this table if the number you see is different.

| Project | What it runs | Tests |
| --- | --- | --- |
| `ui-desktop` | Fixture page checks, visual baseline, accessibility | 8 |
| `ui-mobile` | The same eight on a Pixel 5 profile | 8 |
| `api-stub` | Current weather, forecast, and the error table | 18 |
| `live` (only with `npm run test:live`) | Smoke checks against the real site and API | 9 |

When all four commands are done, open the report with `npm run test:report`. It serves the last HTML report at `http://localhost:9323`.

## Six errors you will probably hit

Each one below has the raw message you will see, what caused it, and the fix.

### 1. A port is already used

```
Error: http://127.0.0.1:8080/api is already used, make sure that nothing is running on the port/url or set reuseExistingServer:true in config.webServer.
```

Something else is holding port 8080 or 8081, most often a fixture server you started earlier in another terminal and forgot. Find it and stop that process:

```bash
ps -eo pid,etime,args | grep serve-
kill <the pid of that process>
```

Do not kill anything else. If you cannot find it, check `lsof -i :8080` on macOS or Linux.

### 2. The browser is not installed

```
Executable doesn't exist at /home/you/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell
```

Playwright and the browser binaries are separate downloads. `npm ci` only does the first. Run `npx playwright install chromium`. If the message mentions `webkit-2227` instead, an old test is asking for WebKit; this suite runs Chromium only, so check you are on the latest `main`.

### 3. The Playwright module is missing

```
Error: Cannot find module '@playwright/test'
```

You are either outside the repository folder or you never ran `npm ci` in it. Check with `pwd` and `ls node_modules | head`.

### 4. `npm ci` refuses to run on an old Node

Older Node prints `EBADENGINE` or asks you to upgrade. The package sets `engines.node >= 20`. Install Node 20 or newer, and if you switch versions with a version manager, rerun `npm ci` afterwards.

### 5. A live API call answers 401 with a key you know is right

```
Expected: 200
Received: 401
```

Two common causes. A brand new OpenWeatherMap key can take minutes to hours before it is active, so wait and retry once. A key pasted with a trailing space also gives 401. Check the length without printing the value:

```bash
node -e "const k = process.env.OPENWEATHER_API_KEY || ''; console.log('length', k.length, 'after trim', k.trim().length)"
```

If the two numbers differ, there is whitespace in it. Never echo or paste the key itself anywhere.

### 6. The secret scanner blocks your commit

```
[TEMUAN] assigned-secret docs/how-it-works-id.md:110 (nilai tidak dicetak)
```

You wrote a placeholder key that looks like a real credential, for example `API_KEY=key_kamu_di_sini`. The scanner matches names like `API_KEY`, `TOKEN`, or `SECRET` followed by a long value. Use a short placeholder such as `your_key_here`. The scanner prints the file and line on purpose, and never the value.

## How to read the results

`npm test` prints one line per test, and the last line sums it up.

- `passed` means the assertion ran and matched.
- `skipped` means the test did not run. It is not a pass. The live API cases skip when `OPENWEATHER_API_KEY` is absent, and the visual cases skip locally because the baseline was rendered on the CI image, and they run on CI. The skip reason is printed next to the line.
- `failed` means the assertion ran and did not match. Right above the failure you get Expected, Received, and the file and line that made the claim. Read the line, not the whole log.

Where the evidence lives:

| What | Where | When it exists |
| --- | --- | --- |
| HTML report | `playwright-report/index.html`, open with `npm run test:report` | After every run |
| Failure screenshot, video, trace | `test-results/` | After a failure |
| JUnit XML | `test-results/junit.xml` | On CI only |
| Stored visual baseline | `tests/ui/visual.spec.js-snapshots/` | Committed, one per project |

A skipped case is a hole in the evidence, so read the count, not just the colour. `3 passed, 6 skipped` on `npm run test:live` means the site was checked and the API was not.

## Path by level

Pick the track that matches you. Each task has a completion check you can verify yourself.

### Junior: run it, then read it

1. Do the setup section from a fresh clone. Completion: you saw `32 passed, 2 skipped` and can name the three projects that ran.
2. Open the report. Find one row from `tests/api/data/errorCases.json` by name, for example `a rate limited account returns 429 with a Retry-After header`. Completion: you can say what the case expects and which file writes that expectation.
3. Make it red on purpose. Change `"expectStatus": 429` to `200` in that row, run `npx playwright test tests/api/error-cases.spec.js --project=api-stub`, read the Expected and Received lines, then revert with `git checkout -- tests/api/data/errorCases.json`. Completion: you saw exactly one test fail and can explain why the other nine stayed green.
4. Run `npm run test:live` without a key. Completion: you can explain why the line says `3 passed, 6 skipped` and what is not covered.

### Mid level: add a case, prove it bites

1. Add one row to `tests/api/data/errorCases.json`: a wrong key on `/data/2.5/forecast` returns 401. Copy the shape of the existing 401 rows, set `path` to the forecast endpoint, and put `"appid": "definitely-not-the-key"` in `query` without setting `useKey`. Run `npm run test:api`. Completion: the new case appears by name and the count goes from 18 to 19.
2. Add one UI case in `tests/ui/api-page.spec.js`: every subscribe link reads exactly `Subscribe`. Loop over `products` from `helpers/testData.js` and assert the text on `apiPage.productSubscribeLink(product.name)`. Run `npm test`. Completion: the count goes from 32 to 34 passed locally, because the same case runs on desktop and mobile.
3. Break your own new row. Set its `expectStatus` to `200`, run `npm run test:api`, confirm the case you just added is the one that fails, then revert. Completion: you can say what the failure message showed.
4. Run `npm run check:mutation` and read `tools/check-tests-catch.js`. Completion: you can explain why this repository keeps three deliberate breakages instead of trusting a green suite.

### Senior: review the coverage, not the code

Read `docs/api-test-plan.md` and `docs/how-it-works.md`, then write a one page review naming three coverage gaps. Each gap needs the file or line that proves it, what it costs to close, and the risk if it stays open. Known gaps you can argue about, or find your own:

- The 429 path is only asserted on the stub. Real rate limit exhaustion needs a paid plan.
- Accessibility runs on the fixture only, so the real page is never measured.
- Only Chromium runs. Firefox and WebKit were dropped on purpose.
- Coordinates are asserted on the stub only. The live suite has no `lat` and `lon` case.
- The visual baseline only works on the CI image, so those two cases skip on a laptop.
- The response time budget is one loose number on one endpoint.

Completion: three gaps, each with evidence, cost, risk, and a recommendation to add now or accept. Finish with a short answer to one question: what would you not add, even though it sounds impressive?

## Where to go next

- `docs/how-it-works.md` (English) or `docs/how-it-works-id.md` (Bahasa Indonesia): the plain language explanation of why the suite is split into fixture, stub, and live.
- `docs/api-test-plan.md`: scope, case list, test data, and the decisions behind what is out of scope.
- `.github/workflows/ci.yml`, `nightly-live.yml`, `nightly-watch.yml`, `update-baselines.yml`: what runs on every push, what runs at 22:00 WIB, and what runs only by hand.
- `tests/api/data/errorCases.json`: the fastest place to see how a case is written here.

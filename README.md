# OpenWeatherMap Automation

Test automation for the OpenWeatherMap API page, written with Playwright and JavaScript. This repository is a QA automation portfolio piece: it covers test scenario design, a Page Object Model, and cross-device test execution.

## About this project

This project tests the `https://openweathermap.org/api` page automatically. Its goal is to make sure the API products page renders correctly, documentation links work, the Subscribe button responds, and the layout stays clean on mobile screens.

The tests run against the live OpenWeatherMap website, not a local mock. Results can change when the site changes.

## Test scenarios

Five scenarios live in `tests/api-page.spec.js`:

1. **Page Load & Content Verification** — the API page loads, the title and main heading are visible, and at least 5 API products are shown.
2. **API Product Card Validation** — every API product card has the required elements: product name, API doc link, and Subscribe button.
3. **Navigate to API Documentation** — clicking an API doc link lands on the correct documentation page.
4. **Subscribe Button Interaction** — clicking the Subscribe button triggers a detectable action, such as a new page or a dialog.
5. **Mobile Responsive Design** — the layout stays correct on a mobile viewport, with no horizontal scrolling.

The API products under test are listed in `helpers/testData.js`: One Call API 3.0, Current Weather Data, Air Pollution API, Geocoding API, and 5 Day / 3 Hour Forecast.

## Tech stack

- Playwright Test (`@playwright/test` version 1.40 and up)
- JavaScript (Node.js)
- Page Object Model (POM) pattern
- Test browsers: Desktop Chrome and Mobile Chrome (iPhone SE profile)

## Project structure

```
openweathermap-automation/
├── tests/
│   └── api-page.spec.js       # 5 test scenarios
├── pages/
│   └── APIPage.js             # Page Object Model for the API page
├── helpers/
│   └── testData.js            # test data and expected values
├── playwright.config.js       # Playwright configuration
├── package.json               # dependencies and npm scripts
└── README.md
```

What each part does:

- `tests/api-page.spec.js` holds the test scenarios. Each scenario is one `test` function with its steps and assertions.
- `pages/APIPage.js` hides selector details behind methods like `findAPIProduct()` and `clickSubscribeButton()`. Scenarios do not need to know the page's HTML structure.
- `helpers/testData.js` keeps test data separate from test code. Changing the product list or expected values only touches this one file.

## Getting started

Prerequisites: Node.js version 16 or higher and npm.

1. Clone this repository.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Install Playwright browsers:

   ```bash
   npx playwright install
   ```

Available npm scripts in `package.json`:

| Command | What it does |
| --- | --- |
| `npm test` | run all tests, headless |
| `npm run test:headed` | run tests with the browser visible |
| `npm run test:debug` | run tests in debug mode |
| `npm run test:ui` | open the interactive Playwright UI mode |
| `npm run test:report` | open the HTML test report |

## Sample test report

Real run against the live site, captured on 2026-11-20 with `npx playwright test --workers=2 --reporter=list` (output trimmed, scenario names kept):

```
Running 10 tests using 2 workers

  ✓ [chromium]      › should load API page successfully with main content visible (12.9s)
  ✓ [chromium]      › should display all required elements for API product cards (13.7s)
  ✘ [chromium]      › should navigate to API documentation when clicking API doc link (13.7s)
  ✓ [chromium]      › should trigger action when clicking Subscribe button (41.3s)
  ✓ [chromium]      › should display correctly on mobile viewport (9.4s)
  ✓ [Mobile Chrome] › should display all required elements for API product cards (14.8s)
  ✓ [Mobile Chrome] › should load API page successfully with main content visible (25.3s)
  ✘ [Mobile Chrome] › should navigate to API documentation when clicking API doc link (21.7s)
  ✓ [Mobile Chrome] › should trigger action when clicking Subscribe button (13.5s)
  ✓ [Mobile Chrome] › should display correctly on mobile viewport (8.3s)

  2 failed
  8 passed (2.0m)
```

The same run summarized per scenario:

| Scenario | Desktop Chrome | Mobile Chrome |
| --- | --- | --- |
| Page Load & Content Verification | pass | pass |
| API Product Card Validation | pass | pass |
| Navigate to API Documentation | fail | fail |
| Subscribe Button Interaction | pass | pass |
| Mobile Responsive Design | pass | pass |

The two failures come from live-site drift, not from a broken setup: the documentation links on the live page no longer match the selectors in `pages/APIPage.js`. The same drift shows in the product card test, which found 4 of 5 products: the product listed as "One Call API 3.0" in `helpers/testData.js` now appears as "One Call API®" on the live page.

The HTML report shows the same run with per-step details, screenshots on failure, video, and trace. Open it with `npm run test:report`.

## Configuration

Main settings in `playwright.config.js`:

- Base URL `https://openweathermap.org`. All tests target the `/api` page.
- Timeout of 30 seconds per test, 5 seconds per assertion, 10 seconds per action.
- Tests run in parallel. On CI: 2 retries with 1 worker. Locally: no retries.
- Failure evidence: screenshot on failure, video kept on failure, trace captured on the first retry.
- Reporting: HTML report plus a result list in the terminal.

To add another browser, uncomment the `firefox` section in `playwright.config.js`.

## Notes and limitations

- Tests run against the live OpenWeatherMap site. If the HTML structure changes, selectors in `pages/APIPage.js` and expected values in `helpers/testData.js` may need updating. This already happened once: "One Call API 3.0" now appears as "One Call API®" on the live page.
- The Subscribe button can behave differently over time: redirect, modal, or login prompt.
- Mobile menu detection is optional because the site may rely on responsive CSS alone.

## AI disclosure

This README was written and edited by an AI coding agent (Multica, the assistant from the Multica platform).

Every commit the agent made in this repository touches only `README.md`. The agent did not write or change the test code, the page objects, or the project configuration; those files were committed by Idris Ardi. The agent contribution is limited to documentation.
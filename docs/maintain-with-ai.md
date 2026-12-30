# Maintain this repo with AI

This guide shows how to change this repo with an AI assistant (ChatGPT, Claude, Gemini, or Copilot in VS Code) without breaking its guardrails. Read the rules before you paste a prompt.

## 1. Open the repo in VS Code

```bash
git clone https://github.com/ardituran/openweathermap-automation.git
cd openweathermap-automation
npm install
npx playwright install chromium
npm test
```

The first run should end green with no API key and no network. If it does not, read [onboarding.md](onboarding.md) first. Turn on the pre-commit scanner once per clone: `git config core.hooksPath .githooks`.

## 2. Ready-to-paste prompts

### Explain the repo

```
Read README.md and docs/how-it-works.md in this repo.
Explain in simple English, in 10 lines:
- which suites exist and what each one proves
- what runs offline and what needs OPENWEATHER_API_KEY
- which files a new API case touches
Do not change any file.
```

### Add an API error case

```
I want to add one more error case to the API contract suite.
Case: [endpoint, request, expected status, expected error message].
Rules:
- Add one row to tests/api/data/errorCases.json. No new code block.
- If the stub cannot produce that answer yet, extend tools/serve-api-stub.js only for that route.
- Keep the suite offline. No real network calls.
- Do not edit playwright.config.js, .env, or the CI workflows.
Show me the plan first, then the diff. Do not commit.
```

### Explain why a test is red

```
This test failed: [paste the test name and the error message].
Read the spec, the helper it uses, and the fixture or stub it talks to.
List the 3 most likely causes in order, with the file and line to check.
Do not change code until I pick one cause.
```

## 3. Rules: what the AI must not touch

- Never let the AI read or edit `.env`. The only key this repo uses is `OPENWEATHER_API_KEY`, and it stays in your shell or CI secret.
- Never let the AI print a key, a token, or the contents of a CI secret into a file or a prompt.
- Never let the AI add `waitForTimeout`, `networkidle`, or upward `xpath=..` traversal. `tools/check-test-patterns.sh` fails the build on those for a reason.
- Never let the AI weaken an assertion, skip a case, or add `expect(true).toBeTruthy()` to get a green run.
- Never let the AI change the visual baseline in the same pull request as a logic change.
- Never let the AI commit, push, or open a pull request. You do that yourself.

## 4. Check the result before you commit

1. `npm test` must pass offline. That covers the UI fixture suite on desktop and mobile, the API contract suite, accessibility, and the visual skip.
2. `npm run check:patterns` and `npm run check:secrets` must come back clean.
3. `npm run check:mutation` must still fail on each of its three mutations. A suite that stays green after a mutation is broken.
4. Run the live suite once if you touched `tests/live` or `tests/api/live`: `OPENWEATHER_API_KEY=... npm run test:live`.
5. Read `git diff` line by line. Reject any change you did not ask for.
6. Commit on a new branch, push, and open a pull request. Merging is the owner's call.

If the AI offers a fix that hides an error or skips a case, reject it and ask again with the rule it broke.

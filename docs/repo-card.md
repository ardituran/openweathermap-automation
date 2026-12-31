# Repo notes

Repo overview, FAQ, and docs index kept out of [README.md](../README.md).

## Repo card

- **What is this?** A Playwright + JavaScript test suite for the OpenWeatherMap API page and its two main endpoints.
- **What is it for?** A QA automation portfolio piece. It shows a deterministic offline suite, a separate live smoke suite, an API contract suite, and CI with guardrails.
- **How does it run?** `npm install`, `npx playwright install chromium`, then `npm test`. No API key and no network needed. The live suites need `OPENWEATHER_API_KEY` and run with `npm run test:live`.
- **What do I need?** Node.js 20 or higher and npm. An OpenWeatherMap key only for the live API cases.
- **What are the limits?** The UI and API suites run against a local fixture and a local stub, not the real service. The live suites are smoke only, because the third party page was redesigned without warning in December 2026.

### Frequently asked questions

**Why do the live API cases say `skipped`?** `OPENWEATHER_API_KEY` is not set. The cases skip with a stated reason and the rest of the run stays green. A green nightly run therefore does not prove the key works; read the skip count.

**Why does the visual test skip on my laptop?** The baseline image was rendered on the ubuntu-24.04 CI runner. Font metrics differ between machines, so the case runs on CI only and skips locally with a reason.

**Can I use an AI assistant on this repo?** Yes. Read [maintain-with-ai.md](maintain-with-ai.md) first. It lists ready-to-paste prompts and the guardrails an AI must respect.

## Docs

- [onboarding.md](onboarding.md): from clone to first green run, in simple English.
- [onboarding-id.md](onboarding-id.md): panduan yang sama dalam bahasa Indonesia.
- [how-it-works.md](how-it-works.md): design, suites, and folders in simple English.
- [how-it-works-id.md](how-it-works-id.md): cara kerja repo dalam bahasa Indonesia.
- [api-test-plan.md](api-test-plan.md): scope and reasoning of the API suites, including what is out of scope.
- [maintain-with-ai.md](maintain-with-ai.md): how to change this repo with an AI assistant, with prompts and rules.

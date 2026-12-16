# API test plan, OpenWeatherMap current weather

Scope: `GET https://api.openweathermap.org/data/2.5/weather`, the current weather endpoint. Written before the code, kept in the repository so the cases can be reviewed without reading the specs.

## What is in scope

| Area | Covered | Where |
| --- | --- | --- |
| Response shape and field ranges | yes | `tests/api/stub.spec.js` |
| 200 with a valid key and a known city | yes | both suites |
| 401 for a missing key and for a wrong key | yes | both suites |
| 404 for an unknown city and for an unknown path | yes | both suites |
| 429 with `Retry-After` | yes, stub only | `tests/api/stub.spec.js` |
| 400 for coordinates outside the valid range | yes, stub only | `tests/api/stub.spec.js` |
| Unit conversion, `units=metric` | range check only | `tests/api/stub.spec.js` |
| Rate limit behaviour under real load | no | see out of scope |
| Other endpoints: forecast, One Call, geocoding | no | see out of scope |

## Why two layers again

The same reasoning as the UI suite. The contract shape, the error bodies, and the parameter handling are asserted against a local stub, because that is repeatable and can be run without a key. Only three cases run against the real service, because those are the ones where the stub would be lying to us: is the endpoint still there, does a real key still authenticate, does the real service still answer 404 for a city that does not exist.

## Test cases

Stub suite, `npm run test:api`. No key needed, no network.

| ID | Case | Expected |
| --- | --- | --- |
| API-01 | valid key, city London | 200, body matches schema, `name` and `sys.country` filled |
| API-02 | no `appid` | 401, body has `cod` and `message` |
| API-03 | wrong `appid` | 401 |
| API-04 | unknown city | 404, `cod` 404, message says not found |
| API-05 | rate limited account | 429, `Retry-After: 60` |
| API-06 | `lat=999` | 400 |
| API-07 | `lat=-6.2`, `lon=106.8` | 200, coordinates echoed |
| API-08 | `units=metric` | 200, temperature is a number inside the Celsius range |
| API-09 | unknown path | 404 with an error body |

Live suite, `npm run test:live`. Needs `OPENWEATHER_API_KEY`. Skipped, with a reason, when the key is absent.

| ID | Case | Expected |
| --- | --- | --- |
| API-L01 | valid key, city London, `units=metric` | 200, body matches schema |
| API-L02 | wrong key | 401 |
| API-L03 | unknown city | 404 |

## Test data

- Cities used: London (GB) and Jakarta (ID), both stable for years.
- Unknown city: `Qwertyuiopville`. The first name used here was Atlantis, and the live run proved it wrong: OpenWeatherMap resolved it to real places with that name, so the case got 200 instead of 404. A nonsense name cannot be resolved by accident.
- The stub key is `stub-key`, set through `API_STUB_KEY`, and has no value outside the stub.
- The real key is read from `OPENWEATHER_API_KEY` and never written to a file. `.env` is ignored by git.

## Schema

`helpers/apiSchema.js` holds the response and error schemas, validated with `ajv`. Only fields the suite depends on are constrained. The temperature range is deliberately wide because the default response is in Kelvin; the Celsius check lives in the `units=metric` case.

## Out of scope, with reasons

- Real rate limit exhaustion. It needs a paid plan or a long loop against a shared key. The 429 path is asserted on the stub, and the real `Retry-After` behaviour is documented by the provider, not by us.
- Forecast, One Call, and geocoding endpoints. Different contracts, no agreed requirement yet.
- Load and response time thresholds. No agreed budget, so any number here would be invented.
- Authentication beyond the API key: there are no sessions, tokens, or roles on this endpoint.

## Known limitation

A freshly created OpenWeatherMap key can take up to two hours to activate. A 401 on the first live run usually means the key is not active yet. The live suite reports it as a plain 401, because that is what the service says.

## Run history worth keeping

| Date | Finding |
| --- | --- |
| 2026-12-16 | The first live run of the API suite returned 401 for the valid key five minutes after the secret was saved. Two hours later the same case returned 200, so the key needed time to activate, not a fix. |
| 2026-12-16 | The same live run then failed on the unknown city case: Atlantis returned 200 because it resolves to real places with that name. The data was wrong, not the code. Replaced with `Qwertyuiopville`. |

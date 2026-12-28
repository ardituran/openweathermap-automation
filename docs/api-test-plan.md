# API test plan, OpenWeatherMap current weather and forecast

Scope: `GET https://api.openweathermap.org/data/2.5/weather` and `GET https://api.openweathermap.org/data/2.5/forecast`. Written before the code, kept in the repository so the cases can be reviewed without reading the specs.

## What is in scope

| Area | Covered | Where |
| --- | --- | --- |
| Response shape and field ranges, current weather | yes | `tests/api/stub.spec.js` |
| Response shape and field ranges, forecast list | yes | `tests/api/forecast.spec.js` |
| 200 with a valid key and a known city | yes | both suites |
| 401 for a missing key and for a wrong key | yes | stub table, live suite |
| 404 for an unknown city and for an unknown path | yes | stub table, live suite |
| 429 with `Retry-After` | yes, stub only, both endpoints | `tests/api/data/errorCases.json` |
| 400 for coordinates outside the valid range | yes, stub only, both endpoints | `tests/api/data/errorCases.json` |
| `lat` and `lon` instead of a city name | yes, both endpoints | stub suites |
| Unit conversion, `units=metric` | range check only | stub suites |
| `cnt` limits the forecast list | yes | stub suite, one live case |
| Rate limit behaviour under real load | no | see out of scope |
| Other endpoints: One Call, geocoding | no | see out of scope |

## Why two endpoints

One endpoint can pass by accident. A suite that only ever validates one object shape has never shown whether it survives a list, a nested city block, or a parameter that changes the size of the response.

`/data/2.5/forecast` answers a different shape: a `list` of 3 hour slots plus a `city` block. Covering it proves the schema approach, the stub, and the assertion style work on more than one contract.

## Why two layers

The same reasoning as the UI suite. The contract shape, the error bodies, and the parameter handling are asserted against a local stub, because that is repeatable and can be run without a key. Only the cases where the stub could be lying to us run against the real service: is the endpoint still there, does a real key still authenticate, does the real service still answer 404 for a city that does not exist.

## Test cases

Stub suite, `npm run test:api`. No key needed, no network.

Current weather, positive cases.

| ID | Case | Expected |
| --- | --- | --- |
| API-01 | valid key, city London | 200, body matches schema, `name` and `sys.country` filled |
| API-07 | `lat=-6.2`, `lon=106.8` | 200, coordinates echoed |
| API-08 | `units=metric` | 200, temperature is a number inside the Celsius range |

Forecast, positive cases.

| ID | Case | Expected |
| --- | --- | --- |
| API-F01 | valid key, city London | 200, body matches the forecast schema, `list` not empty, `cnt` equals list length |
| API-F02 | slots in time order | every slot 3 hours apart |
| API-F03 | `cnt=2` | 200, list cut to exactly two slots, `cnt` is 2 |
| API-F04 | `units=metric` | 200, every slot falls inside the Celsius range |
| API-F05 | `lat=51.5074`, `lon=-0.1278` | 200, city block is named Coordinate, coordinates echoed |

Error cases live in one table, `tests/api/data/errorCases.json`, and run through `tests/api/error-cases.spec.js`. One row per case.

| ID | Row | Endpoint | Expected |
| --- | --- | --- | --- |
| API-02 | no `appid` | weather | 401, body has `cod` and `message` |
| API-03 | wrong `appid` | weather | 401 |
| API-04 | unknown city | weather | 404, `cod` 404, message says not found |
| API-05 | rate limited account | weather | 429, `Retry-After: 60` |
| API-06 | `lat=999` | weather | 400 |
| API-09 | unknown path | weather path | 404 with an error body |
| API-10 | no `appid` | forecast | 401 |
| API-11 | unknown city | forecast | 404, `cod` 404, message says not found |
| API-12 | `lat=999` | forecast | 400 |
| API-13 | rate limited account | forecast | 429, `Retry-After: 60` |

Live suite, `npm run test:live`. Needs `OPENWEATHER_API_KEY`. Skipped, with a reason, when the key is absent.

| ID | Case | Expected |
| --- | --- | --- |
| API-L01 | valid key, city London, `units=metric` | 200, body matches schema |
| API-L02 | wrong key | 401 |
| API-L03 | unknown city | 404 |
| API-L04 | a normal request answers within 2 seconds | under 2000 ms |
| API-L05 | forecast, city London, `units=metric` | 200, list matches schema, city filled |
| API-L06 | forecast, `cnt=3` | 200, exactly three slots |

## Test data

- Cities used: London (GB) and Jakarta (ID), both stable for years.
- Unknown city: `Qwertyuiopville`. The first name used here was Atlantis, and the live run proved it wrong: OpenWeatherMap resolved it to real places with that name, so the case got 200 instead of 404. A nonsense name cannot be resolved by accident.
- The stub key is `stub-key`, set through `API_STUB_KEY`, and has no value outside the stub.
- The real key is read from `OPENWEATHER_API_KEY` and never written to a file. `.env` is ignored by git.

## Schema

`helpers/apiSchema.js` holds the response and error schemas, validated with `ajv`. Only fields the suite depends on are constrained. The temperature range is deliberately wide because the default response is in Kelvin; the Celsius check lives in the `units=metric` case.

The weather array, the main block, and the coord block are defined once and used by both response schemas, because both endpoints carry the same shapes.

## Out of scope, with reasons

- Real rate limit exhaustion. It needs a paid plan or a long loop against a shared key. The 429 path is asserted on the stub, and the real `Retry-After` behaviour is documented by the provider, not by us.
- One Call and geocoding endpoints. Different contracts, no agreed requirement yet.
- Load and response time thresholds beyond the one 2000 ms budget. No agreed number, so anything tighter would be invented.
- Authentication beyond the API key: there are no sessions, tokens, or roles on these endpoints.

## Known limitation

A freshly created OpenWeatherMap key can take up to two hours to activate. A 401 on the first live run usually means the key is not active yet. The live suite reports it as a plain 401, because that is what the service says.

## Run history worth keeping

| Date | Finding |
| --- | --- |
| 2026-12-16 | The first live run of the API suite returned 401 for the valid key five minutes after the secret was saved. Two hours later the same case returned 200, so the key needed time to activate, not a fix. |
| 2026-12-16 | The same live run then failed on the unknown city case: Atlantis returned 200 because it resolves to real places with that name. The data was wrong, not the code. Replaced with `Qwertyuiopville`. |
| 2026-12-28 | Forecast coverage added. The eight negative cases were moved from the spec into `tests/api/data/errorCases.json`, so one case is one row. Later the same day the table grew to ten rows and the forecast stub learned `lat` and `lon`, which closes the coordinate gap that was listed for senior review. |

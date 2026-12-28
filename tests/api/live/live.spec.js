const { test, expect } = require('@playwright/test');
const Ajv = require('ajv');
const {
  currentWeatherSchema,
  forecastSchema,
  errorSchema,
} = require('../../../helpers/apiSchema');

/**
 * Live API suite, tagged @live. Needs a real key in OPENWEATHER_API_KEY.
 * Without the key every case is skipped with a reason, instead of failing, so a
 * contributor without credentials still gets a green run and a clear message.
 *
 * A new OpenWeatherMap key can take up to two hours to activate. A 401 on the
 * first run therefore usually means "not active yet", not "wrong key".
 */
const API_KEY = process.env.OPENWEATHER_API_KEY;
const ENDPOINT = 'https://api.openweathermap.org/data/2.5/weather';
const FORECAST_ENDPOINT = 'https://api.openweathermap.org/data/2.5/forecast';

const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
const validateCurrent = ajv.compile(currentWeatherSchema);
const validateForecast = ajv.compile(forecastSchema);
const validateError = ajv.compile(errorSchema);

test.describe('Current weather API, live @live', () => {
  test.skip(!API_KEY, 'OPENWEATHER_API_KEY is not set, live API cases skipped');

  test('@live a valid key returns 200 with a schema valid body', async ({ request }) => {
    const response = await request.get(ENDPOINT, {
      params: { q: 'London', units: 'metric', appid: API_KEY },
    });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(validateCurrent(body), ajv.errorsText(validateCurrent.errors)).toBe(true);
    expect(body.name).toMatch(/London/i);
  });

  test('@live a wrong key returns 401', async ({ request }) => {
    const response = await request.get(ENDPOINT, {
      params: { q: 'London', appid: 'this-key-is-not-valid' },
    });
    expect(response.status()).toBe(401);
    expect(validateError(await response.json())).toBe(true);
  });

  test('@live an unknown city returns 404', async ({ request }) => {
    const response = await request.get(ENDPOINT, {
      params: { q: 'Qwertyuiopville', appid: API_KEY },
    });
    expect(response.status()).toBe(404);
    expect(String((await response.json()).cod)).toBe('404');
  });

  test('@live a normal request answers within 2 seconds', async ({ request }) => {
    // Deliberately loose. The point is to catch a badly degraded response, not
    // to police milliseconds on a shared public API. A tight bound here would
    // make the nightly flaky, and a flaky nightly gets ignored within a week.
    const started = Date.now();
    const response = await request.get(ENDPOINT, {
      params: { q: 'London', units: 'metric', appid: API_KEY },
    });
    const elapsed = Date.now() - started;

    expect(response.status()).toBe(200);
    expect(elapsed, `took ${elapsed} ms, budget is 2000 ms`).toBeLessThan(2000);
  });
});

test.describe('Forecast API, live @live', () => {
  test.skip(!API_KEY, 'OPENWEATHER_API_KEY is not set, live API cases skipped');

  test('@live forecast returns 200 with a schema valid list', async ({ request }) => {
    const response = await request.get(FORECAST_ENDPOINT, {
      params: { q: 'London', units: 'metric', appid: API_KEY },
    });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(validateForecast(body), ajv.errorsText(validateForecast.errors)).toBe(true);
    expect(body.list.length).toBeGreaterThan(0);
    expect(body.city.name).toMatch(/London/i);
  });

  test('@live forecast cnt=3 returns three slots', async ({ request }) => {
    const response = await request.get(FORECAST_ENDPOINT, {
      params: { q: 'London', units: 'metric', cnt: 3, appid: API_KEY },
    });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(validateForecast(body), ajv.errorsText(validateForecast.errors)).toBe(true);
    expect(body.list.length).toBe(3);
  });
});

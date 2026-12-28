const { test, expect } = require('@playwright/test');
const Ajv = require('ajv');
const { currentWeatherSchema } = require('../../helpers/apiSchema');

/**
 * Current weather contract suite, positive cases only. Runs against
 * tools/serve-api-stub.js, so it needs no key and no network.
 *
 * The negative cases (401, 404, 429, 400) live in tests/api/data/errorCases.json
 * and run through tests/api/error-cases.spec.js. Keeping them in a table means
 * a new negative case is one row, not another block of code.
 */
const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
const validateCurrent = ajv.compile(currentWeatherSchema);

const ENDPOINT = '/data/2.5/weather';
const KEY = process.env.API_STUB_KEY || 'stub-key';

function formatErrors(validate) {
  return ajv.errorsText(validate.errors, { separator: '\n' });
}

test.describe('Current weather API, stub contract', () => {
  test('a valid key and a known city return 200 with a schema valid body', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { q: 'London', appid: KEY } });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(validateCurrent(body), formatErrors(validateCurrent)).toBe(true);
    expect(body.name).toBe('London');
    expect(body.sys.country).toBe('GB');
    expect(body.cod).toBe(200);
  });

  test('coordinates inside the allowed range return 200 and echo the location', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { lat: -6.2, lon: 106.8, appid: KEY } });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(validateCurrent(body), formatErrors(validateCurrent)).toBe(true);
    expect(body.coord.lat).toBeCloseTo(-6.2, 4);
    expect(body.coord.lon).toBeCloseTo(106.8, 4);
  });

  test('units=metric returns a temperature in a plausible Celsius range', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { q: 'Jakarta', units: 'metric', appid: KEY } });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(typeof body.main.temp).toBe('number');
    expect(body.main.temp).toBeGreaterThan(-60);
    expect(body.main.temp).toBeLessThan(60);
  });
});

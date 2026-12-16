const { test, expect } = require('@playwright/test');
const Ajv = require('ajv');
const { currentWeatherSchema, errorSchema } = require('../../helpers/apiSchema');

/**
 * API contract suite. Runs against tools/serve-api-stub.js, so it needs no key
 * and no network. What it proves: the suite can tell a correct response from a
 * wrong one, and the status handling for 200, 400, 401, 404, and 429 is
 * asserted instead of assumed.
 */
const ajv = new Ajv({ allErrors: true });
const validateCurrent = ajv.compile(currentWeatherSchema);
const validateError = ajv.compile(errorSchema);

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

  test('a missing key returns 401 with a cod and a message', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { q: 'London' } });
    expect(response.status()).toBe(401);

    const body = await response.json();
    expect(validateError(body), formatErrors(validateError)).toBe(true);
    expect(String(body.cod)).toBe('401');
  });

  test('a wrong key returns 401', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { q: 'London', appid: 'definitely-not-the-key' } });
    expect(response.status()).toBe(401);
    expect(String((await response.json()).cod)).toBe('401');
  });

  test('an unknown city returns 404, not an empty 200', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { q: 'Qwertyuiopville', appid: KEY } });
    expect(response.status()).toBe(404);

    const body = await response.json();
    expect(validateError(body), formatErrors(validateError)).toBe(true);
    expect(String(body.cod)).toBe('404');
    expect(body.message).toMatch(/not found/i);
  });

  test('a rate limited account returns 429 with a Retry-After header', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { q: 'Rate Limit City', appid: KEY } });
    expect(response.status()).toBe(429);
    expect(response.headers()['retry-after']).toBe('60');
    expect(String((await response.json()).cod)).toBe('429');
  });

  test('coordinates outside the allowed range return 400', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { lat: 999, lon: 0, appid: KEY } });
    expect(response.status()).toBe(400);
    expect(String((await response.json()).cod)).toBe('400');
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

  test('an unsupported path returns 404 with an error body', async ({ request }) => {
    const response = await request.get('/data/2.5/this-endpoint-does-not-exist', { params: { appid: KEY } });
    expect(response.status()).toBe(404);
    expect(validateError(await response.json()), formatErrors(validateError)).toBe(true);
  });
});

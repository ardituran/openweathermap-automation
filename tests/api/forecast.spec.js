const { test, expect } = require('@playwright/test');
const Ajv = require('ajv');
const { forecastSchema } = require('../../helpers/apiSchema');

/**
 * Forecast contract suite: GET /data/2.5/forecast.
 *
 * The second endpoint answers a different shape from current weather: a list of
 * 3 hour slots plus a city block. That is the point of covering it, the suite
 * should show it works on more than one endpoint and on a list, not only on a
 * single object.
 */
const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
const validateForecast = ajv.compile(forecastSchema);

const ENDPOINT = '/data/2.5/forecast';
const KEY = process.env.API_STUB_KEY || 'stub-key';

function formatErrors(validate) {
  return ajv.errorsText(validate.errors, { separator: '\n' });
}

test.describe('Forecast API, stub contract', () => {
  test('a valid key and a known city return 200 with a list of slots', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { q: 'London', appid: KEY } });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(validateForecast(body), formatErrors(validateForecast)).toBe(true);
    expect(body.list.length).toBeGreaterThan(0);
    expect(body.cnt).toBe(body.list.length);
    expect(body.city.name).toBe('London');
  });

  test('slots are in time order and 3 hours apart', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { q: 'Jakarta', appid: KEY } });
    expect(response.status()).toBe(200);

    const body = await response.json();
    const times = body.list.map((slot) => slot.dt);
    for (let i = 1; i < times.length; i += 1) {
      expect(times[i] - times[i - 1]).toBe(3 * 3600);
    }
  });

  test('cnt=2 cuts the list to two slots', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { q: 'London', cnt: 2, appid: KEY } });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(validateForecast(body), formatErrors(validateForecast)).toBe(true);
    expect(body.list.length).toBe(2);
    expect(body.cnt).toBe(2);
  });

  test('units=metric returns every slot in a plausible Celsius range', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { q: 'Jakarta', units: 'metric', appid: KEY } });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(validateForecast(body), formatErrors(validateForecast)).toBe(true);
    for (const slot of body.list) {
      expect(slot.main.temp).toBeGreaterThan(-60);
      expect(slot.main.temp).toBeLessThan(60);
    }
  });

  test('lat and lon return a forecast for the coordinate, not for a city', async ({ request }) => {
    const response = await request.get(ENDPOINT, { params: { lat: 51.5074, lon: -0.1278, appid: KEY } });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(validateForecast(body), formatErrors(validateForecast)).toBe(true);
    expect(body.city.name).toBe('Coordinate');
    expect(body.city.coord.lat).toBeCloseTo(51.5074, 3);
  });
});

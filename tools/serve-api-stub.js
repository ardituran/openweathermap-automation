#!/usr/bin/env node
/**
 * Local stand-in for the OpenWeatherMap current weather endpoint.
 *
 * It exists so the API suite can assert status handling, schema, and parameter
 * behaviour without a real key and without depending on a third party. It is a
 * stub, not a mock framework: the responses below are written by hand from the
 * published contract, so a reviewer can read exactly what is being asserted.
 *
 * Endpoint: GET /data/2.5/weather
 * Known cities: London, Jakarta, "City Not Found" is deliberately unknown.
 *
 * Extra switches used by the tests:
 *   q=Rate Limit City  -> 429 with a Retry-After header
 *   lat outside -90..90 or lon outside -180..180 -> 400
 */
const http = require('node:http');

const PORT = Number(process.env.API_STUB_PORT || 8081);
const VALID_KEY = process.env.API_STUB_KEY || 'stub-key';

const cities = {
  london: { name: 'London', country: 'GB', lat: 51.5074, lon: -0.1278, tempK: 284.15 },
  jakarta: { name: 'Jakarta', country: 'ID', lat: -6.2088, lon: 106.8456, tempK: 303.15 },
};

const kelvinTo = {
  standard: (k) => k,
  metric: (k) => k - 273.15,
  imperial: (k) => ((k - 273.15) * 9) / 5 + 32,
};

function send(res, status, body, extraHeaders = {}) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify(body));
}

function currentWeather(url, res) {
  const params = url.searchParams;
  const appid = params.get('appid');

  if (!appid) {
    send(res, 401, { cod: 401, message: 'Invalid API key. Please see https://openweathermap.org/faq#error401 for more info.' });
    return;
  }
  if (appid !== VALID_KEY) {
    send(res, 401, { cod: 401, message: 'Invalid API key. Please see https://openweathermap.org/faq#error401 for more info.' });
    return;
  }

  const latParam = params.get('lat');
  const lonParam = params.get('lon');
  if (latParam !== null || lonParam !== null) {
    const lat = Number(latParam);
    const lon = Number(lonParam);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      send(res, 400, { cod: '400', message: 'Wrong latitude or longitude' });
      return;
    }
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      send(res, 400, { cod: '400', message: 'Wrong latitude or longitude' });
      return;
    }
    send(res, 200, payload({ name: 'Coordinate', country: 'XX', lat, lon, tempK: 290 }, params));
    return;
  }

  const query = (params.get('q') || '').toLowerCase();
  if (query === 'rate limit city') {
    send(res, 429, { cod: 429, message: 'Your account is temporary blocked due to exceeding of requests limitation of your subscription type.' }, { 'retry-after': '60' });
    return;
  }

  const city = cities[query];
  if (!city) {
    send(res, 404, { cod: '404', message: 'city not found' });
    return;
  }

  send(res, 200, payload(city, params));
}

function payload(city, params) {
  const units = params.get('units') || 'standard';
  const convert = kelvinTo[units] || kelvinTo.standard;
  const temp = Number(convert(city.tempK).toFixed(2));

  return {
    coord: { lon: city.lon, lat: city.lat },
    weather: [{ id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }],
    base: 'stations',
    main: {
      temp,
      feels_like: temp,
      temp_min: temp,
      temp_max: temp,
      pressure: 1012,
      humidity: 64,
    },
    visibility: 10000,
    wind: { speed: 4.1, deg: 200 },
    clouds: { all: 0 },
    dt: 1765800000,
    sys: { country: city.country, sunrise: 1765770000, sunset: 1765806000 },
    timezone: 0,
    id: 2643743,
    name: city.name,
    cod: 200,
  };
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (url.pathname === '/data/2.5/weather') {
    currentWeather(url, res);
    return;
  }
  send(res, 404, { cod: '404', message: 'Internal error' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`API stub on http://127.0.0.1:${PORT}`);
});

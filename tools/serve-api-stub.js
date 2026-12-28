#!/usr/bin/env node
/**
 * Local stand-in for the OpenWeatherMap current weather endpoint.
 *
 * It exists so the API suite can assert status handling, schema, and parameter
 * behaviour without a real key and without depending on a third party. It is a
 * stub, not a mock framework: the responses below are written by hand from the
 * published contract, so a reviewer can read exactly what is being asserted.
 *
 * Endpoints:
 *   GET /data/2.5/weather   current weather, one object
 *   GET /data/2.5/forecast  5 day / 3 hour forecast, a list of slots
 * Known cities: London, Jakarta. Anything else is unknown.
 *
 * Extra switches used by the tests:
 *   q=Rate Limit City  -> 429 with a Retry-After header
 *   lat outside -90..90 or lon outside -180..180 -> 400
 *   lat and lon on either endpoint -> 200 for a coordinate, named Coordinate
 *   cnt=3 on forecast  -> list is cut to 3 slots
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

// Both endpoints accept lat and lon instead of q, with the same limits, so the
// check lives in one place.
function readCoordinates(params) {
  const latParam = params.get('lat');
  const lonParam = params.get('lon');
  if (latParam === null && lonParam === null) {
    return { present: false };
  }
  const lat = Number(latParam);
  const lon = Number(lonParam);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { present: true, error: 'Wrong latitude or longitude' };
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { present: true, error: 'Wrong latitude or longitude' };
  }
  return { present: true, lat, lon };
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

  const coords = readCoordinates(params);
  if (coords.error) {
    send(res, 400, { cod: '400', message: coords.error });
    return;
  }
  if (coords.present) {
    send(res, 200, payload({ name: 'Coordinate', country: 'XX', lat: coords.lat, lon: coords.lon, tempK: 290 }, params));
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

function forecast(url, res) {
  const params = url.searchParams;
  const appid = params.get('appid');

  if (!appid || appid !== VALID_KEY) {
    send(res, 401, { cod: 401, message: 'Invalid API key. Please see https://openweathermap.org/faq#error401 for more info.' });
    return;
  }

  const coords = readCoordinates(params);
  if (coords.error) {
    send(res, 400, { cod: '400', message: coords.error });
    return;
  }

  let city;
  if (coords.present) {
    city = { name: 'Coordinate', country: 'XX', lat: coords.lat, lon: coords.lon, tempK: 290 };
  } else {
    const query = (params.get('q') || '').toLowerCase();
    if (query === 'rate limit city') {
      send(res, 429, { cod: 429, message: 'Your account is temporary blocked due to exceeding of requests limitation of your subscription type.' }, { 'retry-after': '60' });
      return;
    }
    city = cities[query];
  }
  if (!city) {
    send(res, 404, { cod: '404', message: 'city not found' });
    return;
  }

  const units = params.get('units') || 'standard';
  const convert = kelvinTo[units] || kelvinTo.standard;
  const requested = Number(params.get('cnt'));
  const slots = Number.isFinite(requested) && requested > 0 ? Math.min(requested, 5) : 5;

  const list = Array.from({ length: slots }, (_, index) => {
    const dt = 1765800000 + index * 3 * 3600;
    const temp = Number(convert(city.tempK + index * 0.5).toFixed(2));
    return {
      dt,
      main: {
        temp,
        feels_like: temp,
        temp_min: temp,
        temp_max: temp,
        pressure: 1012,
        humidity: 64,
      },
      weather: [{ id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }],
      clouds: { all: 0 },
      wind: { speed: 4.1, deg: 200 },
      pop: 0,
      sys: { pod: 'd' },
      dt_txt: new Date(dt * 1000).toISOString().replace('T', ' ').slice(0, 19),
    };
  });

  send(res, 200, {
    cod: '200',
    message: 0,
    cnt: list.length,
    list,
    city: {
      id: 2643743,
      name: city.name,
      coord: { lat: city.lat, lon: city.lon },
      country: city.country,
      population: 1000000,
      timezone: 0,
      sunrise: 1765770000,
      sunset: 1765806000,
    },
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (url.pathname === '/data/2.5/weather') {
    currentWeather(url, res);
    return;
  }
  if (url.pathname === '/data/2.5/forecast') {
    forecast(url, res);
    return;
  }
  send(res, 404, { cod: '404', message: 'Internal error' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`API stub on http://127.0.0.1:${PORT}`);
});

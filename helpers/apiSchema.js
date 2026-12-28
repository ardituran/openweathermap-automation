/**
 * JSON schema for the weather API responses, limited to the fields the suite
 * actually depends on. Kept in one place so the stub suite and the live suite
 * check the same shape.
 *
 * Two endpoints are covered: the current weather response (one object) and the
 * 5 day / 3 hour forecast (a list of slots plus a city block). Both share the
 * same weather array and main block, so those two shapes live once below.
 */
const weatherArray = {
  type: 'array',
  minItems: 1,
  items: {
    type: 'object',
    required: ['id', 'main', 'description'],
    properties: {
      id: { type: 'integer' },
      main: { type: 'string', minLength: 1 },
      description: { type: 'string', minLength: 1 },
    },
    additionalProperties: true,
  },
};

const mainBlock = {
  type: 'object',
  required: ['temp', 'pressure', 'humidity'],
  properties: {
    // Wide on purpose: the unit depends on the units parameter, and the
    // default response is in Kelvin. The Celsius range is checked
    // separately in the units=metric case.
    temp: { type: 'number', minimum: -100, maximum: 400 },
    feels_like: { type: 'number' },
    temp_min: { type: 'number' },
    temp_max: { type: 'number' },
    pressure: { type: 'number', minimum: 800, maximum: 1100 },
    humidity: { type: 'number', minimum: 0, maximum: 100 },
  },
  additionalProperties: true,
};

const coordBlock = {
  type: 'object',
  required: ['lon', 'lat'],
  properties: {
    lon: { type: 'number', minimum: -180, maximum: 180 },
    lat: { type: 'number', minimum: -90, maximum: 90 },
  },
  additionalProperties: true,
};

const currentWeatherSchema = {
  type: 'object',
  required: ['coord', 'weather', 'main', 'wind', 'name', 'cod'],
  properties: {
    coord: coordBlock,
    weather: weatherArray,
    main: mainBlock,
    wind: {
      type: 'object',
      required: ['speed'],
      properties: { speed: { type: 'number', minimum: 0 } },
      additionalProperties: true,
    },
    name: { type: 'string', minLength: 1 },
    cod: { type: ['integer', 'string'] },
  },
  additionalProperties: true,
};

/**
 * Forecast response: a list of 3 hour slots plus a city block. The list must
 * not be empty, and every slot must carry a unix time and a main block, because
 * those are the fields a consumer uses to pick a slot.
 */
const forecastSchema = {
  type: 'object',
  required: ['cod', 'list', 'city'],
  properties: {
    cod: { type: ['integer', 'string'] },
    cnt: { type: 'integer', minimum: 1 },
    list: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['dt', 'main', 'weather'],
        properties: {
          dt: { type: 'integer', minimum: 0 },
          main: mainBlock,
          weather: weatherArray,
        },
        additionalProperties: true,
      },
    },
    city: {
      type: 'object',
      required: ['name', 'coord', 'country'],
      properties: {
        name: { type: 'string', minLength: 1 },
        coord: coordBlock,
        country: { type: 'string', minLength: 2, maxLength: 2 },
      },
      additionalProperties: true,
    },
  },
  additionalProperties: true,
};


/** Every error body this API returns carries a cod and a message. */
const errorSchema = {
  type: 'object',
  required: ['cod', 'message'],
  properties: {
    cod: { type: ['integer', 'string'] },
    message: { type: 'string', minLength: 1 },
  },
  additionalProperties: true,
};

module.exports = { currentWeatherSchema, forecastSchema, errorSchema };

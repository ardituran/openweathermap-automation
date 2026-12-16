/**
 * JSON schema for the current weather response, limited to the fields the suite
 * actually depends on. Kept in one place so the stub suite and the live suite
 * check the same shape.
 */
const currentWeatherSchema = {
  type: 'object',
  required: ['coord', 'weather', 'main', 'wind', 'name', 'cod'],
  properties: {
    coord: {
      type: 'object',
      required: ['lon', 'lat'],
      properties: {
        lon: { type: 'number', minimum: -180, maximum: 180 },
        lat: { type: 'number', minimum: -90, maximum: 90 },
      },
      additionalProperties: true,
    },
    weather: {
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
    },
    main: {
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
    },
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

module.exports = { currentWeatherSchema, errorSchema };

const { test, expect } = require('@playwright/test');
const Ajv = require('ajv');
const { errorSchema } = require('../../helpers/apiSchema');
const cases = require('./data/errorCases.json');

/**
 * One table, one test loop. Every negative case lives in
 * tests/api/data/errorCases.json so the list can be read in one glance and a
 * new case is one row, not another block of code.
 *
 * Row fields:
 *   name          what the case proves, shown in the report
 *   path          which endpoint to call
 *   query         query string as sent, minus the key
 *   useKey        when true the runner adds appid from the environment
 *   expectStatus  the HTTP status to assert
 *   expectCod     the cod field in the error body
 *   expectMessage optional text the message must match
 *   expectHeaders optional headers to assert, name -> value
 */
const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
const validateError = ajv.compile(errorSchema);
const KEY = process.env.API_STUB_KEY || 'stub-key';

test.describe('Error cases from the data table', () => {
  for (const row of cases) {
    test(row.name, async ({ request }) => {
      const params = { ...row.query };
      if (row.useKey) {
        params.appid = KEY;
      }

      const response = await request.get(row.path, { params });
      expect(response.status()).toBe(row.expectStatus);

      for (const [header, value] of Object.entries(row.expectHeaders || {})) {
        expect(response.headers()[header]).toBe(value);
      }

      const body = await response.json();
      expect(
        validateError(body),
        ajv.errorsText(validateError.errors, { separator: '\n' }),
      ).toBe(true);
      expect(String(body.cod)).toBe(row.expectCod);

      if (row.expectMessage) {
        expect(body.message.toLowerCase()).toContain(row.expectMessage.toLowerCase());
      }
    });
  }
});

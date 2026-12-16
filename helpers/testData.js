/**
 * Test data for both suites.
 *
 * `products` describes the fixture contract, so the UI suite can assert an exact
 * list. `live` describes the few facts the smoke suite checks on the real site.
 * Update this file when the product list changes; no test code needs editing.
 */

const products = [
  { name: 'One Call API 4.0', href: '/api/one-call-4' },
  { name: 'Current Weather Data', href: '/api/current' },
  { name: '5 Day / 3 Hour Forecast', href: '/api/forecast5' },
  { name: 'Air Pollution API', href: '/api/air-pollution' },
  { name: 'Geocoding API', href: '/api/geocoding' },
];

const live = {
  path: '/api',
  titlePattern: /Weather API/,
  // The live page lists products as top level headings. The exact wording
  // changes with redesigns, so the smoke test only requires a minimum count.
  minTopLevelHeadings: 4,
};

module.exports = { products, live };

/**
 * Test data and expected values for OpenWeatherMap tests
 * Keeping test data separate for easy maintenance
 */

const testData = {
  // Page details
  pageTitle: 'Weather API - OpenWeatherMap',
  mainHeading: 'Weather API',
  
  // API products to validate (commonly used ones - VERIFIED on actual page)
  apiProducts: [
    {
      name: 'One Call API 3.0',
      hasSubscribeButton: true,
      hasApiDocLink: true
    },
    {
      name: 'Current Weather Data',
      hasSubscribeButton: true,
      hasApiDocLink: true
    },
    {
      name: 'Air Pollution API',
      hasSubscribeButton: true,
      hasApiDocLink: true
    },
    {
      name: 'Geocoding API',
      hasSubscribeButton: true,
      hasApiDocLink: true
    },
    {
      name: '5 Day / 3 Hour Forecast',
      hasSubscribeButton: true,
      hasApiDocLink: true
    }
  ],

  // Expected sections on page
  expectedSections: [
    'One Call API 3.0',
    'Professional collections',
    'Current & Forecast weather data collection',
    'Historical weather data collection',
    'Maps collection'
  ],

  // Mobile viewport
  mobileViewport: {
    width: 375,
    height: 667
  }
};

module.exports = { testData };

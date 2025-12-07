```markdown
# OpenWeatherMap API Page - Playwright Automation

Automation test suite for OpenWeatherMap API page using Playwright and JavaScript.

## 📋 Test Scenarios

This project covers 5 test scenarios:

1. **Page Load & Content Verification** - Verify main page loads with API products
2. **API Product Card Validation** - Check all cards have required elements
3. **Navigate to API Documentation** - Test clicking API doc links
4. **Subscribe Button Interaction** - Verify subscribe functionality
5. **Mobile Responsive Design** - Test mobile viewport compatibility

## 🛠 Tech Stack

- **Framework:** Playwright v1.40+
- **Language:** JavaScript (Node.js)
- **Pattern:** Page Object Model (POM)
- **Test Runner:** Playwright Test Runner

## 📦 Installation

### Prerequisites
- Node.js v16 or higher
- npm or yarn

### Steps

1. Clone or download this project

2. Install dependencies:
```
```
npm install
```
```

3. Install Playwright browsers:
```
```
npx playwright install
```
```

## 🚀 Running Tests

### Run all tests (headless):
```
```
npm test
```
```

### Run tests with browser visible:
```
```
npm run test:headed
```
```

### Run in debug mode:
```
```
npm run test:debug
```
```

### Run with UI mode (interactive):
```
```
npm run test:ui
```
```

### View test report:
```
```
npm run test:report
```
```

## 📁 Project Structure

```
```
openweathermap-automation/
├── tests/
│   └── api-page.spec.js          \# Test scenarios
├── pages/
│   └── APIPage.js                \# Page Object Model
├── helpers/
│   └── testData.js               \# Test data
├── playwright.config.js           \# Playwright configuration
├── package.json
└── README.md
```
```

## ⚙️ Configuration

Key settings in `playwright.config.js`:

- **Browsers:** Chrome (desktop), Mobile Chrome
- **Timeout:** 30 seconds per test
- **Retries:** 2 on CI, 0 locally
- **Screenshots:** On failure only
- **Base URL:** https://openweathermap.org

To add more browsers, uncomment sections in `playwright.config.js`.

## 📝 Test Data

Test data is managed in `helpers/testData.js`. Update this file to:
- Add/remove API products to test
- Modify expected values
- Change mobile viewport dimensions

## 🐛 Known Issues

- Some selectors might need adjustment if OpenWeatherMap updates their HTML structure
- Subscribe button behavior may vary (redirect, modal, or authentication required)
- Mobile menu detection is optional (site might use responsive CSS only)

## 📊 Test Report

After running tests, HTML report is generated automatically.
View it with:
```
```
npm run test:report
```
```

## 📧 Contact

For questions or issues, contact QA Automation team.

---

**Last updated:** December 2025
```
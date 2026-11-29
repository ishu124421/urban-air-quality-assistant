# Urban Air Quality Assistant

**Chosen challenge vertical:** _(write the vertical you selected from the official list here before submitting)_

A dependency-free, mobile-first web assistant that turns urban air-quality readings into decisions: *"Is it OK for me to go out, doing this, for this long?"*

## Approach and logic
1. **Measure:** the CPCB (India) National AQI is computed in `aqi.js`. Each pollutant (PM2.5, PM10, NO₂, SO₂, CO, O₃) gets a sub-index by linear interpolation across CPCB breakpoints; AQI = highest sub-index; at least 3 pollutants incl. PM2.5 or PM10 are required.
2. **Explain:** official CPCB health-impact text is shown separately from app-generated suggestions.
3. **Decide from user context:** `assistant.js` combines the AQI category with *who* is going out (child, older adult, outdoor worker, sensitive, healthy adult), *activity intensity* and *duration* into a risk score, then a verdict: Good to go / Go with precautions / Reduce or shorten / Avoid. Extra factors only matter once air is polluted, and risk never decreases as category, sensitivity or exertion rise (tested).

## How it works
`provider.js` fetches hourly data from the Open-Meteo air-quality API (no key needed), validates it, converts CO to mg/m³ and keeps the last 24 h. `app.js` renders the dashboard, trend chart (SVG + data table), pollutant explanations, and the activity planner. **Demo mode** uses clearly labelled generated sample data. "Use my location" sends coordinates rounded to 2 decimals and never stores them.

## Assumptions
- CPCB AQI applies (Indian cities). Hourly values are used instead of CPCB's 24-hour averages.
- Top-band upper limits (e.g. PM10 510) are our own caps; CPCB leaves them open.
- Live data are modelled (CAMS) estimates, not ground-station readings.
- Risk weights in `assistant.js` are app heuristics, not medical or official rules.

## Run and test
`npm start` → http://localhost:8080 (ES modules need a server). `npm test` (Node 18+, no dependencies).

## Security, efficiency, accessibility
Untrusted text is only inserted via `textContent`; provider errors use fixed safe messages; inputs and API values are validated; no secrets or user data stored. 10-minute in-memory cache, 8 s timeout, rate-limit handling. Semantic HTML, labelled controls, keyboard focus styles, live regions, severity shown by text and symbol (not colour alone), accessible chart table, light/dark themes.

## Structure
`aqi.js` engine · `assistant.js` decisions · `provider.js` API · `app.js` UI · `aqi.test.js` tests · `docs/REQUIREMENTS.md` mapping

## Limitations
Not a medical device. Live mode needs network access to open-meteo.com. No linting or type-checking configured.

# Requirement → implementation → verification
| Requirement (official Instructions) | Implementation | Verification |
|---|---|---|
| Smart, dynamic assistant | `assistant.js`, planner card in `index.html`/`app.js` | `aqi.test.js` "decide:" tests |
| Logical decisions from user context | group + activity + duration + AQI → verdict | scenario and monotonicity tests |
| Practical, real-world usability | live data via `provider.js`, geolocation, offline/error/denied states | `fetchSeries` and `parseOpenMeteo` tests; manual UI check needed |
| Clean, maintainable code | modules: engine / decisions / provider / UI | `node --check`, tests |
| README: vertical, approach, how it works, assumptions | `README.md` | review (vertical line must be filled in) |
| Security | `textContent` for untrusted text, input validation, safe errors, no secrets | validation and error-message tests |
| Efficiency | cache, timeout, 24-row limit | code review |
| Testing | `npm test` | executed |
| Accessibility | semantic HTML, labels, live regions, non-colour cues, chart table | manual review only (no automated audit run) |
| Public repo, one branch, < 10 MB | see README/submission steps | user to verify on GitHub |

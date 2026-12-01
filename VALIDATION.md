# PLBETS upgrade validation

Validated on 1 December 2026 against repository `PLBETS/PLBETS.github.io`, `main`, commit `938c763a9ff0183f4b8c4e82343161e89e030953`.

## Results

- **15 Node tests passed**, run with `npm test`.
- **12 browser workflow checks passed**, run against the actual admin DOM and public renderers using the isolated simulated GitHub API in `tests/browser.html`.
- JavaScript syntax checks passed for the shared data model, public renderers, launcher, editor and GitHub storage module.
- The public home page, bet log, historical search, keyboard shortcut, connection form and original layout were checked in Chrome.
- All original CSV bytes were preserved. All 70 historical records retain original field values under `legacy.fields`.
- Live branch `main` was rechecked after implementation and still pointed to the baseline commit. No repository write was attempted with a real token.

## Historical baseline

| Metric | Before | After |
| --- | --- | --- |
| Settled bets | 70 | 70 |
| Wins | 38 | 38 |
| Win rate | 54.3% | 54.3% |
| Recorded net units | +16.45u | +16.45u |
| ROI | +23.5% | +23.5% |
| Historical zero-profit Draw results | 2 | 2 |

## Automated coverage

Settlement covers Pending, Won, Lost, Void and Cashout, variable stakes, empty data, rounding and pending exclusions. Migration tests check historical values and the five nonstandard profit entries. Validation rejects malformed dates, odds, stakes, IDs, results and cashout returns.

GitHub tests verify the fixed destination and branch, UTF-8/Base64 preservation, token-free commit payloads, authenticated headers, denied access, missing files, protected-branch responses, rate limits, preflight conflicts, update-time SHA races, unknown network outcomes, retry recovery and disposal of in-flight sessions.

Browser checks cover adding a pending bet, edit-and-publish in one click, staging without commits, public history and upcoming refresh, result calculation, cashout and void settlement, HTML escaping, preservation and explicit recalculation of historical profit, conflicting remote data, permission errors, response-loss recovery, deletion, disconnection and invalid-token errors.

## Verification limits

GitHub reported `push: false` for the connected account. Production deployment and a real authenticated PUT to the repository have therefore **not** been verified. GitHub API writes in tests were simulated; no real token was provided or embedded. After installing, use the owner-created token to publish a legitimate bet change and check the resulting GitHub commit and Pages deployment.

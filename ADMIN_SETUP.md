# PLBETS admin setup

Updated: Coventry and Hull badges, and optional device-local remembered tokens. For this incremental update, follow UPDATE_INSTALL.txt; do not upload any older data/bets.json.

## Install this upgrade once

This package was built against `PLBETS/PLBETS.github.io`, branch `main`, commit `938c763a9ff0183f4b8c4e82343161e89e030953`. Its original files were checked against the live repository. All 70 historical bets are included.

1. Extract `PLBets_Admin_Upgrade.zip` on your computer.
2. Sign in to the GitHub account that owns **PLBETS/PLBETS.github.io**.
3. Open https://github.com/PLBETS/PLBETS.github.io and select **main**.
4. Select **Add file → Upload files**. Drag the **contents** of the extracted folder into the upload area, preserving the `data`, `csv`, and `tests` folders. Upload the individual files/folders, not the ZIP and not an extra enclosing folder. These files belong beside your current `index.html`.
5. Use the commit message `Add PLBETS GitHub-backed admin editor`, choose **Commit directly to the main branch**, then **Commit changes**. Existing files are replaced; the original CSVs are unchanged. If your repository has changed since the commit above, merge those newer changes before uploading, especially any betting data.
6. In repository **Settings → Pages**, keep your existing Pages configuration. For branch publishing, it should point to **main**, **/(root)**. No subscription, server, build command or database is needed.
7. Wait for the Pages deployment to finish (check the repository's **Actions** tab). Open https://plbets.github.io/log.html and hard refresh with **Ctrl + F5**. The baseline should show **70 bets, 38 wins, 54.3% win rate, +16.45u, +23.5% ROI**.

The chat's GitHub connection had read access but no push permission, so the upgrade was prepared and tested without changing the live repository. The real authenticated commit and Pages deployment still need to be verified after installation.

## Create the token — minimum permissions

Do this in GitHub yourself. **Do not paste your token into chat, a file, an issue, a commit, or the repository.**

1. Sign in as **PLBETS** (the repository owner).
2. Click your profile picture → **Settings** → **Developer settings**.
3. Choose **Personal access tokens** → **Fine-grained tokens** → **Generate new token**. Direct link: https://github.com/settings/personal-access-tokens/new
4. Name it **PLBETS website admin** and choose an expiration (for example **30 days**).
5. Under **Resource owner**, select **PLBETS**.
6. Under **Repository access**, choose **Only select repositories**, then select **PLBETS.github.io**.
7. Under **Permissions**, add the repository permission **Contents**, with access **Read and write**. GitHub includes **Metadata: Read-only** automatically. Leave all other repository, organization and account permissions unselected. **Pages, Administration, Actions and Workflows permissions are not required** for this editor, which only updates `data/bets.json`.
8. Click **Generate token**, complete GitHub's verification if prompted, and copy it. It begins with `github_pat_`. If an organization requires approval, it must approve the token before writes work.
9. Open **your deployed HTTPS site**, press **Ctrl + Shift + B**, and paste the token into the panel's password field. Click **Connect**. Do not enter it into a downloaded test page or a third-party copy of the site.
10. **Remember this device** is enabled by default. After a successful connection the token is saved in this browser’s localStorage. **Close**, refreshes, navigation and restarting the browser keep that saved token; opening the admin panel reconnects automatically. **Disconnect & forget device** (or **Forget saved token** on the connection screen) removes the saved token. Uncheck Remember this device before connecting to use memory only. Browser storage restrictions or clearing site data can remove it. Enter it once on each device; it is not synced between devices. The token must still be valid and unrevoked. Same-origin scripts or someone with access to your browser profile could read a saved token, so use remembering only on your own device. The token is never included in site source, GitHub commits or JSON exports.

You can revoke or replace it at https://github.com/settings/personal-access-tokens. An expired token only affects admin publishing; everyone can still read the public site.

The keyboard shortcut hides the entry point; GitHub's token permissions enforce write authorization. GitHub fine-grained Contents permission applies to the selected repository, not a single file, so keep the token private. The editor itself uses a fixed endpoint for `data/bets.json` on `main` and never sends it elsewhere.

## Add, edit, settle and delete

- **New bet:** enter date, league, match, market, optional analysis, decimal odds, stake in units and result. **Apply to draft** lets you stage several changes. **Save & Publish** also applies any currently edited form before committing.
- **Edit:** search the left list and choose a bet. Fields update that existing record, using its permanent ID.
- **Settle:** choose Pending, Won, Lost, Void or Cashout. Cashout asks for the **total return**, including any stake returned. The profit preview updates automatically.
- **Delete bet:** deletes from the draft. The deletion becomes permanent in the live data only after Save & Publish. Git history retains previous versions.
- **Save & Publish:** checks the data, checks for concurrent edits, then makes one GitHub REST API commit containing all staged changes to `data/bets.json`. The current page updates after GitHub confirms the commit. Pages normally takes a few minutes to serve the new file to other visitors; open visible pages recheck it every 60 seconds and when focused.
- **Reload from GitHub:** discard the local draft and get the latest published repository data. You must confirm if there are unpublished edits.
- **Export draft:** downloads betting JSON only, never the token. Use it before reloading after a conflict. Drafts are otherwise intentionally kept only in memory.

## Profit and statistics

All money-like amounts are **units (u)**, consistent with the existing site. There is no assumed SEK conversion or bankroll.

| Result | Net profit | Included in settled statistics? |
| --- | --- | --- |
| Pending | 0 | No |
| Won | stake × (decimal odds − 1) | Yes |
| Lost | −stake | Yes |
| Void | 0 (stake returned) | Yes |
| Cashout | total cashout return − stake | Yes |

- **Units / profit:** sum of settled net profit.
- **ROI:** settled net profit ÷ total settled stakes × 100. It now handles variable stakes. The public label is `ROI / STAKE`.
- **Win rate:** Won bets ÷ all settled bets × 100. Void and Cashout are settled but do not count as Won. This preserves the original 38/70 = 54.3% definition, including the two original Draw results.
- **BETS tile:** settled count. History and admin also show pending bets; they do not affect that tile, wins, profit or ROI.
- Existing history search, league filtering and sort order remain. Log statistics follow the active search/filter, as before. Dates are sorted reliably across both original formats and new ISO dates.
- There were no graphs in the supplied repository. No new graph or redesign was added.

## Historical data

The two CSVs remain untouched as archives. **`data/bets.json` is now the sole live data source.** Editing a CSV will no longer update the site. Each migrated record retains every original field under `legacy.fields`, along with its source filename and CSV row number. Historical dates, descriptions, selections and recorded units are preserved. One `Pl` league value is normalized to `PL` while its original spelling is kept in `legacy.fields`.

Historical stakes were not stored. Each migrated bet uses **1u**, matching the old per-bet ROI convention. Five original winning profit values are 1u above the normal 1u-stake formula. They have been preserved exactly, rather than silently changing the public track record:

| Match | Original date | Recorded profit | Formula at 1u stake |
| --- | --- | --- | --- |
| Liverpool vs Tottenham | 2026-03-15 | +2.00u | +1.00u |
| Everton vs Chelsea | 2026-03-21 | +3.35u | +2.35u |
| Sporting vs Arsenal | 2026-04-07 | +1.78u | +0.78u |
| SC Braga vs Freiburg | 30 Apr 2026 | +2.48u | +1.48u |
| Arsenal vs Fulham | 02 May 2026 | +2.20u | +1.20u |

Editing descriptive fields keeps their historical profit. Changing stake, odds or result, or selecting **Recalculate this historical result**, replaces the recorded value with the formula. The original source fields remain available for reference. The two original `Draw` results are treated as Void and retain their public DRAW label while unchanged.

## Errors and recovery

- **401:** token invalid, expired or revoked. Disconnect and connect with a new fine-grained token.
- **403:** check Contents: Read and write, the selected repository, token approval, and GitHub rate limits.
- **404:** install `data/bets.json` on main and ensure the token can access the repository.
- **Conflict / changed on GitHub:** the editor refuses to overwrite a newer data revision. Export your draft, reload from GitHub, then reapply the relevant changes.
- **422 / protected branch:** `main` must allow your account to make the direct content commit this workflow requires. The editor does not bypass branch rules. If direct commits are prohibited, this workflow needs an allowed branch or a PR-based publishing change.
- **Connection lost during publish:** keep the panel open and retry Save & Publish. It checks whether the identical draft was already committed before writing again, avoiding duplicate commits.
- **Old service worker:** reload before entering the token. If the warning persists, clear site data for this origin in browser settings and reload. The previous `sw.js` and `sw(1).js` imported remote third-party JavaScript; both have been replaced with retiring workers, and the launcher unregisters known old registrations.
- **Public data unavailable:** visitors get a visible error instead of misleading zero statistics. No hidden fallback CSV can silently show an outdated track record.

The homepage's existing GoatCounter analytics now uses its documented image pixel instead of externally executed JavaScript. Page-view tracking remains, with simpler bot/referrer reporting. A Content Security Policy restricts script execution to same-origin files; bet text is escaped on rendering.

## Tests and maintenance

No build or runtime dependencies are required. With Node installed, run `npm test` from this folder. The automated suite covers migration, formulas, pending exclusions, variable stakes, dates, validation, Unicode, errors, SHA conflicts, retry recovery and session disposal.

For browser integration tests, serve the repository as static files and visit `tests/browser.html`; click **Run browser checks**. This harness accepts only a clearly fake test credential and simulates GitHub in browser memory. It never writes to the real repository. It tests add/edit/delete/settlement, drafts, publishing, XSS escaping, conflicts, historical values, errors and disconnect behavior. Never enter real credentials into a test harness.

The site remains plain HTML, CSS and JavaScript. `bets-data.js` owns shared data rules, `github-storage.js` handles the fixed GitHub Contents endpoint, and the admin files load on demand through `admin-launcher.js`. Public visitors fetch static JSON without GitHub API calls or credentials. All data is public, including analysis and any exported draft that you choose to upload.

Official references:

- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- https://docs.github.com/en/rest/repos/contents#create-or-update-file-contents
- https://www.goatcounter.com/help/pixel

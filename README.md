# Scarce Woodwork — how it works

## The app (source/src)
- One page, built by `source/build.mjs` from `src/index.html`, `src/app.css` and `src/app.js`, with fonts (Quicksand and Figtree) from `vendor/` and the icon from `icon.svg`. The build name and label come from `version.json`. Every version needs a new build name; the service-worker cache name (`scarce-<build>`) and the version shown in Settings follow it.
- Output goes to `dist/`: `app.json` + `build.txt` (for the updater), `index.html` (preview), `worker.js` (site Worker), `updater.js`.
- Screens: Pieces, Supplies, + (new piece, make again, record a sale, add a supply), Sales, Settings.
- Pieces left: `d.qty` is how many were made (`d.sm`=1) and each sale of it takes one off, so nothing is lost when both phones sell at once.
- Data: every piece (`item`), place (`loc`), sale (`sale`), setting (`set`), supply (`sup`) and supply change (`adj`) is one record `{id, k, d, u, by, del}`. Edits wait on the phone (localStorage `sw.q`) and sync every 10 s while the app is open; on every phone the newest edit of each record wins (ties go to the higher phone id). A supply's count is all of its `adj` records added up, so two phones using blanks at once never undo each other.
- Photos: shrunk on the phone (1400 px + 480 px thumbnail, JPEG), kept in IndexedDB, sent with PUT `/api/photo/<id>`, and cached by the service worker (`scarce-photos`, kept across updates).
- Profit for a piece = price × (1 − the place's fee %) − cost to make (+ hours × hourly rate when "Count our time" is on). Each sale keeps a copy of its price, cost, fee, hours and rate.
- Phones: the main phone uses APP_KEY (link `/#k=…`). Settings → Add a phone makes an 8-character code (48 hours, works once), link `/#j=CODE`. Each joined phone gets its own key, and the main phone can remove phones. The home-screen icon keeps the key (`/manifest.webmanifest?k=`), because iPhone home-screen apps don't share Safari's storage.
- Updates: `/api/health` gives the build. The app checks 2.5 s after opening and whenever it comes back on screen, then shows "Update now".
- Report a problem: a short form, then an email to jeffscarcello@gmail.com.

## Worker (source/workers/loader.js)
Serves the app from D1, plus the API: `join`, `me`, `sync`, `photo/<id>` (GET is public by its random id; PUT needs a key), `invite`, `rename`, `remove-phone`. `/admin` is the manual install page. Wrong keys or codes lock out only that network for an hour.

## Tests (source/tests)
- `node tests/server.test.mjs`: 44 checks against the real Worker in Miniflare.
- `node tests/browser/serve.mjs 8787`, then `python3 tests/browser/app.py http://127.0.0.1:8787 390` (and 1280): two phones end to end, 54 checks. Restart the server between runs.
- `python3 tests/browser/update.py <newer app.json> <its build>`: the update banner with real service workers.
- Tools: `npm i` in a `tools/` folder next to `source/`, from `tools-package.json` (miniflare, esbuild, fonts).

## Recent changes
- 2026-12-22 sw-20261222b (v2.2): first-time welcome card. Order is join, then "First, put it on your Home Screen" (iPhone, Android or computer steps), then "Get started". It comes after joining because an invite code works once and an iPhone icon has its own storage; the page reloads after joining so the icon's address has the key. localStorage `sw.welcome`: due / solo / done; phones already in use are marked done. Reopen it from Settings > Show the welcome card. Classes are `wl-` (`.welcome` is the join screen). Tests: tests/browser/welcome.py (96 checks); the other browser tests set `sw.welcome` to done.
- 2026-12-22 sw-20261222a (v2.1): laser settings (xTool F2). "Made with the laser" on pieces and custom orders: material, up to 8 steps (engrave/score/cut, blue or infrared, power %, speed mm/s, passes, lines per cm, engraving mode), notes. Searchable library under Supplies > Laser settings, with filters, tests saved without a piece, and a spreadsheet. Records are kind `laser`; a piece or order points at one with `d.laser`. Repeats share a record; changing one that others use makes a new record; deleting a piece keeps its settings. Tests: tests/browser/laser.py (28 checks).
- 2026-12-07 sw-20261207a (v2.0), loader l3: share picture (1080x1350 with photo, name, price, logo; price optional); custom orders (`ord` records: who, contact, what, price, deposit, cost, due, status todo/ready/done; picking up records a sale under "Custom order"; red badge on Pieces when due within 3 days or late); market day (full-screen tap-to-sell for one place, today's totals, screen kept awake, optional ask-the-price); up to 6 photos per piece (`photos`, first is the main one, swipeable gallery). The loader now accepts any lowercase record kind. Tests: tests/browser/features.py (25 checks).
- 2026-12-06 sw-20261206i (v1.8): fixes from a full check. How many of a piece are left = made (d.qty, with d.sm=1) minus its sales, so two phones selling at once never lose a sale; undoing or changing a sale updates stock by itself. Pull a panel down to close it. Messages show near the top (they covered buttons); light message box in dark mode. Long supply names no longer overlap. Tests also run in dark mode and at 375 and 430 px (DARK=1).
- 2026-12-06 sw-20261206h (v1.7): matches the logo. Quicksand replaces Fraunces (headings, numbers, wordmark); logo colours navy #0E3040, yellow #FFE12B and green #7ED68E (--leaf). Header and join screen show SCARCE over a spaced-out WOODWORK in green with the yellow tree; the Sold button is logo green.
- 2026-12-06 sw-20261206g (v1.6): no tagline (Jeff turned down the options offered); larger name in the header; the Home Screen name is "Scarce Woodwork" (manifest short_name and apple-mobile-web-app-title).
- 2026-12-06 sw-20261206f (v1.5): iPhone Home Screen apps blur a band just below the status bar (about safe area + 25 px). In standalone mode the header now starts at safe area + 30 px and panels stop at safe area + 40 px, so no text sits in the band. Check with tests/browser/standalone.py.
- 2026-12-06 sw-20261206e (v1.4): header uses position fixed (sticky headers render blurry on iPhone Home Screen apps); page leaves room for it via --toph.
- 2026-12-06 sw-20261206d (v1.3): the manifest link is written with the phone key as the page loads (iPhone reads start_url then), and the join screen can sign in by pasting a private link.
- 2026-12-06 sw-20261206c (v1.2): the key now stays in the page address, so iPhone Home Screen icons open signed in; solid header with no blur behind open panels; Settings and list text wraps instead of being cut off with "…".
- 2026-12-06 sw-20261206b (v1.1): first version on the test site. Pieces with photos, places, sales and profit, make again, custom sales, supplies with low-stock alerts and an order list, optional time to build, two-phone sync, update check, report a problem.

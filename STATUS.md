# Scarce Woodwork — status

Inventory and sales app for Scarce Woodwork (Jeff and his wife). It tracks pieces with photos, places they're for sale, sales and profit, and supplies (laser blanks and parts). Two phones stay in sync.

## Installed
| Site | Address | App build | Loader | How to check |
|---|---|---|---|---|
| Test | https://scarcetest.jeffscarcello.workers.dev | sw-20261206b (v1.1) | l2 | D1 `scarcetest`: `SELECT k, v FROM appmeta WHERE k IN ('cur','ghbuild','ghlast')`; `/api/health` |
| Live | not set up yet (only after Jeff says yes) | — | — | — |

## Resources (Scarce Woodwork owns only these)
- D1 `scarcetest` (de043b96-7b02-4318-b8a0-bb7ebd780fed): tables appmeta, apppart, obj (records), photo, phone, invite.
- Site Worker `scarcetest`: DB (D1), secrets APP_KEY (Jeff's phone key, in his link) and ADMIN_PASSWORD (/admin backup install page). The deployed copy is the esbuild-minified `test/worker.js` (sha256 of the minified file starts 35ccd415447f1889).
- Updater Worker `scarce-updater`: TEST_DB, HOOK_SECRET, cron */5. Status page: https://scarce-updater.jeffscarcello.workers.dev
- GitHub `jeffscarcello-tech/scarce-builds` (public): `test/app.json`, `test/build.txt`, `test/worker.js`, `source/`.
- Problem reports go to jeffscarcello@gmail.com, with the subject "Scarce Woodwork problem (<build>)".
- Places set up at the start: Reddens, Social Media, Home (no fee yet).

## Waiting on Jeff
- Create the empty GitHub repo `scarce-builds` (public), so updates can install by themselves.
- Then add the GitHub webhook for instant installs: repo → Settings → Webhooks → Add webhook. Payload URL `https://scarce-updater.jeffscarcello.workers.dev/hook`, content type `application/json`, secret = HOOK_SECRET (given in chat), "Just the push event".
- Invite his wife's phone: Settings → Add a phone.
- Tell me whether Reddens keeps a % of each sale.

## Parked / ideas (ask before building)
- Live site.
- More than one photo per piece.
- Payment type on each sale (cash, card, e-transfer).

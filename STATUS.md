# Scarce Woodwork — status

Inventory and sales app for Scarce Woodwork (Jeff and his wife). It tracks pieces with photos, places they're for sale, sales and profit, and supplies (laser blanks and parts). Two phones stay in sync.

## Installed
| Site | Address | App build | Loader | How to check |
|---|---|---|---|---|
| Test | https://scarcetest.jeffscarcello.workers.dev | sw-20261222a (v2.1) | l3 | D1 `scarcetest`: `SELECT k, v FROM appmeta WHERE k IN ('cur','ghbuild','ghlast')`; `/api/health` |
| Live | not set up yet (only after Jeff says yes) | — | — | — |

## Resources (Scarce Woodwork owns only these)
- D1 `scarcetest` (de043b96-7b02-4318-b8a0-bb7ebd780fed): tables appmeta, apppart, obj (records), photo, phone, invite.
- Site Worker `scarcetest`: DB (D1), secrets APP_KEY (Jeff's phone key, in his link) and ADMIN_PASSWORD (/admin backup install page). Deployed copy: the l2 minified code with the 4 l3 edits applied (loader l3, record kinds by pattern), sha256 b5f774462dff2cc5. Note: content/v2 downloads come wrapped in a multipart envelope; unwrap before hashing.
- Updater Worker `scarce-updater`: TEST_DB, HOOK_SECRET, cron */5. Status page: https://scarce-updater.jeffscarcello.workers.dev
- GitHub `jeffscarcello-tech/scarce-builds` (public): `test/app.json`, `test/build.txt`, `test/worker.js`, `source/`.
- Problem reports go to jeffscarcello@gmail.com, with the subject "Scarce Woodwork problem (<build>)".
- Places set up at the start: Reddens, Social Media, Home. None of them takes a % of sales (Jeff, Dec 2026).

## Waiting on Jeff
- Add the GitHub webhook for instant installs: repo → Settings → Webhooks → Add webhook. Payload URL `https://scarce-updater.jeffscarcello.workers.dev/hook`, content type `application/json`, secret = HOOK_SECRET (given in chat), "Just the push event".
- Invite his wife's phone: Settings → Add a phone.

## Parked / ideas (ask before building)
- Live site.
- Expenses not tied to one piece (wood, finishes, booth fees), and a monthly summary email.
- Payment type on each sale (cash, card, e-transfer).

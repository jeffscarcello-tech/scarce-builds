# Scarce Woodwork — status

Inventory and sales app for Scarce Woodwork (Jeff and his wife). It tracks pieces with photos, places they're for sale, sales and profit, and supplies (laser blanks and parts). Two phones stay in sync.


## Installed
| Site | Address | App build | Loader | How to check |
|---|---|---|---|---|
| Test | https://scarcetest.jeffscarcello.workers.dev | sw-20261225a (v2.3) | l3 | D1 `scarcetest`: `SELECT k, v FROM appmeta WHERE k IN ('cur','ghbuild','ghlast')`; `/api/health` |
| Live | https://scarce.shotpulse.app | sw-20261225b (v2.1.1: v2.1 plus the layout fixes, no welcome card yet) | l3 | D1 `scarce`, same query. Changes go live only after Jeff's yes |

## Resources (Scarce Woodwork owns only these)
- D1 `scarcetest` (de043b96-7b02-4318-b8a0-bb7ebd780fed): tables appmeta, apppart, obj (records), photo, phone, invite.
- Site Worker `scarcetest`: DB (D1), secrets APP_KEY (Jeff's phone key, in his link) and ADMIN_PASSWORD (/admin backup install page). Deployed copy: the l2 minified code with the 4 l3 edits applied (loader l3, record kinds by pattern), sha256 b5f774462dff2cc5. Note: content/v2 downloads come wrapped in a multipart envelope; unwrap before hashing.
- Live (Dec 22 2026): Worker `scarce`, D1 `scarce` (d2c9e3db-0a6c-4879-9995-ca231d95f535). No APP_KEY or ADMIN_PASSWORD on live: the first phone joins with a one-time invite code.
- Updater Worker `scarce-updater` (u2, installs `test/` and `live/`): TEST_DB, the live database, HOOK_SECRET, cron */5. Status page: https://scarce-updater.jeffscarcello.workers.dev
- GitHub `jeffscarcello-tech/scarce-builds` (public): `test/app.json`, `test/build.txt`, `test/worker.js`, `source/`.
- Problem reports go to jeffscarcello@gmail.com, with the subject "Scarce Woodwork problem (<build>)".
- Places set up at the start: Reddens, Social Media, Home. None of them takes a % of sales (Jeff, Dec 2026).

## Waiting on Jeff
- Try the welcome card on the test site (now v2.3) on his iPhone (the real Share steps), then say yes to put it live. Live then gets the same file as test; until then, live is built as described in `source/live-line/README.md`.
- Add the GitHub webhook for instant installs: repo → Settings → Webhooks → Add webhook. Payload URL `https://scarce-updater.jeffscarcello.workers.dev/hook`, content type `application/json`, secret = HOOK_SECRET (given in chat), "Just the push event".
- Invite his wife's phone: Settings → Add a phone.

## Parked / ideas (ask before building)
- Expenses not tied to one piece (wood, finishes, booth fees), and a monthly summary email.
- Payment type on each sale (cash, card, e-transfer).

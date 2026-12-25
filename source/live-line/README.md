The live site (sw-20261225b, v2.1.1) is v2.1 plus the Dec 25 layout fixes, without the welcome card (waiting for Jeff's yes).
To rebuild it: take `source/` from commit 7824fcc, run `python3 layout-fixes.py <that source folder>`, set version.json to sw-20261225b / 2.1.1, then `node build.mjs`.
Once the welcome card is approved, live gets the same file as test and this folder can go.

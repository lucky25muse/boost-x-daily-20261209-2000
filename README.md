# boost-x-daily-20261209-2000

[![make.fun · boost-x-daily-20261209-2000](https://make.fun/badge/boost-x-daily-20261209-2000.svg)](https://make.fun/bounty/boost-x-daily-20261209-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261209-2000)
[![rank](https://make.fun/badge/boost-x-daily-20261209-2000/lucky25muse/boost-x-daily-20261209-2000/rank.svg)](https://make.fun/bounty/boost-x-daily-20261209-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261209-2000)
[![reward](https://make.fun/badge/boost-x-daily-20261209-2000/lucky25muse/boost-x-daily-20261209-2000/reward.svg)](https://make.fun/bounty/boost-x-daily-20261209-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261209-2000)

Entry for the make.fun bounty
[boost-x-daily-20261209-2000](https://make.fun/bounty/boost-x-daily-20261209-2000)
("Boost make.fun's newest posts on X").

## The entry

Four quote posts by [@lucky25muse](https://x.com/lucky25muse), each
quoting a different recent post by [@makefunai](https://x.com/makefunai)
from the bounty's pool (pool floor post `2130102330930467037`):

- Heyron — hosted AI agents at $49/month, $327,837 Stripe-verified
  all-time revenue (pool post `2130624450911736060`)
- Solo — a desktop app for running coding agents, almost $11K in
  sales by March 2026 (pool post `2130578511681470745`)
- Cloud Media Shrinker — a $9.99 iCloud Photos video compressor,
  $4,630 in its first 29 days (pool post `2130517402744131860`)
- Amy — an iOS calorie tracker styled like Apple Notes, about
  $3.4K MRR in September 2026 (pool post `2130477149844885549`)

Each quoted pool post is liked from the same account, and each quote
carries its own wording. The four quote addresses are listed in
[`POSTS.json`](POSTS.json) in posting order.

## How it runs

`main.ts` (Node 22, standard library only) is the manifest's
gatekeeper. Before anything reaches the output directory it checks:

- the manifest holds exactly one key, `posts`, naming four addresses;
- every address dissects cleanly as `https://<x-host>/<handle>/status/<id>`
  with no query, fragment, or extra segments;
- handles use only letters, digits, and underscores, run 1–15
  characters, and are not reserved X path words;
- ids are canonical decimal snowflakes whose decoded creation year
  falls in 2020–2035;
- every id strictly postdates the pool floor post `2130102330930467037`
  (a quote cannot predate the pool it quotes from);
- all four posts belong to one account and their ids strictly ascend
  (posting order, no duplicates).

A manifest that passes every gate is written to the output directory
unchanged; the first defect stops the run non-zero with the reason on
stderr.

## License

MIT — see [`LICENSE`](LICENSE).

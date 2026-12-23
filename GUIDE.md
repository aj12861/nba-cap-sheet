# Updating the site

You can make any of these changes on GitHub's website: open the file, select the pencil, edit and commit. The site checks itself and publishes in a minute or two. If you make a typo in the data, the check stops it and the old version stays online.

## What updates itself

The daily job runs every morning. `settings.json` controls it.

| Setting | What it does |
|---|---|
| `jjnba` | Brings in JJNBA's salaries, options, payrolls, tax bills, hard caps, exceptions, trade restrictions, trade kickers, bonuses, ages, transactions and draft picks. On. |
| `standings` | Refreshes the standings and their date in the footer. On. |
| `player_stats` | Refreshes season averages, advanced stats and last 10 games. **Off.** Change it to `true` to turn it on. |
| `season` | The year the season ends in, so 2027 for 2026-27. |
| `skip_games` | Games to leave out. The NBA Cup final doesn't count toward standings or stats, so add its ESPN game number each December. It's the long number in the game's address on espn.com. |

Player stats are off because the NBA's terms of use restrict sites with a regularly updated database of its stats. While they're off, player pages keep showing the stats from the last update, with the date.

### How picks stay in step with JJNBA

JJNBA lists the picks each team holds. Every day, the job compares that list with the day before. When a pick changes, it rewrites that pick on every team page involved: own, incoming and outgoing. It also updates `data/picks-moved.json`, which tells the Draft page who gets a 2027 pick that has moved.

Picks he hasn't changed keep the wording already on the site, which often says more than his list. Your own edits to `picks.json` stay too, until he changes that pick. The picks taken from the Clippers and Bucks always stay stripped.

If more than 150 picks change at once, none are applied, because it usually means his list has a new format. If the changes are real, add `"accept_all_picks": true` to `settings.json`, run the job once, then remove it.

### Reading the daily report

Open **Actions**, select the latest run and scroll down to its summary. It lists everything that changed, and anything that needs you. Usually that's one of these:

- **A new trade.** The players, salaries, payrolls and team pick lists are already updated. Add the picks and any cash to the trade in `data/transactions.json`.
- **A new free agent for 2027.** Add him to `data/freeagents.csv` with a salary estimate.
- **A 2027 pick the lottery page can't follow.** This only happens with swaps and layered protections. The team pages are already right, but `js/lottery-rules.js` needs a change, in the part called `owners`.
- **A new player.** Add his draft details to `data/playerinfo.json`.

Each part is checked before it's saved. If JJNBA can't be reached or something looks wrong, the site keeps yesterday's figures, the standings still update, and the run is marked with a red X so GitHub emails you.

### What the daily job won't touch

Prospects, free agent estimates, the 2031-32 salaries, picks and cash inside logged trades, and everything in `scripts/overrides.json`. That file holds details JJNBA doesn't have, or that we want to keep:

| List | Meaning |
|---|---|
| `penalty` | Players whose later salaries count only as a league penalty, such as Gary Trent Jr. |
| `until`, `veto`, `poison`, `kicker` | Trade details we got from other sources |
| `age` | Players whose age or position we corrected |

**If you correct something in `players.csv` or `teams.csv` by hand, the next daily run will replace it with JJNBA's figure.** To keep your own figures, switch `jjnba` to `false`, or ask JJNBA to correct it.

## Where things are

| To change | Edit |
|---|---|
| Player salaries | `data/players.csv` |
| Team payrolls, tax bills, hard caps | `data/teams.csv` |
| Exceptions and trade restrictions | `data/trade.json` |
| Draft picks | `data/picks.json` |
| Free agents and salary estimates | `data/freeagents.csv` |
| Transaction log | `data/transactions.json` |
| Prospects | `data/prospects.csv` |
| Player bonuses, ages, draft details, stats | `data/playerinfo.json`, one player per line |
| Words on the page | `index.html` |
| Home page | `index.html` for its words, `js/home.js` for its figures. The figures update themselves |
| How a page looks | the file with its name in `css/` |
| Colors, light and dark | the list at the top of `css/site.css` |
| Phone icon and app name | the `icon` pictures and `app.webmanifest` in `css/`. The iPhone name is near the top of `index.html` |
| How a page works | the file with its name in `js/` |
| Trade rules | `js/trade-rules.js` |
| Lottery rules and who owns each 2027 pick | `js/lottery-rules.js` |
| A translation | the language's file in `lang/` |

In the CSV files, commas separate columns, so never type one inside a name or note.

## Salary codes

Each row in `data/players.csv` is a player. `status` is `A` for active or `D` for waived players who still count. Salaries are in millions, one column per season.

| Code | Meaning |
|---|---|
| `14.20` | $14.2M, guaranteed |
| `14.20:PO` | Player option |
| `14.20:TO` | Team option |
| `14.20:MO` | Mutual option |
| `14.20:NG` | Not guaranteed |
| `14.20:EST` | Estimate |
| `14.20:LAST` | Last season of the deal, which may be an option |
| `14.20:LP` | League penalty |
| `U` | Unrestricted free agent that summer |
| `R` | Restricted free agent that summer |
| blank | Nothing after that |

## Common updates

With `jjnba` on, you don't need to enter signings, waivers, extensions or salary changes.

**After a trade**
1. In `data/transactions.json`, find the new trade and add the picks and cash.
2. In `trade.json`, if a new exception came from a sign-and-trade, add `"st":1` to it. Update `cashOut` and `cashIn` if money changed hands.

**With `jjnba` off,** change `players.csv`, `teams.csv`, `freeagents.csv`, `trade.json` and `transactions.json` yourself. Players on `freeagents.csv` have to be on the same team in `players.csv`. In `teams.csv`, `tax_room` is the tax line minus `tax_payroll`, and `hard_cap` is 0 for none, 1 for the first apron or 2 for the second.

### Transaction entries

One entry per line, newest first, with a comma after every line except the last:

```
{"d":"2026-12-19","k":"waive","t":"TOR","p":"Kevin McCullar Jr."},
{"d":"2026-10-19","k":"ext","t":"OKC","p":"Cason Wallace","y":5,"a":135},
{"d":"2026-12-17","k":"trade","s":{"LAC":{"p":["Aaron Gordon"],"k":[[2031,1,"CLE"]]},"DEN":{"p":["Rui Hachimura"]}}},
```

- `d` is the date, `t` the team, `p` the player, `y` the years and `a` the total in millions
- `n` is an optional note: `po`, `to` or `mo` if the last year is a player, team or mutual option, `min` for a minimum deal or `ng` for not guaranteed
- `k` is the kind: `sign`, `re` (re-signed), `ext` (extension), `ros` (rest of the season), `ten` (10-day), `two` (two-way), `conv` (moved to a two-way deal), `claim`, `waive` or `trade`
- In a trade, `s` lists what each team **received**: `p` for players, `c` for cash in millions, and `k` for picks, written as year, round and original team

### Picks

Each line in `picks.json` is one team's pick for one year. `own` says what happened to its own pick: `own`, `swap`, `cond` (conditional), `frozen`, `gone` (traded) or `strip` (taken by the NBA). `note`, `incoming` and `outgoing` are shown on the page as written.

### Translations

Every phrase on the page has a line in each language file. If you change English text in `index.html` or a `js` file, change the same phrase on the left side in all six files, then update the translation on the right. Markers such as `{0}` stand for a name or number and have to stay. Text without a matching line shows in English.

## Checking your work

If you have Python, you can run these in the site's folder:

```
python3 scripts/check.py       # looks for mistakes in the data
node scripts/update-jjnba.mjs  # brings in JJNBA's latest figures (needs Node)
python3 scripts/update.py      # refreshes the standings now
python3 -m http.server         # previews the site at http://localhost:8000
```

## Working with Claude on the Free plan

Paste in the daily report if it asked for something, and attach only the files for that change. Start with this guide, then use the table above to pick the rest. For most data updates, that's one or two small files. Player stats and language files are the largest, so leave them out unless you need them.

A message to start with:

> This is my site, AJ NBA Cap Sheet, hosted on GitHub Pages. GUIDE.md explains how it's organized. I've attached the files for this change. Please [describe the change], keep the format exactly the same, and give me back each file you changed so I can upload it.

## Moving to a new season

This is the biggest job of the year, and worth planning for July. These all need new figures:

- `js/core.js`: the current season, the cap, tax and apron lines, and the list of future seasons
- `js/trade-rules.js`: the lines again, the trade deadline, the last day of the season and the cash limit
- `js/freeagents.js` and `js/player.js`: projected caps for later seasons
- `scripts/update-jjnba.mjs`: the season and column names
- `js/lottery-rules.js`: who owns each pick, and which teams are limited on repeat high picks
- `data/players.csv`: a new last season column, and the old current season moved into `players-history.csv`
- `data/teams.csv`: moved into `teams-history.csv`, then replaced
- `settings.json`: `jjnba` off until everything else is ready, the new `season`, an empty `skip_games` list, and `"new_season": true` until the first games have been played, so the daily job accepts records starting again from zero. Switch `standings` off over the summer.
- `index.html`: every mention of the season, and the dollar amounts on the CBA page

Search the whole project for `2026-27`, `2027` and `sal_26_27` to find the rest.

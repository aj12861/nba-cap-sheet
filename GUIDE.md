# Updating the site

You can make any of these changes on GitHub's website: open the file, select the pencil, edit and commit. The site checks itself and publishes in a minute or two. If you make a typo in the data, the check stops it and the old version stays online.

## What updates itself

`settings.json` controls the daily job.

| Setting | What it does |
|---|---|
| `standings` | Refreshes `data/standings.csv` and the date in the footer. On. |
| `player_stats` | Refreshes season averages, advanced stats and last 10 games. **Off.** Change it to `true` to turn it on. |
| `season` | The year the season ends in, so 2027 for 2026-27. |
| `skip_games` | Games to leave out. The NBA Cup final doesn't count toward standings or stats, so add its ESPN game number each December. It's the long number in the game's address on espn.com. |

Player stats are off because the NBA's terms of use restrict sites with a regularly updated database of its stats. While they're off, player pages keep showing the stats from the last update, with the date.

Everything else is updated by hand: salaries, transactions, picks, trade rules, free agent estimates and prospects.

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
| How a page looks | the file with its name in `css/` |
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

**A signing.** Add the player to `players.csv` and an entry at the top of `transactions.json`. Update the team's row in `teams.csv`, and its exception in `trade.json` if it used one.

**A trade**
1. In `players.csv`, change the team for each player who moved.
2. In `freeagents.csv`, change the team for the same players. The team has to match `players.csv`.
3. In `teams.csv`, update both teams' payrolls. `tax_room` is the tax line minus `tax_payroll`. `hard_cap` is 0 for none, 1 for the first apron or 2 for the second.
4. In `picks.json`, update any picks that moved. If a 2027 pick moved, `js/lottery-rules.js` also needs a change, in the part called `owners`.
5. In `trade.json`, add any new trade exception under `tpe`. Add each player under `alone`, with the date his salary can be combined in a trade again.
6. Add the trade at the top of `transactions.json`.

**A waiver.** If the team still owes him money, change his status to `D` and add ` (waived)` after his name. If not, delete his row. Delete his row in `freeagents.csv` too, and add an entry to `transactions.json`.

**New salary figures.** Change the date in the footer of `index.html`, where it says "updated December 21, 2026".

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
- In a trade, `s` lists what each team **received**: `p` for players and `k` for picks, written as year, round and original team

### Picks

Each line in `picks.json` is one team's pick for one year. `own` says what happened to its own pick: `own`, `swap`, `cond` (conditional), `frozen`, `gone` (traded) or `strip` (taken by the NBA). `note`, `incoming` and `outgoing` are shown on the page as written.

### Translations

Every phrase on the page has a line in each language file. If you change English text in `index.html` or a `js` file, change the same phrase on the left side in all six files, then update the translation on the right. Markers such as `{0}` stand for a name or number and have to stay. Text without a matching line shows in English.

## Checking your work

If you have Python, run these in the site's folder:

```
python3 scripts/check.py       # looks for mistakes in the data
python3 scripts/update.py      # refreshes the standings now
python3 -m http.server         # previews the site at http://localhost:8000
```

## Working with Claude on the Free plan

Attach only the files for the change you want. Start with this guide, then use the table above to pick the rest. For most data updates, that's one or two small files. Player stats and language files are the largest, so leave them out unless you need them.

A message to start with:

> This is my NBA cap sheet website, hosted on GitHub Pages. GUIDE.md explains how it's organized. I've attached the files for this change. Please [describe the change], keep the format exactly the same, and give me back each file you changed so I can upload it.

## Moving to a new season

This is the biggest job of the year, and worth planning for July. These all need new figures:

- `js/core.js`: the current season, the cap, tax and apron lines, and the list of future seasons
- `js/trade-rules.js`: the lines again, the trade deadline and the cash limit
- `js/freeagents.js` and `js/player.js`: projected caps for later seasons
- `js/lottery-rules.js`: who owns each pick, and which teams are limited on repeat high picks
- `data/players.csv`: a new last season column, and the old current season moved into `players-history.csv`
- `data/teams.csv`: moved into `teams-history.csv`, then replaced
- `settings.json`: the new `season`, an empty `skip_games` list, and `"new_season": true` until the first games have been played, so the daily job accepts records starting again from zero. Switch `standings` off over the summer.
- `index.html`: every mention of the season

Search the whole project for `2026-27`, `2027` and `sal_26_27` to find the rest.

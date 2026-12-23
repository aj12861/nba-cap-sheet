"""Checks the data files for mistakes before the site goes live. Run it after any edit:  python3 scripts/check.py"""
import collections, csv, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
problems, notes = [], []
bad = problems.append


def table(name):
    """Reads a CSV file and reports rows with the wrong number of columns, which usually means a stray comma."""
    lines = (DATA / name).read_text(encoding='utf-8').rstrip('\n').split('\n')
    head, rows = lines[0].split(','), []
    for i, line in enumerate(lines[1:], 2):
        cells = line.split(',')
        if len(cells) != len(head):
            bad(f'data/{name}, line {i}: has {len(cells)} columns instead of {len(head)}. Look for an extra or missing comma.')
            continue
        rows.append(dict(zip(head, cells), line=i))
    return rows


def load(path):
    try:
        return json.loads((ROOT / path).read_text(encoding='utf-8'))
    except json.JSONDecodeError as e:
        bad(f'{path}, line {e.lineno}: not valid JSON ({e.msg}). Look for a missing comma or quote on that line or the one before.')


def number(row, key, low, high, name):
    try:
        v = float(row[key])
    except ValueError:
        return bad(f"data/{name}, line {row['line']}: {key} should be a number, not \"{row[key]}\".")
    if not low <= v <= high:
        bad(f"data/{name}, line {row['line']}: {key} is {row[key]}, outside the expected range of {low} to {high}.")


teams = table('teams.csv')
T = {t['team'] for t in teams}
if len(T) != 30:
    bad(f'data/teams.csv: has {len(T)} teams instead of 30.')
for t in teams:
    number(t, 'tax_payroll', 90, 400, 'teams.csv')
    number(t, 'apron_salary', 90, 400, 'teams.csv')
    if t['hard_cap'] not in ('0', '1', '2'):
        bad(f"data/teams.csv, line {t['line']}: hard_cap should be 0, 1 or 2.")

players, seen, count = table('players.csv'), {}, collections.Counter()
YEARS = [k for k in (players[0] if players else {}) if re.fullmatch(r'sal_\d\d_\d\d', k)]
for p in players:
    where = f"data/players.csv, line {p['line']} ({p['player']})"
    if p['team'] not in T:
        bad(f"{where}: unknown team \"{p['team']}\".")
    if p['status'] not in ('A', 'D'):
        bad(f'{where}: status should be A for active or D for waived.')
    if p['status'] == 'A':
        count[p['team']] += 1
        if p['player'] in seen:
            bad(f"{where}: also listed on line {seen[p['player']]}.")
        seen[p['player']] = p['line']
    for i, y in enumerate(YEARS):
        if not re.fullmatch(r'\d+(\.\d+)?' if not i else r'(\d+(\.\d+)?(:(PO|TO|MO|NG|EST|LAST|LP))?|U|R)?', p[y]):
            bad(f'{where}: {y} is "{p[y]}", which the site can\'t read. See "Salary codes" in GUIDE.md.')
        elif p[y][:1].isdigit() and float(p[y].split(':')[0]) > 100:
            bad(f'{where}: {y} is over $100M. Salaries are in millions.')
for t in sorted(T):
    if not 11 <= count[t] <= 21:
        bad(f'data/players.csv: {t} has {count[t]} active players.')
    elif count[t] > 15:
        notes.append(f'{t} has {count[t]} active players. The limit is 15 in the regular season.')

st = table('standings.csv')
for r in st:
    for k in ('wins', 'losses'):
        number(r, k, 0, 82, 'standings.csv')
if not problems:
    if sorted((r['conf'], int(r['seed'])) for r in st) != sorted((c, i) for c in 'EW' for i in range(1, 16)) or {r['team'] for r in st} != T:
        bad('data/standings.csv: each conference needs 15 different teams, seeded 1 to 15.')
    if sum(int(r['wins']) for r in st) != sum(int(r['losses']) for r in st):
        bad("data/standings.csv: total wins and total losses don't match.")

for f in table('freeagents.csv'):
    where = f"data/freeagents.csv, line {f['line']} ({f['player']})"
    if (f['team'], f['player']) not in {(p['team'], p['player']) for p in players if p['status'] == 'A'}:
        bad(f'{where}: no active player with that name on that team in players.csv.')
    if f['status'] not in ('UFA', 'RFA', 'PO', 'TO', 'MO', 'NG'):
        bad(f'{where}: unknown status "{f["status"]}".')
    number(f, 'low', 0, 90, 'freeagents.csv')
    number(f, 'high', 0, 90, 'freeagents.csv')
table('prospects.csv'), table('teams-history.csv'), table('players-history.csv')

for x in load('data/transactions.json') or []:
    where = f"data/transactions.json ({x.get('d')}, {x.get('p', 'trade')})"
    if not re.fullmatch(r'20\d\d-\d\d-\d\d', x.get('d', '')):
        bad(f'{where}: the date should look like 2026-12-21.')
    if x.get('k') not in ('trade', 'ext', 're', 'sign', 'claim', 'ros', 'two', 'ten', 'conv', 'waive'):
        bad(f"{where}: unknown kind \"{x.get('k')}\".")
    for t in x.get('s', {}) if x.get('k') == 'trade' else [x.get('t')]:
        if t not in T:
            bad(f'{where}: unknown team "{t}".')
picks = load('data/picks.json') or []
seats = collections.Counter((p['team'], p['round'], p['year']) for p in picks)
for k, n in seats.items():
    if n > 1:
        bad(f'data/picks.json: {k[0]} has {n} rows for its {k[2]} round {k[1]} pick.')
if len({(r, y) for _, r, y in seats}) * 30 != len(picks):
    bad('data/picks.json: every team needs one row for each round and year.')
for p in picks:
    if p['own'] not in ('own', 'swap', 'cond', 'frozen', 'gone', 'strip'):
        bad(f"data/picks.json: {p['team']} {p['year']} has an unknown \"own\" value, \"{p['own']}\".")
for r, m in (load('data/picks-moved.json') or {}).items():
    for t, rules in m.items():
        if t not in T or any(len(x) != 3 or x[0] not in T for x in rules):
            bad(f'data/picks-moved.json: round {r}, {t} isn\'t in the expected format.')
load('data/trade.json'), load('data/playerinfo.json'), load('scripts/player_ids.json'), load('scripts/overrides.json')
settings = load('settings.json') or {}
for k in ('jjnba', 'standings', 'player_stats'):
    if not isinstance(settings.get(k), bool):
        bad(f'settings.json: {k} should be true or false.')

holes = lambda s: sorted(set(re.findall(r'\{\d\}', s)))
langs = {l: load(f'lang/{l}.json') or {} for l in ('es', 'fr', 'it', 'pt', 'de', 'sr')}
every = set().union(*langs.values())
for l, d in langs.items():
    for en in sorted(every - set(d)):
        bad(f'lang/{l}.json: missing "{en[:70]}".')
    for en, tx in d.items():
        if holes(en) != holes(tx):
            bad(f'lang/{l}.json: "{en[:70]}" needs the same {{0}} markers in the translation.')

for n in notes:
    print('Note:', n)
if problems:
    print(f'{len(problems)} problem{"s" * (len(problems) > 1)} found:')
    for p in problems[:40]:
        print(' -', p)
    sys.exit(1)
print('Everything checks out.')

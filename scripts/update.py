"""Refreshes the standings, and player stats if they're switched on in settings.json.

Run it from the site's folder:  python3 scripts/update.py
It needs only Python. It downloads one file of box scores, checks it, and changes nothing if something looks wrong.
To use a file you already have:  python3 scripts/update.py --file box.csv
"""
import collections, csv, datetime, io, json, pathlib, re, sys, unicodedata, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
URL = 'https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_player_boxscores/player_box_{}.csv'
ABB = {'GS': 'GSW', 'NO': 'NOP', 'NY': 'NYK', 'SA': 'SAS', 'UTAH': 'UTA', 'WSH': 'WAS'}  # ESPN's short names that differ from ours
DIVISIONS = {
    'E': [['BOS', 'BKN', 'NYK', 'PHI', 'TOR'], ['CHI', 'CLE', 'DET', 'IND', 'MIL'], ['ATL', 'CHA', 'MIA', 'ORL', 'WAS']],
    'W': [['DEN', 'MIN', 'OKC', 'POR', 'UTA'], ['GSW', 'LAC', 'LAL', 'PHX', 'SAC'], ['DAL', 'HOU', 'MEM', 'NOP', 'SAS']],
}
CONF = {t: c for c, ds in DIVISIONS.items() for d in ds for t in d}
DIV = {t: (c, i) for c, ds in DIVISIONS.items() for i, d in enumerate(ds) for t in d}
FIELDS = dict(mp='minutes', fg='field_goals_made', fga='field_goals_attempted', tp='three_point_field_goals_made',
              tpa='three_point_field_goals_attempted', ft='free_throws_made', fta='free_throws_attempted', orb='offensive_rebounds',
              drb='defensive_rebounds', trb='rebounds', ast='assists', stl='steals', blk='blocks', tov='turnovers', pf='fouls', pts='points')


class Stop(Exception):
    """Something looks wrong, so nothing gets changed."""


def need(ok, message):
    if not ok:
        raise Stop(message)


def num(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return 0.0


def plain(s):
    return unicodedata.normalize('NFD', s.replace('’', "'")).encode('ascii', 'ignore').decode().lower()


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', plain(s)).strip('-')


def name_key(s):
    return re.sub(r'[^a-z]', '', re.sub(r'\b(jr|sr|ii|iii|iv)\b\.?', '', plain(s)))


def load_rows(settings, path=None):
    """One row per player per game, regular season only, without the All-Star games and skipped games."""
    if path:
        text = pathlib.Path(path).read_text(encoding='utf-8')
    else:
        url = URL.format(settings['season'])
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'nba-cap-sheet'}), timeout=120) as r:
                text = r.read().decode('utf-8')
        except OSError as e:
            raise Stop(f'Could not download the box scores ({e}).')
    reader = csv.DictReader(io.StringIO(text))
    missing = {'game_id', 'season_type', 'game_date', 'athlete_id', 'team_abbreviation', 'opponent_team_abbreviation', 'team_winner',
               'team_score', 'opponent_team_score', 'home_away', 'starter', 'plus_minus', *FIELDS.values()} - set(reader.fieldnames or [])
    need(not missing, f'The box score file has changed. Missing columns: {", ".join(sorted(missing))}.')
    skip = set(map(str, settings.get('skip_games', [])))
    rows = []
    for r in reader:
        t, o = (ABB.get(r[k], r[k]) for k in ('team_abbreviation', 'opponent_team_abbreviation'))
        if r['season_type'] != '2' or r['game_id'] in skip or t not in CONF or o not in CONF:
            continue
        d = {k: num(r[v]) for k, v in FIELDS.items()}
        d.update(id=r['athlete_id'], name=r['athlete_display_name'], t=t, o=o, g=r['game_id'], date=r['game_date'], home=r['home_away'] == 'home',
                 w=r['team_winner'].lower() == 'true', ts=int(num(r['team_score'])), os=int(num(r['opponent_team_score'])),
                 st=r['starter'].lower() == 'true', pm=num(r['plus_minus']))
        rows.append(d)
    need(rows, 'The box score file has no regular season games.')
    return rows


# ---------------------------------------------------------------- standings

def standings(rows):
    games = {}
    for r in rows:
        games.setdefault(r['g'], {})[r['t']] = r
    for g, sides in games.items():
        need(len(sides) == 2 and sum(r['w'] for r in sides.values()) == 1, f'Game {g} does not have two teams and one winner.')
    results = [(t, r['o'], r['w'], r['ts'] - r['os']) for sides in games.values() for t, r in sides.items()]

    def record(team, against=None):
        x = [w for t, o, w, _ in results if t == team and (against is None or o in against)]
        return sum(x), len(x) - sum(x)

    def pct(team, against=None):
        w, l = record(team, against)
        return w / (w + l) if w + l else 0.5

    margin = collections.Counter()
    for t, _, _, d in results:
        margin[t] += d
    total = {t: record(t) for t in CONF}
    overall = {t: pct(t) for t in CONF}
    leaders = {max(d, key=lambda t: (overall[t], pct(t, [x for x in d if x != t and overall[x] == overall[t]]), pct(t, d), margin[t]))
               for ds in DIVISIONS.values() for d in ds}

    def split(tied):
        """The NBA's order for ties: head to head, division winner, division record, conference record, then point difference."""
        if len(tied) < 2:
            return tied
        same_div = len({DIV[t] for t in tied}) == 1
        conf = [t for t in CONF if CONF[t] == CONF[tied[0]]]

        def tests(t):
            h2h, win = pct(t, [x for x in tied if x != t]), t in leaders
            first = [h2h, win] if len(tied) == 2 else [win, h2h]
            return first + [pct(t, DIVISIONS[DIV[t][0]][DIV[t][1]]) if same_div else 0, pct(t, conf), margin[t]]
        scores = {t: tests(t) for t in tied}
        for i in range(5):
            groups = collections.defaultdict(list)
            for t in tied:
                groups[scores[t][i]].append(t)
            if len(groups) > 1:
                return [t for k in sorted(groups, reverse=True) for t in split(groups[k])]
        return sorted(tied)

    out = []
    for c in 'EW':
        groups = collections.defaultdict(list)
        for t in CONF:
            if CONF[t] == c:
                groups[overall[t]].append(t)
        order = [t for k in sorted(groups, reverse=True) for t in split(groups[k])]
        out += [dict(team=t, conf=c, seed=i + 1, wins=total[t][0], losses=total[t][1]) for i, t in enumerate(order)]
    return out


def update_standings(rows, settings):
    new, path = standings(rows), DATA / 'standings.csv'
    old = {r['team']: int(r['wins']) + int(r['losses']) for r in csv.DictReader(path.open(encoding='utf-8'))}
    for r in new:
        n = r['wins'] + r['losses']
        need(n <= 82, f"{r['team']} shows {n} games, which is more than a full season.")
        need(n >= old.get(r['team'], 0) or settings.get('new_season'), f"{r['team']} shows {n} games, fewer than the {old.get(r['team'])} already on the site.")
    with path.open('w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, ['team', 'conf', 'seed', 'wins', 'losses'], lineterminator='\n')
        w.writeheader()
        w.writerows(new)
    last = max(r['date'] for r in rows)
    d = datetime.date.fromisoformat(last)
    page = ROOT / 'index.html'
    text, n = re.subn(r'Standings as of [A-Z][a-z]+ \d+, \d{4}\.', f'Standings as of {d:%B} {d.day}, {d.year}.', page.read_text(encoding='utf-8'))
    need(n == 1, 'Could not find the standings date in the footer of index.html.')
    page.write_text(text, encoding='utf-8')
    print(f'Standings updated through {last}.')


# ---------------------------------------------------------------- player stats

def possessions(a, b):
    def one(x, y):
        return x['fga'] + .4 * x['fta'] - 1.07 * (x['orb'] / ((x['orb'] + y['drb']) or 1)) * (x['fga'] - x['fg']) + x['tov']
    return .5 * (one(a, b) + one(b, a))


def advanced(rows):
    """Basketball Reference's published formulas. Returns {player id: (totals, teams, advanced numbers)}."""
    G = {}
    for r in rows:
        a = G.setdefault((r['g'], r['t']), collections.Counter())
        for k in FIELDS:
            a[k] += r[k]
        a.opp = r['o']
    T = {}
    for (g, t), a in G.items():
        x, b = T.setdefault(t, [collections.Counter(), collections.Counter()]), G[g, a.opp]
        for k in FIELDS:
            x[0][k] += a[k]
            x[1][k] += b[k]
    L = collections.Counter()
    for a, _ in T.values():
        for k in FIELDS:
            L[k] += a[k]
    pace = {t: 48 * possessions(a, b) / (a['mp'] / 5) for t, (a, b) in T.items()}
    league_pace = sum(pace[t] * T[t][0]['mp'] for t in T) / L['mp']
    factor = 2 / 3 - (.5 * (L['ast'] / L['fg'])) / (2 * (L['fg'] / L['ft']))
    vop = L['pts'] / (L['fga'] - L['orb'] + L['tov'] + .44 * L['fta'])
    drb = (L['trb'] - L['orb']) / L['trb']
    stints = {}
    for r in rows:
        a = stints.setdefault((r['id'], r['t']), collections.Counter())
        for k in FIELDS:
            a[k] += r[k]
        a['gp'] += 1
        a['gs'] += r['st']
        a['pm'] += r['pm']
    raw = {}
    for (i, t), x in stints.items():
        q = T[t][0]['ast'] / T[t][0]['fg']
        u = (x['tp'] + 2 / 3 * x['ast'] + (2 - factor * q) * x['fg'] + x['ft'] * .5 * (1 + (1 - q) + 2 / 3 * q) - vop * x['tov']
             - vop * drb * (x['fga'] - x['fg']) - vop * .44 * (.44 + .56 * drb) * (x['fta'] - x['ft']) + vop * (1 - drb) * (x['trb'] - x['orb'])
             + vop * drb * x['orb'] + vop * x['stl'] + vop * drb * x['blk'] - x['pf'] * (L['ft'] / L['pf'] - .44 * L['fta'] / L['pf'] * vop))
        raw[i, t] = league_pace / pace[t] * u
    k15 = 15 / (sum(raw.values()) / L['mp'])
    by = collections.defaultdict(list)
    for (i, t), x in stints.items():
        by[i].append((t, x))
    out = {}
    for i, X in by.items():
        z, e = collections.Counter(), collections.Counter()
        for t, x in X:
            z.update(x)
            (a, b), mp = T[t], x['mp']
            tm, ps = a['mp'] / 5, possessions(a, b)
            e['usg'] += 100 * ((x['fga'] + .44 * x['fta'] + x['tov']) * tm) / (a['fga'] + .44 * a['fta'] + a['tov'])
            den = (mp / tm) * a['fg'] - x['fg']
            e['ast'] += mp * (100 * x['ast'] / den if den > 0 else 0)
            e['trb'] += 100 * (x['trb'] * tm) / (a['trb'] + b['trb'])
            e['stl'] += 100 * (x['stl'] * tm) / ps
            e['blk'] += 100 * (x['blk'] * tm) / (b['fga'] - b['tpa'])
            e['pace'] += mp * pace[t]
        mp, tsa, fga = z['mp'], z['fga'] + .44 * z['fta'], z['fga']
        out[i] = (z, [t for t, _ in X], [
            sum(raw[i, t] for t, _ in X) / mp * k15, 100 * z['pts'] / 2 / tsa if tsa else None, 100 * (z['fg'] + .5 * z['tp']) / fga if fga else None,
            e['usg'] / mp, e['ast'] / mp, e['trb'] / mp, e['stl'] / mp, e['blk'] / mp, 100 * z['tov'] / (tsa + z['tov']) if tsa + z['tov'] else None,
            100 * z['tpa'] / fga if fga else None, 100 * z['fta'] / fga if fga else None, 100 * z['pm'] / (mp / 48 * (e['pace'] / mp))])
    return out


def update_stats(rows, settings):
    rows = [r for r in rows if r['mp'] > 0]
    path, ids_path = DATA / 'playerinfo.json', ROOT / 'scripts' / 'player_ids.json'
    info, ids = json.loads(path.read_text(encoding='utf-8')), json.loads(ids_path.read_text(encoding='utf-8'))
    A, by_name, by_player = advanced(rows), collections.defaultdict(set), collections.defaultdict(list)
    for r in rows:
        by_name[name_key(r['name'])].add(r['id'])
        by_player[r['id']].append(r)
    r1 = lambda v: None if v is None else round(v, 1)
    year, done, had, unknown = str(settings['season']), 0, sum(str(settings['season']) in o.get('s', {}) for o in info['p'].values()), []
    for p in csv.DictReader((DATA / 'players.csv').open(encoding='utf-8')):
        if p['status'] != 'A':
            continue
        s = slug(p['player'])
        if s not in ids:
            found = by_name.get(name_key(p['player']), set())
            if len(found) != 1:
                unknown.append(p['player'])
                continue
            ids[s] = next(iter(found))
        i, o = ids[s], info['p'].setdefault(s, {})
        if i not in A:
            continue
        z, teams, adv = A[i]
        g, pc = z['gp'], lambda x, q: r1(100 * z[x] / z[q]) if z[q] else None
        line = (['/'.join(teams), int(g), int(z['gs'])] + [r1(z[x] / g) for x in ('mp', 'pts', 'trb', 'ast', 'stl', 'blk', 'tov')]
                + [pc('fg', 'fga'), pc('tp', 'tpa'), pc('ft', 'fta'), r1(z['pf'] / g), r1(z['pm'] / g)] + [r1(v) for v in adv])
        o['s'] = {year: line, **{k: v for k, v in o.get('s', {}).items() if k != year}}
        last = sorted(by_player[i], key=lambda r: (r['date'], r['g']), reverse=True)[:10]
        o['g'] = [[r['date'], r['t'], r['o'], int(r['home']), int(r['w']), r['ts'], r['os']]
                  + [int(r[x]) for x in ('mp', 'pts', 'trb', 'ast', 'stl', 'blk', 'tov', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'pm')] for r in last]
        done += 1
    need(done >= had * .9, f'Only {done} players have stats this season, down from {had}.')
    info['asOf'] = max(r['date'] for r in rows)
    j = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    path.write_text('{"asOf":' + j(info['asOf']) + ',"p":{\n' + ',\n'.join(j(k) + ':' + j(v) for k, v in info['p'].items()) + '\n}}\n', encoding='utf-8')
    ids_path.write_text('{\n' + ',\n'.join(f'{j(k)}: {j(v)}' for k, v in sorted(ids.items())) + '\n}\n', encoding='utf-8')
    print(f"Stats updated for {done} players through {info['asOf']}.")
    if unknown:
        print('No games found under these names, which is normal for players who have not played:', ', '.join(unknown))


def main():
    settings = json.loads((ROOT / 'settings.json').read_text(encoding='utf-8'))
    if not (settings['standings'] or settings['player_stats']):
        return print('Standings and player stats are switched off in settings.json.')
    rows = load_rows(settings, sys.argv[sys.argv.index('--file') + 1] if '--file' in sys.argv else None)
    if settings['standings']:
        update_standings(rows, settings)
    if settings['player_stats']:
        update_stats(rows, settings)


if __name__ == '__main__':
    try:
        main()
    except Stop as e:
        sys.exit(f'Stopped: {e} Nothing will be published.')

// Brings in salaries, payrolls, exceptions, trade restrictions, transactions and draft picks from JJNBA (jjnba.com),
// which are free to reuse with credit under CC BY 4.0.
//
// Run it from the site's folder:  node scripts/update-jjnba.mjs
// It reads six data files, checks them, and changes nothing if something looks wrong.
// To use files you already have:  node scripts/update-jjnba.mjs --from folder
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { syncPicks } from './picks.mjs';

class Stop extends Error {}
const need = (ok, message) => { if (!ok) throw new Stop(message) };

// ---------------------------------------------------------------- names
const plain = s => s.replace(/[’‘]/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = s => plain(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Spellings on JJNBA that differ from ours by more than accents and punctuation.
const SAME = { nicolasclaxton: 'nicclaxton', sviatoslavmykhailiuk: 'svimykhailiuk', emanuelsharpe: 'emanuelsharp', herbjones: 'herbertjones', yanghansen: 'hansenyang', ronaldholland: 'ronholland', pellelarson: 'pellelarsson', nahshonhyland: 'boneshyland' };
const key = s => { const k = plain(s).replace(/\(waived\)/, '').replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '').replace(/[^a-z]/g, ''); return SAME[k] || k };

// ---------------------------------------------------------------- contracts
const COLOR = { '#A2CA34': 'TO', '#FFFF00': 'PO', '#D99694': 'MO', '#358297': 'EST' };
// One season's cell in our format: 14.20, 14.20:PO, U or R.
function cell(p, i) {
  const v = p['s' + (26 + i)];
  if (typeof v == 'number') { const tag = !i ? '' : p.ng?.[i] ? 'NG' : COLOR[p.fills?.[i]] || ''; return (v / 1e6).toFixed(2) + (tag && ':' + tag) }
  const m = /^\s*([UR])FA\b/.exec(v || '');
  return m ? m[1] : '';
}
const isNum = c => /^\d/.test(c || '');
function contracts(J) {
  const rows = [];
  for (const [team, t] of Object.entries(J.teams)) {
    for (const p of t.players) if (p.status == 'Active') rows.push({ team, name: p.name, status: 'A', cells: [0, 1, 2, 3, 4].map(i => cell(p, i)), p });
    for (const p of t.dead_money || []) rows.push({ team, name: p.name, status: 'D', cells: [0, 1, 2, 3, 4].map(i => cell(p, i)), p });
  }
  return rows;
}

// ---------------------------------------------------------------- everything together
// J: JJNBA's files. S: our files, as text or parsed. Returns the new files, plus notes for a person to read.
function build(J, S) {
  const notes = [], out = {};
  const code = Object.fromEntries(S.teams.map(t => [t.name, t.team])), order = S.teams.map(t => t.team);
  code['Los Angeles Clippers'] ??= 'LAC';
  const ab = n => { need(code[n], `JJNBA lists a team this site doesn't know: "${n}".`); return code[n] };
  need(J.top_earners.seasons[0] == '2026-27', `JJNBA has moved on to ${J.top_earners.seasons[0]}. See "Moving to a new season" in GUIDE.md.`);
  need(Object.keys(J.teams).length == 30, `JJNBA lists ${Object.keys(J.teams).length} teams instead of 30.`);

  // ---- players.csv
  const raw = contracts(J), active = raw.filter(r => r.status == 'A');
  need(active.length >= 390 && active.length <= 480, `JJNBA lists ${active.length} active players, which looks wrong.`);
  for (const [n, t] of Object.entries(J.summary)) {
    const sum = active.filter(r => r.team == n).reduce((s, r) => s + (typeof r.p.s26 == 'number' ? r.p.s26 : 0), 0);
    need(Math.abs(sum - t.active[0]) < 5000, `${n}: salaries add up to $${(sum / 1e6).toFixed(2)}M, but JJNBA's total is $${(t.active[0] / 1e6).toFixed(2)}M.`);
  }
  const old = new Map(S.players.map(p => [p.status + key(p.player), p])), COLS = ['sal_26_27', 'sal_27_28', 'sal_28_29', 'sal_29_30', 'sal_30_31', 'sal_31_32'];
  const penalty = new Set(S.overrides.penalty.map(key)), rows = [];
  // A new spelling of someone we have: same team, same salaries, and the same first or last name.
  const theirs = new Set(raw.map(r => r.status + key(r.name))), words = n => plain(n).replace(/\(waived\)/, '').replace(/[^a-z ]/g, '').split(' ').filter(w => w.length > 2 && w != 'iii');
  const respelled = r => S.players.find(p => p.status == r.status && p.team == ab(r.team) && !theirs.has(p.status + key(p.player)) && r.cells.every((x, i) => !isNum(x) || parseFloat(x) == parseFloat(p[COLS[i]])) && words(p.player).some(w => words(r.name).some(v => v.slice(0, 4) == w.slice(0, 4))));
  for (const r of raw) if (!old.has(r.status + key(r.name))) { const p = respelled(r); if (p) { SAME[key(r.name)] = key(p.player); notes.push(`JJNBA spells ${p.player} as "${r.name}". Kept our spelling.`) } }
  for (const r of raw) {
    const k = key(r.name), was = old.get(r.status + k), c = [...r.cells, ''], last = c.reduce((a, x, i) => isNum(x) ? i : a, -1);
    if (r.status == 'D' && !isNum(c[0])) c[0] = '0.00';
    need(isNum(c[0]), `${r.name} has no 2026-27 salary on JJNBA.`);
    if (penalty.has(k) && r.status == 'A') for (let i = 1; i < 6; i++) c[i] = isNum(c[i]) ? c[i].split(':')[0] + ':LP' : '';
    else if (r.status == 'A') {
      // JJNBA stops at 2030-31, so 2031-32 is ours. It also leaves some labels blank for the summer a deal ends.
      if (last == 4) c[5] = was ? was.sal_31_32 : (/^([UR])FA/.exec(r.p.notes || '') || [])[1] || '';
      else if (!c[last + 1]) c[last + 1] = was && /^[UR]$/.test(was[COLS[last + 1]]) ? was[COLS[last + 1]] : 'U';
    }
    rows.push({ team: ab(r.team), player: was ? was.player : r.name.replace(/’/g, "'") + (r.status == 'D' ? ' (waived)' : ''), status: r.status, c, k, was, p: r.p });
  }
  rows.sort((a, b) => order.indexOf(a.team) - order.indexOf(b.team) || (a.status < b.status ? -1 : a.status > b.status ? 1 : 0));
  const nowA = new Map(rows.filter(r => r.status == 'A').map(r => [r.k, r])), oldA = S.players.filter(p => p.status == 'A');
  need(nowA.size == active.length, 'JJNBA lists the same active player twice.');
  const gone = oldA.filter(p => !nowA.has(key(p.player))), added = [...nowA.values()].filter(r => !r.was), moved = [...nowA.values()].filter(r => r.was && r.was.team != r.team);
  need(gone.length + added.length <= 60, `${gone.length} players would disappear and ${added.length} would be added, which looks wrong.`);
  for (const r of rows) need(!/,/.test(r.player), `${r.player} has a comma in his name.`);
  out['data/players.csv'] = ['team,player,status,' + COLS.join(','), ...rows.map(r => [r.team, r.player, r.status, ...r.c].join(','))].join('\n') + '\n';
  const changed = [...nowA.values()].filter(r => r.was && r.c.some((x, i) => x != r.was[COLS[i]]));
  for (const r of added) notes.push(`Added ${r.player} (${r.team}).`);
  for (const p of gone) notes.push(`Removed ${p.player} (${p.team}).`);
  for (const r of moved) notes.push(`Moved ${r.player} from ${r.was.team} to ${r.team}.`);
  for (const r of changed) notes.push(`New contract figures for ${r.player} (${r.team}).`);
  const site = n => nowA.get(key(n))?.player || n.replace(/’/g, "'");

  // ---- teams.csv
  const HC = { None: 0, '1st Apron': 1, '2nd Apron': 2 };
  out['data/teams.csv'] = ['team,name,tax_payroll,tax_bill,tax_room,apron_salary,hard_cap', ...S.teams.map(t => {
    const jn = Object.keys(J.teams).find(n => code[n] == t.team), a = J.teams[jn], b = J.summary[jn], m = (v, d) => String(+(v / 1e6).toFixed(d));
    need(a && b && HC[a.hard_cap] !== undefined, `${t.name}: JJNBA's payroll or hard cap is missing or in a new format.`);
    if (HC[a.hard_cap] != t.hard_cap) notes.push(`${t.name}: hard cap is now ${a.hard_cap}.`);
    return [t.team, t.name, (b.tax_total[0] / 1e6).toFixed(1), m(a.tax_bill, 1), (b.tax_room[0] / 1e6).toFixed(1), (b.apron_total[0] / 1e6).toFixed(3), HC[a.hard_cap]].join(',');
  })].join('\n') + '\n';

  // ---- trade.json
  const R = S.trade, keep = S.overrides, info = S.info.p, until = {}, alone = {}, veto = [], ntc = [], poison = [], kick = {};
  for (const r of nowA.values()) {
    const tr = r.p.tr || {}, agg = r.p.agg_until, n = r.player;
    if (agg) alone[n] = agg;
    // A date right beside the "can't be combined" date is that same rule: he can still be traded on his own.
    if (tr.until && !(agg && Math.abs(new Date(agg) - new Date(tr.until)) <= 2 * 864e5)) until[n] = tr.until;
    if (tr.veto) veto.push(n);
    if (tr.ntc) ntc.push(n);
    if ((tr.other || []).includes('Poison Pill')) poison.push(n);
    const I = info[slug(n)] ??= {};
    if (tr.kicker) {
      const pct = +(tr.kicker * 100).toFixed(2), yrs = r.p.yos ?? 0, max = yrs >= 10 ? 57.736 : yrs >= 7 ? 49.488 : 41.24;
      if (R.kick[n]) kick[n] = [pct, R.kick[n][1]];
      else if (I.k) I.k[0] = pct;
      else if (+r.c[0] >= max - .05) I.k = [pct, 'max'];
      else { kick[n] = [pct, max]; notes.push(`${n} has a new ${pct}% trade kicker. If it only starts with an extension, fix it in data/playerinfo.json.`) }
    } else if (!keep.kicker.some(x => key(x) == r.k)) delete I.k;
  }
  const here = o => Object.fromEntries(Object.entries(o).filter(([n]) => nowA.has(key(n))));
  const both = (a, b) => [...new Set([...a, ...b.filter(n => nowA.has(key(n)))])];
  const amt = (kinds, f = 'mle') => Object.fromEntries(J.exceptions.teams.filter(t => t[f]?.amount > 0 && (f == 'bae' || t.mle.kind == kinds)).map(t => [ab(t.team), +(t[f].amount / 1e6).toFixed(3)]));
  for (const t of J.exceptions.teams) need(!t.mle || ['Non-taxpayer Mid-Level', 'Taxpayer Mid-Level', 'Room Mid-Level'].includes(t.mle.kind), `JJNBA uses a new exception name, "${t.mle?.kind}".`);
  const tpe = {};
  for (const e of J.exceptions.tpes) {
    if (e.expired) continue;
    const t = ab(e.team), was = (R.tpe[t] || []).find(x => key(x.from) == key(e.from));
    if (!was) notes.push(`${t} has a new trade exception from ${e.from}. If it came from a sign-and-trade, add "st":1 to it in data/trade.json.`);
    (tpe[t] ??= []).push({ from: was ? was.from : e.from, amt: +(e.amount / 1e6).toFixed(6), exp: e.expires, ...(was?.st ? { st: 1 } : {}) });
  }
  const asOf = J.exceptions.as_of;
  need(/^20\d\d-\d\d-\d\d$/.test(asOf) && asOf >= R.asOf, `JJNBA's date (${asOf}) is older than what's already on the site (${R.asOf}).`);
  const T = { ...R, asOf, until: { ...here(keep.until), ...until }, alone, veto: both(veto, keep.veto), ntc, sheet: here(R.sheet), banned: R.banned.filter(n => nowA.has(key(n))), poison: both(poison, keep.poison), kick, tpe,
    mle: amt('Non-taxpayer Mid-Level'), bae: amt('', 'bae'), room: amt('Room Mid-Level'), tax: amt('Taxpayer Mid-Level') };
  out['data/trade.json'] = JSON.stringify(T, null, 1) + '\n';

  // ---- playerinfo.json: ages, positions and unlikely bonuses
  for (const o of Object.values(info)) delete o.i;
  for (const t of Object.values(J.teams)) for (const p of t.unlikely_incentives || []) {
    const r = nowA.get(key(p.name));
    if (!r) continue;
    const i = {};
    // A "bonus" equal to his salary is a slip in the source, so it's left out.
    [0, 1, 2, 3, 4].forEach(y => { const v = p['s' + (26 + y)]; if (typeof v == 'number' && v > 0 && v != r.p['s' + (26 + y)]) i[2026 + y] = +(v / 1e6).toFixed(v < 1e6 ? 3 : 1) });
    if (Object.keys(i).length) info[slug(r.player)].i = i;
  }
  const fixed = new Set(keep.age.map(key));
  for (const r of nowA.values()) {
    const I = info[slug(r.player)];
    if (!fixed.has(r.k)) { if (r.p.age) I.a = r.p.age; if (r.p.pos) I.p = r.p.pos }
    if (!r.was) { I.b ??= 2026; if (!I.d) notes.push(`${r.player} needs his draft details added in data/playerinfo.json.`) }
  }
  const j = x => JSON.stringify(x);
  out['data/playerinfo.json'] = '{"asOf":' + j(S.info.asOf) + ',"p":{\n' + Object.entries(info).map(([k, v]) => j(k) + ':' + j(v)).join(',\n') + '\n}}\n';

  // ---- freeagents.csv: move and remove players. Estimates stay ours.
  const FA = S.freeagents.filter(f => {
    const r = nowA.get(key(f.player)), stays = r && (penalty.has(r.k) || /^([UR]$|\d.*:(PO|TO|MO|NG)$)/.test(r.c[1]));
    if (!stays) { notes.push(`Took ${f.player} off the free agents list.`); return false }
    f.team = r.team; f.player = r.player; return true;
  });
  const listed = new Set(FA.map(f => key(f.player)));
  for (const r of nowA.values()) if (/^([UR]$|\d.*:(PO|TO|MO|NG)$)/.test(r.c[1]) && !listed.has(r.k) && !penalty.has(r.k) && (!r.was || r.was.sal_27_28 != r.c[1])) notes.push(`${r.player} (${r.team}) can be a free agent in 2027. Add him to data/freeagents.csv with a salary estimate.`);
  const FH = Object.keys(S.freeagents[0] || {});
  FA.sort((a, b) => order.indexOf(a.team) - order.indexOf(b.team));
  out['data/freeagents.csv'] = [FH.join(','), ...FA.map(f => FH.map(h => f[h]).join(','))].join('\n') + '\n';

  // ---- transactions.json: add what's missing
  const KIND = { Waive: 'waive', 'Two-Way': 'two', Signing: 'sign', 'Rest-of-Season': 'ros', '10-Day': 'ten', Claim: 'claim', Conversion: 'conv', Extension: 'ext', Resign: 're' };
  const near = (a, b) => Math.abs(new Date(a) - new Date(b)) <= 5 * 864e5, fresh = [], deals = [];
  for (const x of J.transactions) {
    if (x.type == 'Trade') {
      const from = ab(x.team), to = ab(x.other_team), k = key(x.player);
      if (S.transactions.some(o => o.k == 'trade' && near(o.d, x.date) && [...(o.s[to]?.p || []), ...(o.s[to]?.r || [])].some(n => key(n) == k))) continue;
      let g = deals.find(q => q.d == x.date && (q.s[from] || q.s[to]));
      if (!g) deals.push(g = { d: x.date, k: 'trade', s: {} });
      g.s[from] ??= {}; g.s[to] ??= {}; const got = g.s[to].p ??= [], nm = site(x.player);
      if (!got.includes(nm)) got.push(nm);
      continue;
    }
    let k = KIND[x.type];
    if (!k) { notes.push(`Skipped a transaction of a new kind, "${x.type}": ${x.player}, ${x.date}.`); continue }
    if (k == 'conv' && !/two-way/i.test(x.detail)) k = 'sign';
    const t = ab(x.team), pk = key(x.player);
    const alike = [['sign', 're', 'ros', 'ten'], ['re', 'ext']];
    if ([...S.transactions, ...fresh].some(o => o.k != 'trade' && o.t == t && key(o.p) == pk && near(o.d, x.date) && (o.k == k || alike.some(g => g.includes(o.k) && g.includes(k))))) continue;
    const o = { d: x.date, k, t, p: site(x.player) }, r = nowA.get(pk);
    if (r && ['sign', 're', 'ext'].includes(k)) {
      const n = r.c.map((c, i) => isNum(c) && (k != 'ext' || (r.was && !isNum(r.was[COLS[i]]))) ? parseFloat(c) : 0).filter(Boolean), tag = (r.c.filter(isNum).pop().split(':')[1] || '').toLowerCase();
      if (n.length) { o.y = n.length; o.a = +n.reduce((s, v) => s + v, 0).toFixed(1); if (['po', 'to', 'mo'].includes(tag)) o.n = tag }
    }
    if (k == 'claim') { const f = / from (.+)$/.exec(x.line || ''); o.f = f && code[f[1]] || f?.[1] || '' }
    fresh.push(o);
  }
  for (const g of deals) notes.push(`New trade on ${g.d} between ${Object.keys(g.s).join(', ')}. JJNBA lists only the players, so add any picks and cash in data/transactions.json.`);
  need(fresh.length + deals.length <= 80, `${fresh.length + deals.length} transactions are new, which looks wrong.`);
  const TX = [...deals, ...fresh, ...S.transactions].map((o, i) => [o, i]).sort((a, b) => b[0].d.localeCompare(a[0].d) || a[1] - b[1]).map(a => a[0]);
  out['data/transactions.json'] = '[\n' + TX.map(j).join(',\n') + '\n]\n';
  if (fresh.length) notes.push(`Added ${fresh.length} transaction${fresh.length > 1 ? 's' : ''}: ${fresh.slice(0, 8).map(o => `${o.p} (${o.t}, ${o.k})`).join(', ')}${fresh.length > 8 ? '...' : ''}.`);

  // ---- picks.json, and who gets each 2027 pick on the Draft page
  const pk = Object.fromEntries(Object.entries(J.draft).map(([n, l]) => [ab(n), l]));
  need(Object.keys(pk).length == 30 && Object.values(pk).flat().length > 250, `JJNBA lists only ${Object.values(pk).flat().length} picks, which looks wrong.`);
  const synced = syncPicks(pk, S.picks, S.picksSeen, S.picksMoved, S.acceptPicks);
  out['data/picks.json'] = '[\n' + synced.picks.map(j).join(',\n') + '\n]\n';
  out['data/picks-moved.json'] = JSON.stringify(synced.moved, null, 1) + '\n';
  out['scripts/jjnba-picks.json'] = JSON.stringify(synced.seen, null, 1) + '\n';
  notes.push(...synced.notes);

  // ---- the dates shown on the site
  const D = new Date(asOf + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }), date = '[A-Z][a-z]+ \\d+, \\d{4}';
  let page = S.page;
  for (const [a, b] of [['by Jeremiah Thomas, updated ', ', used under'], ['come from JJNBA, as of ', '\\.'], ['come from JJNBA, updated ', '\\.']]) {
    const re = new RegExp(`(${a})${date}(${b})`, 'g');
    need((page.match(re) || []).length == 1, `Could not find one of the JJNBA dates in index.html ("${a}...").`);
    page = page.replace(re, `$1${D}$2`);
  }
  out['index.html'] = page;
  return { out, notes, asOf };
}

// ---------------------------------------------------------------- reading and writing
const csv = text => { const [h, ...l] = text.trim().split(/\r?\n/).map(x => x.split(',')); return l.map(r => Object.fromEntries(h.map((k, i) => [k, r[i] ?? '']))) };
async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), text = f => readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n'), json = f => JSON.parse(text(f));
  if (!json('settings.json').jjnba) return console.log('The JJNBA update is switched off in settings.json.');
  const from = process.argv.includes('--from') && process.argv[process.argv.indexOf('--from') + 1], J = {};
  for (const f of ['teams', 'summary', 'top_earners', 'exceptions', 'transactions', 'draft']) {
    if (from) { J[f] = JSON.parse(readFileSync(path.join(from, f + '.json'), 'utf8')); continue }
    let r;
    try { r = await fetch(`https://jjnba.com/data/${f}.json`, { headers: { 'User-Agent': 'nba-cap-sheet daily update (' + (process.env.GITHUB_REPOSITORY ? 'https://github.com/' + process.env.GITHUB_REPOSITORY : 'personal copy') + ')' }, signal: AbortSignal.timeout(60000) }) } catch (e) { throw new Stop(`Could not reach JJNBA (${e.message}).`) }
    need(r.ok, `JJNBA answered with error ${r.status} for ${f}.json.${r.status == 403 || r.status == 429 ? ' It may be blocking automated visits, so ask its owner to allow this one.' : ''}`);
    try { J[f] = await r.json() } catch { throw new Stop(`JJNBA's ${f}.json isn't in the expected format.`) }
  }
  const S = { teams: csv(text('data/teams.csv')), players: csv(text('data/players.csv')), freeagents: csv(text('data/freeagents.csv')), trade: json('data/trade.json'), info: json('data/playerinfo.json'),
    transactions: json('data/transactions.json'), overrides: json('scripts/overrides.json'), picks: json('data/picks.json'), picksSeen: json('scripts/jjnba-picks.json'), picksMoved: json('data/picks-moved.json'), acceptPicks: json('settings.json').accept_all_picks, page: text('index.html') };
  const { out, notes, asOf } = build(J, S);
  for (const [f, t] of Object.entries(out)) writeFileSync(at(f), t);
  console.log(`JJNBA data updated through ${asOf}.`);
  for (const n of notes) console.log('- ' + n);
}
export { build, contracts, key };
if (process.argv[1] && path.resolve(process.argv[1]) == fileURLToPath(import.meta.url)) main().catch(e => {
  console.log(e instanceof Stop ? `Stopped: ${e.message} Nothing from JJNBA was changed.` : `Stopped: JJNBA's data wasn't in the expected format (${e.message}). Nothing from JJNBA was changed.`);
  process.exit(1);
});

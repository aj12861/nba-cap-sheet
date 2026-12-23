// Turns JJNBA's list of the picks each team holds into this site's picks: own, incoming and outgoing.
// A row is rebuilt only when JJNBA changes something about that pick. Until then it keeps our fuller wording.

const ABBR = '[A-Z]{3}', YEARS = [2027, 2028, 2029, 2030, 2031, 2032, 2033];
const tidy = s => s.replace(/\bPHO/g, 'PHX').replace(new RegExp(`\\b(${ABBR})(\\d)`, 'g'), '$1 $2').replace(/\s+/g, ' ').replace(/ ?\/ ?/g, '/').trim();
const names = (s, t) => new RegExp(`\\b${t}\\b`).test(s);

// draft: {ATL: [{year, round, desc, tradeable}]}. Collects what JJNBA says about one team's pick in one draft.
function facts(draft, team, year, round) {
  const at = t => (draft[t] || []).filter(p => +p.year == year && +p.round == round).map(p => ({ s: tidy(p.desc), frozen: /frozen/i.test(p.tradeable + p.desc) }));
  const held = Object.keys(draft).filter(t => t != team).sort().flatMap(t => at(t).filter(p => names(p.s, team)).map(p => ({ by: t, s: p.s })));
  // own: what it says about the team's own pick, swaps included. got: picks from other teams.
  const mine = at(team), isOwn = p => /\bOwn\b/.test(p.s) || names(p.s, team) || /^\(?\d+-\d+\)? only$/i.test(p.s);
  return { own: mine.filter(isOwn), got: mine.filter(p => !isOwn(p)), held };
}
// Three-letter fingerprints of those facts, so the next run can tell what changed: 14 for own picks, then 14 for picks received.
const hash = a => { let x = 5381; for (const c of a.join('\n')) x = (x * 33 ^ c.charCodeAt(0)) >>> 0; return (x % 46656).toString(36).padStart(3, '0') };
const ownPrint = f => hash([...f.own.map(p => p.s.toLowerCase() + (p.frozen ? '*' : '')).sort(), '|', ...f.held.map(p => p.by + ':' + p.s.toLowerCase())]);
const gotPrint = f => hash(f.got.map(p => p.s.toLowerCase()).sort());
const prints = (draft, team) => [ownPrint, gotPrint].map(h => [1, 2].map(r => YEARS.map(y => h(facts(draft, team, y, r))).join('')).join('')).join(' ');

// "5-30" from "Top-4 Protected": where a pick has to land to change hands (keep = false) or to be kept (keep = true).
function range(text, round, keep) {
  const low = round == 1 ? 1 : 31, high = round == 1 ? 30 : 60;
  let m = /top[- ]?(\d+)[- ]protected/i.exec(text), a, b;
  if (m) [a, b] = [low, +m[1]];
  else if (m = /(\d+)\s*-\s*(\d+)/.exec(text)) { [a, b] = [+m[1], +m[2]]; if (!/protected/i.test(text)) return a >= low && b <= high ? [a, b] : null }
  else return null;
  if (a < low || b > high || a > b) return null;
  if (keep) return [a, b];
  return a == low && b < high ? [b + 1, high] : b == high && a > low ? [low, a - 1] : null;
}
const plainText = t => /^(unprotected|swap)?$/i.test(t.trim());
const RANK = [[/^(second|2nd) favou?rable of /i, 2], [/^(third|3rd) favou?rable of /i, 3], [/^(least favou?rable|less favou?rable|lesser|less|worst|worse) of /i, -1], [/^(more favou?rable|most favou?rable|favou?rable|better|best) of /i, 1]];
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// Reads one entry. one: a single team's pick. many: a ranking of several. raw: anything more involved.
function read(s, team) {
  let m = new RegExp(`^(Own|${ABBR})\\s*(?:\\((.*?)\\)*)?$`).exec(s);
  if (m) return { kind: 'one', who: m[1] == 'Own' ? team : m[1], text: (m[2] || '').replace(/^\(/, '') };
  if (/^\(?\d+-\d+\)? only$/i.test(s)) return { kind: 'one', who: team, text: s };
  for (const [re, rank] of RANK) if (re.test(s)) {
    const items = s.replace(re, '').split('/').map(x => new RegExp(`^(Own|${ABBR})\\s*(?:\\(([^()]*)\\))?$`).exec(x));
    if (items.length > 1 && items.every(Boolean)) return { kind: 'many', rank, who: items.map(x => x[1] == 'Own' ? team : x[1]), text: items.map((x, i) => plainText(x[2] || '') ? '' : (i < items.length - 1 ? x[1] + ' ' : '') + x[2]).filter(Boolean).join(', ') };
  }
  return { kind: 'raw', text: s };
}
const words = t => ` (${t.replace(/top[- ]?(\d+)[- ]protected/ig, 'Top-$1 protected')})`;
// Protection on one team's pick is spelled out. On a ranking it stays in JJNBA's words, since it may cover only one of the teams.
function tail(e, round) {
  if (plainText(e.text)) return '';
  if (e.kind == 'many') return words(e.text);
  const r = range(e.text, round, false);
  return r ? `, if it lands ${r[0]}-${r[1]}` : words(e.text);
}
function phrase(e, team, round) {
  if (e.kind == 'one') return e.who + tail(e, round);
  if (e.kind == 'raw') return e.text.replace(/\bOwn\b/g, 'own');
  const n = e.who.length, word = e.rank == 1 ? (n == 2 ? 'Better' : 'Best') : e.rank == -1 || n == 2 ? (n == 2 ? 'Worse' : 'Worst') : e.rank == 2 ? 'Second-best' : 'Third-best';
  return `${word} of ${list([...e.who.filter(x => x == team).map(() => 'own'), ...e.who.filter(x => x != team)])}${tail(e, round)}`;
}

// Builds one row from the facts. old: the row it replaces. what: which half changed; the other half keeps our wording.
function row(old, f, what = { own: true, got: true }) {
  const { team, round } = old, r = { ...old, own: 'gone', note: '', incoming: [], outgoing: [] };
  const seen = f.own.map(p => ({ ...read(p.s, team), frozen: p.frozen })), first = seen.find(e => e.kind == 'one') || seen[0];
  if (first) {
    if (first.kind != 'one') { r.own = 'swap'; r.note = phrase(first, team, round) }
    else if (first.frozen) r.own = 'frozen';
    else {
      const k = plainText(first.text) ? null : range(first.text, round, true);
      r.own = k ? 'cond' : 'own';
      r.note = k ? `Keeps it only if ${k[0]}-${k[1]}` : plainText(first.text) ? '' : first.text[0].toUpperCase() + first.text.slice(1);
    }
  }
  const shared = x => /\b(own|same)\b/.test(x); // a second pick out of a swap with its own
  r.incoming = [...(what.own ? seen.filter(e => e != first).map(e => phrase(e, team, round)) : old.incoming.filter(shared)),
    ...(what.got ? f.got.map(p => phrase(read(p.s, team), team, round)) : old.incoming.filter(x => !shared(x)))];
  const out = f.held.map(h => ({ by: h.by, e: read(h.s, h.by) }));
  const direct = out.filter(o => o.e.kind == 'one' && o.e.who == team), same = o => direct.filter(x => x.e.text == o.e.text);
  for (const o of direct) {
    // Two teams listed for the same pick: JJNBA doesn't say which gets it when.
    if (same(o).length > 1) { if (same(o)[0] == o) r.outgoing.push(`To ${same(o).map(x => x.by).join(' or ')}${plainText(o.e.text) ? '' : words(o.e.text)}`) }
    else r.outgoing.push('To ' + o.by + tail(o.e, round));
  }
  // A pick in a swap between other teams: say who could end up with it.
  if (r.own == 'gone' && !r.outgoing.length) {
    const by = [...new Set(out.map(o => o.by))];
    if (by.length) r.outgoing.push('To ' + (by.length < 2 ? by[0] : by.slice(0, -1).join(', ') + ' or ' + by[by.length - 1]));
  }
  if (!what.own) { r.own = old.own; r.note = old.note; r.outgoing = old.outgoing }
  // Picks the NBA took away stay that way, whatever the list says.
  if (old.own == 'strip') { r.own = 'strip'; r.note = old.note; r.outgoing = [] }
  if (old.stripped) r.incoming = r.incoming.filter(x => !new RegExp(`\\b${x.slice(0, 3)}\\b`).test(old.stripped));
  return r;
}
// For the lottery page: who gets a 2027 pick, when that depends only on where it lands. Otherwise null.
function moves(row, f) {
  const [low, high] = row.round == 1 ? [1, 30] : [31, 60];
  const mine = f.own.map(p => read(p.s, row.team));
  if (mine.some(e => e.kind != 'one')) return null;
  const to = f.held.map(h => [h.by, read(h.s, h.by)]);
  if (to.some(([, e]) => e.kind != 'one')) return null;
  const rules = to.map(([by, e]) => plainText(e.text) ? [by, low, high] : range(e.text, row.round, false) && [by, ...range(e.text, row.round, false)]);
  const overlap = rules.some((a, i) => a && rules.some((b, k) => b && k > i && a[1] <= b[2] && b[1] <= a[2]));
  return rules.every(Boolean) && !overlap && (rules.length || mine.length) ? rules : null;
}

// picks: our rows. seen: fingerprints from the last run. Returns the new rows, fingerprints and notes.
function syncPicks(draft, picks, seen, moved, acceptAll) {
  const teams = Object.keys(draft), now = Object.fromEntries(teams.map(t => [t, prints(draft, t)])), changed = [], notes = [];
  const at = (t, y, r) => ((r - 1) * YEARS.length + YEARS.indexOf(y)) * 3;
  const out = picks.map(p => {
    const i = at(p.team, +p.year, +p.round);
    if (!YEARS.includes(+p.year) || !seen[p.team]) return p;
    const differs = half => now[p.team].split(' ')[half].slice(i, i + 3) != seen[p.team].split(' ')[half].slice(i, i + 3), what = { own: differs(0), got: differs(1) };
    if (!what.own && !what.got) return p;
    const f = facts(draft, p.team, +p.year, +p.round), n = row(p, f, what);
    changed.push([p, n, f, what]);
    return n;
  });
  if (changed.length > 150 && !acceptAll) return { picks, seen, moved, notes: [`JJNBA changed ${changed.length} picks at once, which may be a new format, so none were applied. If the changes are real, add "accept_all_picks": true to settings.json for one run.`] };
  const mv = { 1: { ...moved[1] }, 2: { ...moved[2] } }, said = {};
  for (const [p, n, f, what] of changed) {
    if (JSON.stringify(p) != JSON.stringify(n)) (said[p.team] ??= []).push(`${p.year} ${p.round == 1 ? 'first' : 'second'}`);
    if (+p.year != 2027 || !what.own) continue;
    const m = moves(n, f);
    if (m) mv[p.round][p.team] = m;
    else { delete mv[p.round][p.team]; notes.push(`${p.team}'s 2027 ${p.round == 1 ? 'first' : 'second'} changed in a way the lottery page can't follow by itself. Check it in js/lottery-rules.js, in the part called owners.`) }
  }
  for (const t in said) notes.push(`Updated picks for ${t}: ${said[t].join(', ')}.`);
  return { picks: out, seen: now, moved: mv, notes };
}
export { syncPicks, prints, facts, row, moves, tidy };

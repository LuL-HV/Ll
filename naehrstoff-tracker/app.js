{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Nährstoffe: [Name, Einheit, Standardziel pro Tag]. Die Reihenfolge entspricht den Zahlenlisten in data/*.json.
// Ziele: EU-Verordnung 1169/2011, Anhang XIII; Ballaststoffe 30 g nach DGE; Omega-3 ohne EU-Wert.
const N = [['Kalorien', 'kcal', 2000], ['Eiweiß', 'g', 50], ['Fett', 'g', 70], ['Gesättigt', 'g', 20], ['Kohlenhydrate', 'g', 260], ['Zucker', 'g', 90], ['Ballaststoffe', 'g', 30], ['Salz', 'g', 6],
  ['Vitamin A', 'µg', 800], ['Vitamin D', 'µg', 5], ['Vitamin E', 'mg', 12], ['Vitamin K', 'µg', 75], ['Vitamin C', 'mg', 80], ['Vitamin B1', 'mg', 1.1], ['Vitamin B2', 'mg', 1.4], ['Niacin (B3)', 'mg', 16], ['Pantothensäure (B5)', 'mg', 6], ['Vitamin B6', 'mg', 1.4], ['Biotin (B7)', 'µg', 50], ['Folat (B9)', 'µg', 200], ['Vitamin B12', 'µg', 2.5],
  ['Kalium', 'mg', 2000], ['Calcium', 'mg', 800], ['Magnesium', 'mg', 375], ['Phosphor', 'mg', 700], ['Eisen', 'mg', 14], ['Zink', 'mg', 10], ['Jod', 'µg', 150], ['Omega-3', 'g', null]];
const MEALS = ['Frühstück', 'Mittagessen', 'Abendessen', 'Snacks'], SHARDS = 100, RARE = 70, S = Store.state;
const goal = i => S.goals[i] || N[i][2];
const fmt = (x, i) => x == null ? '–' : x.toLocaleString('de-DE', {maximumFractionDigits: i === 0 || x >= 100 ? 0 : x >= 10 ? 1 : 2});
const num = s => { const t = String(s).trim().replace(/\s/g, ''); const x = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return t && Number.isFinite(x) && x >= 0 ? x : null };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }, shift = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d) };
const today = () => iso(new Date()), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const say = t => { $('msg').textContent = t };
let day = today(), live = true, cur = null; // live: Ansicht folgt dem heutigen Tag

// ---- Summen ----
const list = d => Object.entries(S.days[d] || {}).sort((a, b) => a[1].t - b[1].t);
const part = (e, i) => e.v[i] == null ? null : e.v[i] * e.g / 100;
function sums(d) {
  const L = list(d);
  return N.map((_, i) => { let s = 0, miss = 0; for (const [, e] of L) { const x = part(e, i); x == null ? miss++ : s += x } return {s, miss, n: L.length} });
}

// ---- Anzeige ----
const arc = (r, a, b) => { const p = t => `${(170 + r * Math.sin(t * 2 * Math.PI)).toFixed(2)} ${(118 - r * Math.cos(t * 2 * Math.PI)).toFixed(2)}`; b = Math.min(b, a + .9999); return `M${p(a)}A${r} ${r} 0 ${b - a > .5 ? 1 : 0} 1 ${p(b)}` };
function plate(T) {
  const k = T[0].s, g = goal(0), e = [[T[1].s * 4, '#c8321f'], [T[4].s * 4, '#f0a51e'], [T[2].s * 9, '#5d8f41']], sum = e.reduce((s, x) => s + x[0], 0); let a = 0, o = '';
  if (sum > 0) for (const [x, c] of e) { const b = a + x / sum; if (b - a > .004) o += `<path d="${arc(73, a, b)}" fill="none" stroke="${c}" stroke-width="24"/>`; a = b }
  const left = Math.round(g - k);
  $('plate').innerHTML = `<g fill="var(--ink)"><path d="M22 44h4v44h5V44h4v44h5V44h4v52q0 12-8 14v82q0 6-4 6t-4-6V110q-8-2-8-14z"/><path d="M304 44q16 12 16 60v18h-9v70q0 6-4 6t-4-6V44z"/></g>
<circle cx="170" cy="118" r="112" fill="#fff"/><circle cx="170" cy="118" r="102" fill="none" stroke="#efe4cf" stroke-width="10"/>${k > 0 ? `<path d="${arc(102, 0, Math.min(1, k / g))}" fill="none" stroke="#2b1a10" stroke-width="10" stroke-linecap="round"/>` : ''}
<circle cx="170" cy="118" r="85" fill="#faf5ea"/>${o}<circle cx="170" cy="118" r="61" fill="#fff"/>
<text x="170" y="117" font-size="36" font-weight="800">${fmt(k, 0)}</text><text x="170" y="136" font-size="14">von ${fmt(g, 0)} kcal</text><text x="170" y="154" font-size="13" font-weight="600">${left >= 0 ? 'noch ' + fmt(left, 0) : fmt(-left, 0) + ' drüber'}</text>`;
  $('plate').setAttribute('aria-label', `${fmt(k, 0)} von ${fmt(g, 0)} Kilokalorien`);
}
const bar = (x, g, k) => `<div class="bar"${k ? ` style="--k:var(--${k})"` : ''}><i style="width:${g ? Math.min(100, x / g * 100) : 0}%"></i></div>`;
const least = t => t.miss && t.miss < t.n ? 'mind. ' : '';
const val = (t, i) => t.n && t.miss === t.n ? 'keine Angabe' : least(t) + fmt(t.s, i) + ' ' + N[i][1];
let drawn = '';
function render() {
  if (live) day = today();
  Store.need(shift(day, -6));
  const T = sums(day), L = list(day), D = at(day), diff = Math.round((D - at(today())) / 864e5);
  $('day').textContent = diff === 0 ? 'Heute' : diff === -1 ? 'Gestern' : diff === 1 ? 'Morgen' : D.toLocaleDateString('de-DE', {weekday: 'short', day: 'numeric', month: 'short'});
  plate(T);
  $('mac').innerHTML = [[1, 'p'], [4, 'c'], [2, 'f']].map(([i, k]) => `<div>${N[i][0]}<b>${fmt(T[i].s, i)} g</b><span class="soft">von ${fmt(goal(i), i)}</span>${bar(T[i].s, goal(i), k)}</div>`).join('');
  $('sub').innerHTML = [3, 5, 6, 7].map(i => `<div>${N[i][0]}<b>${T[i].n && T[i].miss === T[i].n ? '–' : fmt(T[i].s, i) + ' g'}</b><span class="soft">${i === 6 ? 'Ziel' : 'max.'} ${fmt(goal(i), i)}</span></div>`).join('');
  $('state').textContent = S.mode === 'wait' && !S.note ? 'Tagebuch wird geladen …' : S.note || (L.length ? '' : 'Noch nichts eingetragen. Scanne einen Barcode oder suche nach einem Lebensmittel.');
  $('state').hidden = !$('state').textContent;
  $('log').innerHTML = MEALS.map((m, k) => { const E = L.filter(([, e]) => e.m === k); return E.length ? `<div class="meal"><span>${m}</span><span>${fmt(E.reduce((s, [, e]) => s + (part(e, 0) || 0), 0), 0)} kcal</span></div><ul class="list">${E.map(([id, e]) => `<li><button data-e="${esc(id)}"><span>${esc(e.name)}<small>${fmt(e.g)} ${e.ml ? 'ml' : 'g'}${e.brand ? ', ' + esc(e.brand) : ''}</small></span><b>${fmt(part(e, 0), 0)} kcal</b></button><button class="del" data-x="${esc(id)}" aria-label="${esc(e.name)} löschen">×</button></li>`).join('')}</ul>` : '' }).join('');
  const none = L.filter(([, e]) => e.v.slice(8, 28).every(x => x == null)).length;
  $('cover').textContent = !L.length ? 'Sobald du etwas einträgst, siehst du hier, wie gut dein Tag abgedeckt ist.' : none ? `${none === L.length ? 'Kein Eintrag' : `${none} von ${L.length} Einträgen`} ${none === L.length ? 'hat' : none === 1 ? 'hat keine' : 'haben keine'} Angaben zu Vitaminen und Mineralstoffen. Auf Packungen stehen sie meist nicht. Die Werte sind deshalb Mindestwerte.` : 'Tippe auf einen Nährstoff, um zu sehen, woher er kommt.';
  const open = [...document.querySelectorAll('#mic details[open]')].map(d => d.dataset.i);
  $('mic').innerHTML = N.slice(8).map((n, j) => { const i = j + 8, t = T[i], g = goal(i), src = L.map(([, e]) => [e.name, part(e, i)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
    return `<details data-i="${i}"${open.includes(String(i)) ? ' open' : ''}><summary><div><span>${n[0]}</span><b>${t.n && t.miss === t.n || !g ? val(t, i) : `${least(t)}${Math.round(t.s / g * 100)} %`}</b></div>${bar(t.s, g, t.s >= g ? 'f' : 'c')}</summary><p class="soft">${val(t, i)}${g ? ` von ${fmt(g, i)} ${n[1]}` : ', kein EU-Referenzwert'}${src.length ? '. ' + src.map(x => `${esc(x[0])}: ${fmt(x[1], i)} ${n[1]}`).join('; ') : ''}</p></details>` }).join('');
  // Woche: die 7 Tage bis zum gewählten Tag
  const W = [6, 5, 4, 3, 2, 1, 0].map(n => shift(day, -n)), K = W.map(d => sums(d)[0].s), top = Math.max(goal(0), ...K), used = K.filter(x => x > 0);
  $('avg').textContent = used.length ? `Im Schnitt ${fmt(used.reduce((a, b) => a + b, 0) / used.length, 0)} kcal an ${used.length} ${used.length === 1 ? 'Tag' : 'Tagen'} mit Einträgen` : 'Noch keine Einträge in diesen 7 Tagen';
  $('week').innerHTML = W.map((d, k) => `<button data-d="${d}" aria-pressed="${d === day}"><i style="--h:${K[k] / top * 100}%"></i><span>${at(d).toLocaleDateString('de-DE', {weekday: 'short'})}<small>${K[k] ? fmt(K[k], 0) : '–'}</small></span></button>`).join('');
  if (!$('goals').contains(document.activeElement)) { const h = N.map((n, i) => `<div><label class="t" for="z${i}">${n[0]} (${n[1]})</label><input id="z${i}" data-i="${i}" inputmode="decimal" autocomplete="off" value="${goal(i) ? String(goal(i)).replace('.', ',') : ''}"></div>`).join(''); if (h !== drawn) $('goals').innerHTML = drawn = h }
  if (!$('q').value) results();
}
const go = d => { day = d; live = d === today(); render() };
$('prevd').onclick = () => go(shift(day, -1)); $('nextd').onclick = () => go(shift(day, 1)); $('day').onclick = () => go(today());
$('week').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.d) };
$('goals').onchange = async e => { const i = +e.target.dataset.i, x = num(e.target.value); if (!Store.ready) return; await Store.goals({[i]: x && x !== N[i][2] ? x : null}); drawn = ''; render() };
$('greset').onclick = () => { if (Store.ready) { drawn = ''; Store.goals(Object.fromEntries(N.map((_, i) => [i, null]))) } };

// ---- Daten ----
const cache = {};
const load = p => cache[p] ??= fetch(`data/${p}.json`).then(r => { if (!r.ok) throw 0; return r.json() }).catch(e => { delete cache[p]; throw e });
const key = c => c.replace(/^0+/, '');
const fromRow = r => ({id: r[0], name: r[1] || 'Produkt ohne Namen', brand: r[2], ml: r[3], pack: r[4], serv: r[5], v: [...r[6], ...Array.from({length: 21}, (_, i) => r[7]?.[i + 8] ?? null)], src: 'off'});
const BASE = {bls: 'Grundlebensmittel, Durchschnittswerte aus dem BLS', ch: 'Grundlebensmittel, Schweizer Nährwertdatenbank'};
const fromBase = (r, src) => ({id: r[0], name: r[1], brand: '', ml: 0, pack: 0, serv: 0, v: r[2], src});
async function rare(k) { // Zeile: Barcode|Name|Marke|ml|Portion|8 Hauptnährwerte
  const p = 'e' + Number(k) % RARE, T = await (cache[p] ??= fetch(`data/${p}.csv`).then(r => { if (!r.ok) throw 0; return r.text() }).catch(e => { delete cache[p]; throw e }));
  const i = ('\n' + T).indexOf('\n' + k + '|'); if (i < 0) return null;
  const f = T.slice(i, T.indexOf('\n', i)).split('|');
  return [f[0], f[1], f[2], +f[3], 0, +f[4], f.slice(5).map(x => x === '' ? null : +x)];
}
let job = 0;
async function lookup(code) {
  const my = ++job, k = key(code);
  if (S.foods[k]) { say(''); return sheet({...S.foods[k], id: k}) }
  say('Produkt wird gesucht …');
  try {
    // q: häufige und deutschsprachige Produkte, e: seltene aus dem Rest Europas (erst laden, wenn q nichts hat)
    const pick = f => load(f).then(L => L.find(r => r[0] === k));
    let r = await pick('q' + Number(k) % SHARDS); if (my !== job) return;
    if (!r) { say('Suche in den seltenen Produkten …'); r = await rare(k); if (my !== job) return }
    if (r) { const z = await load('zub').catch(() => []); if (my !== job) return; say(''); const f = fromRow(r); if (z.includes(k)) f.zub = 1; return sheet(f) }
    say('Dieses Produkt fehlt in der Datenbank. Leg es an, dann kennt die App es beim nächsten Mal.');
    sheet({id: k, name: '', brand: '', ml: 0, pack: 0, serv: 0, v: N.map(() => null), src: 'own'}, {manual: true});
  } catch { if (my === job) say('Die Produktdaten ließen sich nicht laden. Prüfe deine Verbindung.') }
}
const scan = Scan(lookup, say);

// ---- Suche ----
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9%]+/g, ' ').trim();
const ALIAS = {ei: 'huhnerei', eier: 'huhnerei', ruhrei: 'ruhrei', nudeln: 'teigwaren', pasta: 'teigwaren', quark: 'speisequark', mohren: 'karotte', mohre: 'karotte', orangensaft: 'orange fruchtsaft', putenbrust: 'pute brust'};
let index = null, hits = [];
const mk = (kind, r, name, brand, i) => { const n = norm(name); return {kind, r, name, brand, n, all: ' ' + n + ' ' + norm(brand || ''), tight: n.replace(/ /g, ''), i} };
async function getIndex() {
  if (index) return index;
  const [b, c, t] = await Promise.all([load('bls'), load('ch').catch(() => []), load('top').catch(() => [])]);
  return index = [...b.map(r => mk('bls', r, r[1], '', 0)), ...c.map(r => mk('ch', r, r[1], r[3], 0)), ...t.map((r, i) => mk('off', r, r[1], r[2], i))];
}
// Seltenere Produkte liegen nach den ersten vier Buchstaben jedes Wortes sortiert in w0..w55 (Zuordnung wie in off.py)
const words = {};
async function getMore(q) {
  const t = q.split(' ').filter(t => t.length > 2).sort((a, b) => b.length - a.length)[0]?.slice(0, 4); if (!t) return [];
  if (words[t]) return words[t];
  let n = 0; for (const c of t) n = (n * 31 + c.charCodeAt(0)) % 1000003;
  const rows = (await load('w' + n % 56)).find(x => x[0] === t)?.[1] || [], top = new Set(index.map(x => x.r[0]));
  return words[t] = rows.map((r, i) => mk('off', r, r[1], r[2], 12000 + i)).filter(x => !top.has(x.r[0]));
}
function rank(x, q, toks) {
  const tq = q.replace(/ /g, ''); let s;
  if (x.n === q) s = 0; else if (x.n.startsWith(q + ' ')) s = 1; else if (x.tight.startsWith(tq)) s = x.tight === tq ? .5 : 2;
  else if (toks.every(t => x.all.includes(' ' + t))) s = 3; else if (toks.every(t => x.all.includes(t))) s = 5; else return null;
  if (x.kind !== 'off') { if (/ roh$| pasteurisiert$/.test(x.n)) s -= .6; if (/getrocknet|pulver|gesusst|sauglinge|beikost|trockenprodukt/.test(x.n)) s += 1.5; if (x.kind === 'ch') s += .3 } else s += .6 + Math.min(1.6, x.i / 15000);
  return s + x.n.length * .015;
}
function find(I, raw) {
  const seen = new Map();
  for (const q of new Set([raw, ALIAS[raw], raw.length > 4 && raw.replace(/e?n$/, ''), raw.length > 5 && raw.replace(/n$/, '')].filter(Boolean))) {
    const toks = q.split(' ');
    for (const x of I) { let s = rank(x, q, toks); if (s == null) continue; if (q === ALIAS[raw]) s -= 1; if (!(seen.get(x) <= s)) seen.set(x, s) }
  }
  const by = (a, b) => a[1] - b[1], same = {}; // gleichnamige Produkte nach hinten rücken, damit die Liste abwechslungsreich bleibt
  return [...seen].sort(by).slice(0, 400).map(([x, s]) => [x, s + (x.kind === 'off' ? (same[x.tight] = (same[x.tight] ?? -1) + 1) * .7 : 0)]).sort(by).slice(0, 30).map(x => x[0]);
}
function recent() { // zuletzt gegessene Lebensmittel, jedes einmal
  const m = new Map(); Object.keys(S.days).sort().reverse().forEach(d => list(d).reverse().forEach(([, e]) => { if (!m.has(e.id)) m.set(e.id, e) }));
  Object.entries(S.foods).forEach(([id, f]) => { if (!m.has(id)) m.set(id, {...f, id}) }); return [...m.values()];
}
let turn = 0;
async function results() {
  const raw = $('q').value.trim(), q = norm(raw), my = ++turn;
  if (/^[\d\s]{8,}$/.test(raw)) { hits = []; $('res').innerHTML = '<li><button data-code><span>Barcode nachschlagen</span></button></li>'; return }
  const mine = recent().filter(e => !q || q.split(' ').every(t => norm(e.name + ' ' + e.brand).includes(t))).slice(0, q ? 5 : 6);
  let more = [];
  if (q.length > 1) {
    try { if (!index) $('res').innerHTML = '<li><p class="soft" style="padding:10px 0">Lebensmittel werden geladen …</p></li>'; const I = await getIndex(); if (my !== turn) return; const ids = new Set(mine.map(e => e.id)), pick = L => find(L, q).filter(x => !ids.has(x.r[0]));
      more = pick(I); draw(mine, more); const W = await getMore(q).catch(() => []); if (my !== turn) return; if (W.length) more = pick([...I, ...W]) }
    catch { if (my === turn) $('res').innerHTML = '<li><p style="padding:10px 0">Die Liste ließ sich nicht laden. Prüfe deine Verbindung.</p></li>'; return }
  }
  draw(mine, more, true);
}
function draw(mine, more, done) {
  const q = $('q').value.trim();
  hits = [...mine.map(e => ({mine: e})), ...more];
  $('res').innerHTML = hits.map((h, i) => { const e = h.mine; return `<li><button data-h="${i}"><span>${esc(e ? e.name : h.name || 'Produkt ohne Namen')}<small>${e ? 'Zuletzt ' + (e.g ? fmt(e.g) + (e.ml ? ' ml' : ' g') : 'angelegt') : h.kind !== 'off' ? 'Grundlebensmittel' : esc(h.brand || 'Produkt')}</small></span><b class="soft">${fmt(e ? e.v[0] : h.kind === 'off' ? h.r[3] : h.r[2][0], 0)} kcal/100</b></button></li>`}).join('') || (q.length > 1 && !done ? '<li><p class="soft" style="padding:10px 0">Suche weiter …</p></li>' : q.length > 1 ? '<li><p style="padding:10px 0">Nichts gefunden. Scanne den Barcode oder leg es selbst an.</p></li>' : '');
}
let wait = 0; $('q').oninput = () => { clearTimeout(wait); wait = setTimeout(results, 160) };
const typed = () => { const c = $('q').value.replace(/\D/g, ''); if (!scan.valid(c)) return say('Diese Nummer stimmt nicht. Prüfe alle Ziffern unter dem Barcode.'); scan.halt(); lookup(c) };
$('q').onkeydown = e => { if (e.key === 'Enter' && /^[\d\s]{8,}$/.test($('q').value.trim())) typed() };
$('res').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('code' in b.dataset) return typed(); const h = hits[b.dataset.h]; scan.halt(); if (h.mine) { const {t, m, g, ...f} = h.mine; sheet(f, {g}) } else h.kind !== 'off' ? sheet(fromBase(h.r, h.kind)) : lookup(h.r[0]) };

// ---- Eintrag ----
$('m').innerHTML = MEALS.map((m, i) => `<option value="${i}">${m}</option>`).join('');
$('vals').innerHTML = N.slice(0, 8).map((n, i) => `<div><label class="t" for="v${i}">${n[0]} (${n[1]})</label><input id="v${i}" inputmode="decimal" autocomplete="off"></div>`).join('');
const mealNow = () => { const h = new Date().getHours(); return h >= 4 && h < 11 ? 0 : h >= 11 && h < 15 ? 1 : h >= 17 && h < 22 ? 2 : 3 };
const de = x => x == null ? '' : String(x).replace('.', ',');
function sheet(food, o = {}) {
  cur = {food, edit: o.edit || null, manual: !!o.manual, date: o.date || day};
  $('g').value = de(o.g || food.serv || (food.src === 'own' ? '' : 100)); $('m').value = o.m ?? mealNow();
  $('mn').value = o.name ?? food.name; for (let i = 0; i < 8; i++) $('v' + i).value = o.vals ? o.vals[i] : de(food.v[i]);
  $('mh').textContent = ''; layout(); if (!$('dlg').open) $('dlg').showModal();
  if (matchMedia('(pointer:fine)').matches) (cur.manual ? $('mn') : $('g')).select();
}
function layout() {
  const {food: f, manual, edit} = cur, u = f.ml ? 'ml' : 'g';
  $('dn').textContent = manual ? (f.name ? 'Nährwerte korrigieren' : 'Lebensmittel anlegen') : f.name;
  $('db').textContent = manual ? (/^\d+$/.test(f.id) ? 'Barcode ' + f.id : '') : BASE[f.src] ? BASE[f.src] : [f.brand, f.src === 'own' ? 'von dir angelegt' : '', f.zub ? 'Werte gelten für das zubereitete Produkt, nicht für das trockene' : ''].filter(Boolean).join(', ');
  $('man').hidden = !manual; $('edit').hidden = manual || !!BASE[f.src]; $('gl').textContent = manual ? 'Gegessene Menge in g oder ml' : 'Menge in ' + u; $('save').textContent = edit ? 'Änderung speichern' : 'Eintragen';
  const c = new Map(); if (f.serv) c.set(f.serv, 'Portion'); if (f.pack) { c.set(f.pack, 'Ganze Packung'); if (f.pack <= 1200) c.set(f.pack / 2, 'Halbe Packung') }
  for (const x of [50, 100, 150, 200]) if (!c.has(x)) c.set(x, '');
  $('chips').innerHTML = [...c].map(([g, t]) => `<button type="button" data-g="${g}">${t ? t + ', ' : ''}${fmt(g)} ${u}</button>`).join('');
  preview();
}
const values = () => cur.manual ? [...Array.from({length: 8}, (_, i) => num($('v' + i).value)), ...cur.food.v.slice(8)] : cur.food.v;
function preview() {
  const v = values(), g = num($('g').value) || 0;
  $('prev').innerHTML = [[0, 'kcal'], [1, 'Eiweiß'], [4, 'Kohlenh.'], [2, 'Fett']].map(([i, t]) => `<div>${t}<b>${v[i] == null ? '–' : fmt(v[i] * g / 100, i)}</b></div>`).join('');
  const est = (v[1] ?? 0) * 4 + (v[2] ?? 0) * 9 + (v[4] ?? 0) * 4 + (v[6] ?? 0) * 2, full = v[0] != null && v[1] != null && v[2] != null && v[4] != null;
  $('warn').textContent = BASE[cur.food.src] ? '' : full && Math.abs(est - v[0]) > Math.max(40, v[0] * .3) ? 'Kalorien und Nährwerte passen nicht zusammen. Bei Alkohol oder Süßungsmitteln ist das normal, sonst bitte mit der Packung vergleichen.' : !cur.manual && !full ? 'Bei diesem Produkt fehlen Angaben. Du kannst sie von der Packung ergänzen.' : '';
}
$('chips').onclick = e => { const b = e.target.closest('button'); if (b) { $('g').value = de(+b.dataset.g); preview() } };
$('f').oninput = preview; $('cancel').onclick = () => $('dlg').close();
$('dlg').onclick = e => { if (e.target === $('dlg')) $('dlg').close() };
$('edit').onclick = () => { cur.manual = true; layout() };
$('own').onclick = () => { scan.halt(); sheet({id: 'eigen-' + uid(), name: $('q').value.trim(), brand: '', ml: 0, pack: 0, serv: 0, v: N.map(() => null), src: 'own'}, {manual: true}) };
$('f').onsubmit = async e => {
  e.preventDefault(); const warn = t => { $('warn').textContent = t };
  const g = num($('g').value), v = values(); let f = cur.food;
  if (cur.manual) {
    if (!$('mn').value.trim()) { warn('Bitte gib einen Namen ein.'); return $('mn').focus() }
    if (v[0] == null) { warn('Bitte trag mindestens die Kalorien pro 100 g ein.'); return $('v0').focus() }
    if (v[0] > 930 || v.slice(1, 8).some(x => x > 100)) return warn('Das kann nicht stimmen: höchstens 930 kcal und 100 g je Nährwert pro 100 g.');
    f = {...f, name: $('mn').value.trim().slice(0, 90), v, src: 'own'};
  }
  if (!g || g > 5000) { warn('Bitte gib eine Menge zwischen 1 und 5.000 ein.'); return $('g').focus() }
  if (!Store.ready) return warn('Das Tagebuch ist noch nicht geladen. Versuch es gleich noch einmal.');
  const {date, edit, manual} = cur, old = edit && S.days[date]?.[edit];
  $('save').disabled = true;
  if (manual) { const {id, ...body} = f; if (!await Store.food(id, body)) { $('save').disabled = false; return warn(S.note) } }
  const ok = await Store.entry(date, edit || uid(), {id: f.id, name: f.name, brand: f.brand, ml: f.ml, pack: f.pack, serv: f.serv, src: f.src, zub: f.zub || 0, v: f.v, g, m: +$('m').value, t: old?.t || Date.now()});
  $('save').disabled = false; if (!ok) return warn(S.note);
  $('dlg').close(); $('q').value = ''; say(edit ? '' : `${f.name} ist eingetragen.`); render();
};
$('log').onclick = async e => {
  const b = e.target.closest('button'); if (!b || !Store.ready) return; const id = b.dataset.e || b.dataset.x, d = day, x = S.days[d]?.[id]; if (!x) return;
  if (b.dataset.e) { const {t, m, g, ...f} = x; return sheet(f, {g, m, edit: id}) }
  if (await Store.entry(d, id, null)) toast(`${x.name} gelöscht`, () => Store.entry(d, id, x));
};
let tt = 0; function toast(t, undo) { const o = $('toast'); o.firstElementChild.textContent = t; o.hidden = false; o.lastElementChild.onclick = () => { o.hidden = true; undo() }; clearTimeout(tt); tt = setTimeout(() => { o.hidden = true }, 7000) }

// ---- Nährwerttabelle per Foto (Claude liest ab) ----
(async () => {
  const sample = await window.claude?.use?.('sample'); if (!sample) return;
  try { if (!(await sample.limits()).images) return } catch { return }
  $('readbtn').hidden = false;
  $('read').onchange = async e => {
    const file = e.target.files[0], mine = cur; e.target.value = ''; if (!file) return;
    const h = $('mh'); h.textContent = 'Claude liest die Tabelle …'; $('read').disabled = true;
    try {
      const p = await scan.picture(file), k = Math.min(1, 1800 / Math.max(p.naturalWidth, p.naturalHeight)), c = document.createElement('canvas');
      c.width = p.naturalWidth * k; c.height = p.naturalHeight * k; c.getContext('2d').drawImage(p, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9));
      const r = await sample.json('Auf dem Foto ist die Nährwerttabelle eines Lebensmittels. Lies nur die Spalte pro 100 g oder pro 100 ml ab, nicht die pro Portion. Antworte nur mit JSON: {"name": Produktname oder null, "werte": [kcal, Eiweiß g, Fett g, gesättigte Fettsäuren g, Kohlenhydrate g, Zucker g, Ballaststoffe g, Salz g]}. Zahlen mit Punkt. Setze null für alles, was fehlt oder nicht lesbar ist, und rate nichts. Ist keine Tabelle zu sehen: {"werte": null}', {images: [blob], cache: false});
      if (cur !== mine) return;
      if (!Array.isArray(r?.werte)) h.textContent = 'Keine Nährwerttabelle erkannt. Versuch es näher und schärfer.';
      else { r.werte.slice(0, 8).forEach((x, i) => { if (typeof x === 'number' && x >= 0) $('v' + i).value = de(x) }); if (r.name && !$('mn').value) $('mn').value = String(r.name).slice(0, 90); preview(); h.textContent = 'Abgelesen. Bitte kurz mit der Packung vergleichen.' }
    } catch (x) { h.textContent = x?.code === 'rate_limited' ? 'Gerade zu viele Anfragen. Versuch es später noch einmal.' : 'Das Foto ließ sich nicht auslesen. Du kannst die Werte eintippen.' }
    finally { $('read').disabled = false }
  };
})();

// ---- Start ----
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({day, live, q: $('q').value, open: $('dlg').open && cur ? {...cur, g: $('g').value, m: $('m').value, name: $('mn').value, vals: N.slice(0, 8).map((_, i) => $('v' + i).value)} : null}));
const start = d => {
  if (d?.day) { day = d.day; live = !!d.live; $('q').value = d.q || '' }
  render(); Store.init(render, shift(day, -35)); if (d?.q) results();
  if (d?.open) { const o = d.open; sheet(o.food, {...o, edit: o.edit}); $('g').value = o.g; preview() }
  setTimeout(() => getIndex().catch(() => {}), 1200);
  setInterval(() => { if (live && day !== today()) render() }, 60000);
};
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}

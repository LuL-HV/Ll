// Tagebuch-Speicher: privat pro Person in der Seiten-Datenbank, sonst nur in diesem Browser.
// state.days = {"2026-12-25": {id: Eintrag}}, state.foods = {id: Lebensmittel}, state.goals = {Index: Zahl}
const Store = (() => {
  const KEY = 'naehr', state = {days: {}, foods: {}, goals: {}, mode: 'wait', note: ''};
  let tell = () => {}, root = null, from = '', stop = null, snapFns = [], timer = 0;
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({days: state.days, foods: state.foods, goals: state.goals})) } catch { state.note = 'Dieser Browser speichert nichts. Einträge gehen beim Schließen verloren.' } };
  const clean = o => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v));

  function goLocal() {
    if (state.mode === 'local') return;
    clearTimeout(timer); snapFns.forEach(f => f()); snapFns = []; stop?.(); stop = null; root = null;
    const l = local(); state.days = {...state.days, ...l.days}; state.foods = {...state.foods, ...l.foods}; state.goals = l.goals || state.goals;
    state.mode = 'local'; state.note = 'Einträge werden nur in diesem Browser gespeichert.'; tell();
  }
  function fail(e) { state.note = e?.code === 'quota_exceeded' ? 'Der Speicher ist voll. Neue Einträge werden nicht gesichert.' : 'Verbindung zum Tagebuch verloren. Lade die Seite neu, bevor du weitermachst.'; state.mode = 'lost'; tell() }
  function days(since) { // Tage ab "since" beobachten; ältere erst, wenn man dorthin blättert
    from = since; stop?.();
    stop = root.collection('days').where('date', '>=', since).onSnapshot(s => {
      const d = {}; s.docs.forEach(x => { const b = x.data(); d[b.date] = clean(b.e) });
      state.days = d;
      if (!s.metadata.fromCache) { clearTimeout(timer); state.mode = 'db'; state.note = '' }
      tell();
    }, fail);
  }
  // Ein Feld in ein Dokument mischen; Dokument beim ersten Mal anlegen. Pro Dokument nacheinander.
  const queue = {};
  const merge = (ref, body, first) => queue[ref.path] = (queue[ref.path] || Promise.resolve()).catch(() => {}).then(async () => {
    try { await ref.update(body) } catch (e) {
      if (e?.code === 'unavailable') { await new Promise(r => setTimeout(r, 800 + Math.random() * 700)); return ref.update(body) }
      if (e?.code !== 'invalid_argument' || (await ref.get()).exists) throw e;
      await ref.set({...first, ...body});
    }
  });
  async function put(ref, body, first) {
    try { await merge(ref, body, first); return true } catch (e) {
      state.note = e?.code === 'quota_exceeded' ? 'Der Speicher ist voll. Das wurde nicht gesichert.' : 'Das ließ sich nicht speichern. Versuch es noch einmal.'; tell(); return false;
    }
  }
  return {
    state,
    get ready() { return state.mode === 'db' || state.mode === 'local' },
    async init(cb, since) {
      tell = cb;
      timer = setTimeout(() => { if (state.mode === 'wait') { state.note = 'Das Tagebuch ist gerade nicht erreichbar. Es wird weiter versucht …'; tell() } }, 10000);
      if (!window.claude?.use) return goLocal();
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]).catch(() => []);
      const id = db && await user?.id(), may = id ? await user.can('data.write') : false;
      if (!db || !id || may === false) return goLocal();
      root = db.doc(`data/users/${id}/profile`);
      snapFns.push(root.onSnapshot(s => { state.goals = clean(s.data()?.goals); tell() }, fail));
      snapFns.push(root.collection('foods').onSnapshot(s => { state.foods = {}; s.docs.forEach(d => { state.foods[d.id] = d.data() }); tell() }, fail));
      days(since);
    },
    need(date) { if (root && date < from) days(date) },
    entry(date, id, val) {
      if (state.mode === 'local') { (state.days[date] ??= {})[id] = val; state.days[date] = clean(state.days[date]); keep(); tell(); return Promise.resolve(true) }
      return put(root.collection('days').doc(date), {e: {[id]: val}}, {date});
    },
    async food(id, val) {
      if (state.mode === 'local') { state.foods[id] = val; keep(); tell(); return true }
      try { await root.collection('foods').doc(id).set(val); return true } catch { state.note = 'Das Lebensmittel ließ sich nicht speichern.'; tell(); return false }
    },
    goals(g) { // g: {Index: Zahl oder null}
      if (state.mode === 'local') { state.goals = clean({...state.goals, ...g}); keep(); tell(); return Promise.resolve(true) }
      return put(root, {goals: g}, {});
    }
  };
})();

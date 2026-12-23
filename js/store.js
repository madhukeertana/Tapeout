/* Store: keeps progress as small documents in collections.
   On its own (GitHub Pages, or opened as a file) it saves in this browser.
   Inside Claude it also syncs to the owner's private storage. */
(function () {
  'use strict';
  const COLS = ['meta', 'topics', 'mistakes', 'log', 'projects', 'events', 'career', 'packs'], KEY = 'tapeout-data', PEND = 'tapeout-pending';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const S = read(KEY) || {}; COLS.forEach(c => S[c] = S[c] || {});
  const cloud = !!(window.claude && window.claude.use), listeners = [];
  let db = null, pend = (cloud && read(PEND)) || {}, busy = false, state = cloud ? 'connecting' : 'local';
  const say = kind => listeners.forEach(f => f(kind));

  function put(col, id, data) {
    if (data === null) delete S[col][id]; else S[col][id] = data;
    const ok = write(KEY, S);
    if (cloud) { pend[col + '/' + id] = data; write(PEND, pend); flush(); } else state = ok ? 'local' : 'full';
    say('put');
  }
  async function flush() {
    if (!db || busy) return; busy = true;
    try {
      for (let k; (k = Object.keys(pend)[0]);) {
        const d = pend[k]; state = 'saving';
        if (d === null) await db.doc(k).delete(); else await db.doc(k).set(JSON.parse(JSON.stringify(d)));
        if (pend[k] === d) { delete pend[k]; write(PEND, pend); }
      }
      state = 'saved';
    } catch (e) { state = 'waiting'; }
    busy = false; say('state');
  }
  async function connect() {
    if (!cloud) return;
    try { db = await window.claude.use('db'); } catch (e) { db = null; }
    if (!db) { state = 'offline'; say('state'); return; }
    COLS.forEach(c => db.collection(c).onSnapshot(s => {
      if (s.metadata && s.metadata.fromCache && !s.docs.length) return;
      const n = {}; s.docs.forEach(d => n[d.id] = JSON.parse(JSON.stringify(d.data())));
      for (const [k, d] of Object.entries(pend)) { const i = k.indexOf('/'); if (k.slice(0, i) === c) { if (d === null) delete n[k.slice(i + 1)]; else n[k.slice(i + 1)] = d; } }
      const same = JSON.stringify(n) === JSON.stringify(S[c]); S[c] = n; write(KEY, S);
      if (state === 'connecting') state = 'saved';
      say(same ? 'state' : 'remote');
    }, () => { state = 'waiting'; say('state'); }));
    flush();
  }
  const exportAll = () => JSON.stringify({ app: 'tapeout', version: 1, exported: new Date().toISOString(), data: S }, null, 1);
  function importAll(text) {
    const j = JSON.parse(text); if (j.app !== 'tapeout' || !j.data) throw new Error('This file is not a Tapeout backup.');
    COLS.forEach(c => { Object.keys(S[c]).forEach(id => { if (!(j.data[c] || {})[id]) put(c, id, null); }); Object.entries(j.data[c] || {}).forEach(([id, d]) => put(c, id, d)); });
  }
  const clear = () => COLS.forEach(c => Object.keys(S[c]).forEach(id => put(c, id, null)));
  setInterval(() => { if (Object.keys(pend).length) flush(); }, 20000);
  window.Store = { S, put, connect, exportAll, importAll, clear, on: f => listeners.push(f), status: () => state, cloud };
})();

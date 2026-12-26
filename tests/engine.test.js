// Run with: node --test
const test = require('node:test'), eq = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const E = require('../js/engine.js'), dir = path.join(__dirname, '../content');
const box = vm.createContext({});
fs.readdirSync(dir).sort().forEach(f => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), box));
const TAPEOUT = box.TAPEOUT, C = E.buildIndex(TAPEOUT, {}), D = '2027-01-10';
const S = o => Object.assign({ meta: { style: { a: Array(13).fill('S').fill(25, 12) } }, topics: {}, mistakes: {}, log: {}, projects: {}, events: {}, career: {}, packs: {} }, o);
const at = (d, x) => Object.assign({ t: +E.at(d), min: 25, kind: 'apply', focus: 3 }, x), log = a => ({ m: { items: a } });

test('every question has one right answer and three different wrong ones', () => {
  for (const id of C.path) for (const q of C.topics[id].qs) for (let i = 0; i < 60; i++) { const a = E.ask(q); eq.equal(new Set(a.opts).size, 4, q.id); eq.ok(a.opts.includes(a.right), q.id); eq.ok(a.why, q.id); }
});
test('every project, path and role points at real topics', () => {
  for (const id of TAPEOUT.path) eq.ok(C.topics[id], id);
  for (const p of TAPEOUT.projects) { p.needs.forEach(id => eq.ok(C.topics[id], p.id + ' ' + id)); (p.after || []).forEach(id => eq.ok(TAPEOUT.projects.find(x => x.id === id), id)); }
  for (const r of TAPEOUT.roles) Object.keys(r.w).forEach(id => eq.ok(C.sub[id], id));
});
test('reviews land 1, 3, 7 and 21 days after a topic is done', () => {
  let x = { rev: 0, due: E.add(D, 1) }; const seen = [E.diff(x.due, D)];
  while ((x = E.review(x, true, x.due)).due) seen.push(E.diff(x.due, D));
  eq.deepEqual(seen, [1, 3, 7, 21]);
});
test('a failed review comes back tomorrow, one step earlier', () => { const x = E.review({ rev: 2 }, false, D); eq.equal(x.due, '2027-01-11'); eq.equal(x.rev, 1); });
test('the done test needs at least 80%', () => { eq.ok(E.passes(5, 6)); eq.ok(E.passes(4, 5)); eq.ok(!E.passes(3, 4)); eq.ok(!E.passes(4, 6)); eq.ok(!E.passes(0, 0)); });
test('the first step is the style quiz', () => eq.equal(E.next(S({ meta: {} }), C, D).type, 'style'));
test('then the first topic', () => { const n = E.next(S(), C, D); eq.equal(n.type, 'new'); eq.equal(n.id, 'dig-1'); });
test('due reviews come before the active topic, three at most', () => {
  const t = { 'dig-9': 0, 'dig-5': { s: 'active', step: 1 } }; delete t['dig-9'];
  for (let i = 1; i < 5; i++) t['dig-' + i] = { s: 'done', rev: 0, due: D, doneAt: +E.at('2027-01-09') };
  const n = E.next(S({ topics: t, log: log([at('2027-01-09')]) }), C, D); eq.equal(n.type, 'review'); eq.match(n.title, /3 things/);
});
test('exams pause new topics, and the plan restarts after', () => {
  const s = S({ events: { e: { type: 'exam', date: '2027-01-15' } }, log: log([at('2027-01-09')]) });
  eq.equal(E.next(s, C, D).type, 'exam'); eq.equal(E.next(s, C, '2027-01-16').type === 'exam', false);
});
test('a week away gives one small task', () => { const n = E.next(S({ log: log([at('2027-01-01')]), topics: { 'dig-1': { s: 'done', rev: 0, due: '2027-01-02' } } }), C, D); eq.equal(n.type, 'comeback'); eq.equal(n.limit, 1); });
test('topics open in order', () => { eq.ok(E.open(S(), C, 'dig-1')); eq.ok(!E.open(S(), C, 'dig-2')); eq.ok(!E.open(S(), C, 'ver-1')); });
test('every topic can be reached by following the plan', () => {
  const s = S({ log: log([at(D)]) }); let guard = 0;
  while (guard++ < 400) {
    const n = E.next(s, C, D); if (n.type === 'end') break;
    if (n.type === 'new') s.topics[n.id] = { s: 'done', rev: 4, due: null, doneAt: guard };
    else if (n.type === 'project') { const p = s.projects[n.id] = s.projects[n.id] || { done: [] }; p.done = TAPEOUT.projects.find(x => x.id === n.id).tasks.map((_, i) => i); p.finished = D; }
    else eq.fail(n.type);
  }
  eq.equal(Object.keys(s.topics).length, C.path.length); eq.equal(Object.keys(s.projects).length, TAPEOUT.projects.length);
});
test('too much watching shortens learning steps', () => {
  const s = S({ log: log([1, 2, 3, 4, 5, 6].map(i => at('2027-01-0' + i, { kind: 'learn' }))) });
  eq.ok(E.rules(s, C, D).find(r => r.id === 'watch').on); eq.equal(E.block(s, C, D, 'learn'), 15); eq.equal(E.block(s, C, D), 25);
});
test('no role is suggested before three rated projects', () => eq.equal(E.bestRole(E.roles(S({ projects: { uart: { done: [], fun: 5 } } }), C)), null));
test('study plan puts missed questions first, hides known ones and fits the session', () => {
  const s = S({ topics: { 'dig-4': { s: 'active', step: 1, known: ['dig-4_1'] } }, mistakes: { 'dig-4_0': { due: D } } }), p = E.studyPlan(s, C, 'dig-4', 25);
  eq.equal(p.now[0].why, 'missed'); eq.ok(p.secs <= 25 * 60); eq.ok(p.later.some(g => g.why === 'known')); eq.ok(!p.now.some(g => g.why === 'known'));
});
test('every objective points at a real question and a well-formed video', () => {
  for (const t of Object.values(C.topics)) if (t.goals) { const seen = new Set(t.goals.flatMap(g => g.q)); t.qs.forEach((q, i) => eq.ok(seen.has(i), q.id)); t.goals.forEach(g => { g.q.forEach(n => eq.ok(t.qs[n], t.id)); if (g.id) { eq.match(g.id, /^[\w-]{11}$/); eq.ok(g.s > 60 && g.v); } }); }
});
test('every digital objective has a lesson with three explanations and six sound questions', () => {
  for (const t of C.sub.dig.topics) { eq.equal(t.lessons.length, t.goals.length, t.id); t.lessons.forEach((l, g) => { eq.equal(l.ways.length, 3); l.ways.forEach(w => eq.ok(w.length < 320)); eq.equal(l.q.length, 6); E.lesson(S(), C, t.id, g).qs.forEach(q => { for (let i = 0; i < 30; i++) { const a = E.ask(q); eq.equal(new Set(a.opts).size, 4, a.text); eq.ok(a.opts.includes(a.right) && a.why); } }); }); }
});
test('every topic can be taught, with new questions in each round', () => {
  for (const id of Object.keys(C.topics)) { const l = E.lesson(S(), C, id, 0); eq.ok(l.rounds.length >= 2 && l.qs.length >= l.rounds.length * E.ROUND, id); l.rounds.forEach((r, i) => { eq.ok(r.text, id); eq.notEqual(l.qs[i * 2].id, l.qs[i * 2 + 1].id); }); }
});
test('lessons start with the kind of explanation that works best', () => {
  eq.deepEqual(E.wayOrder(S()), [0, 1, 2]); eq.equal(E.wayOrder(S({ meta: { ways: { plain: [0, 4], picture: [4, 4], steps: [1, 2] } } }))[0], 1);
});
test('doubts find a matching lesson, wait a day, then come up, and answers are reviewed', () => {
  eq.equal(E.matchDoubt(C, 'why does an 8 to 1 mux need only 3 select lines?')[0].id, 'dig-4'); eq.equal(E.matchDoubt(C, 'how is a johnson counter different')[0].id, 'dig-6'); eq.equal(E.matchDoubt(C, 'why does hold violation not depend on clock period')[0].id, 'dig-8'); eq.equal(E.matchDoubt(C, 'what is my college fee').length, 0);
  const mk = d => S({ meta: { style: { a: Array(13).fill('S') }, doubts: { items: { q1: Object.assign({ text: 'why?', at: +E.at(E.add(D, -1)) }, d) } } } });
  eq.equal(E.next(mk({}), C, D).type, 'doubt'); eq.notEqual(E.next(mk({ at: +E.at(D) }), C, D).type, 'doubt'); eq.notEqual(E.next(mk({ tried: D }), C, D).type, 'doubt'); eq.equal(E.due(mk({ ans: 'x', due: D }), C, D)[0].kind, 'doubt');
});
test('content packs are checked before use', () => {
  eq.deepEqual(E.checkPack({ topic: 'dig-1', q: [['a', 'b', 'c', 'd', 'e', 'f']] }, C), []);
  eq.equal(E.checkPack({ topic: 'dig-1', q: [['a', 'b', 'b', 'd', 'e', 'f']] }, C).length, 1);
  eq.ok(E.checkPack({ topic: 'nope', q: [] }, C).length); eq.ok(E.checkPack(null, C).length);
  const c = E.buildIndex(TAPEOUT, { p1: { subject: { id: 'new', name: 'New' }, topics: [{ name: 'X', keys: ['k'], apply: ['a', 'b'], q: [['a', 'b', 'c', 'd', 'e', 'f']] }] } }); eq.ok(c.topics['p1-1']);
});
test('points and stages come only from finished work', () => {
  eq.deepEqual([E.progress(S({}), C).pts, E.progress(S({}), C).name], [0, 'Sand']);
  eq.equal(E.progress(S({ log: log([at(D, { kind: 'learn', min: 90 })]) }), C).pts, 0);
  const p = E.progress(S({ topics: { 'dig-1': { s: 'done', doneAt: 1 }, 'dig-2': { s: 'active', step: 4 } }, log: log([at(D, { kind: 'review', ok: true }), at(D, { kind: 'review', ok: false })]) }), C);
  eq.deepEqual([p.pts, p.name, p.left], [110, 'Ingot', 390]);
});
test('badges start unearned, are earned by work, and are kept', () => {
  eq.ok(E.badges(S({}), C, D).every(b => !b.on));
  eq.deepEqual(E.badges(S({ topics: { 'dig-1': { s: 'done', doneAt: 1, gates: [{ pass: true }] } } }), C, D).filter(b => b.on).map(b => b.id), ['first', 'sharp']);
  eq.ok(E.badges(S({ meta: { badges: { got: ['clock'] } } }), C, D).find(b => b.id === 'clock').on);
});

const test = require('node:test'), eq = require('node:assert'), G = require('../js/gates.js');
const each = id => G.table(G.get(id));
test('adders and the multiplexer give the right answer for every input', () => {
  for (const r of each('ha').concat(each('fa'))) eq.equal(r.out[0] + 2 * r.out[1], r.in.reduce((a, b) => a + b));
  for (const { in: [s, a, b], out } of each('mux')) eq.equal(out[0], s ? b : a);
});
test('the latch sets, holds and resets', () => {
  const c = G.get('sr'); let v = G.solve(c, { S: 0, R: 0 }); const go = (S, R) => (v = G.solve(c, { S, R }, v), [v.q, v.n].join(''));
  eq.deepEqual([go(1, 0), go(0, 0), go(0, 1), go(0, 0), go(1, 1)], ['10', '10', '01', '01', '00']);
});
test('the flip-flop changes only on a rising clock edge', () => {
  const c = G.get('dff'); let v = G.solve(c, { D: 0, CLK: 0 }); const go = (D, CLK) => (v = G.solve(c, { D, CLK }, v)).q;
  eq.deepEqual([go(1, 0), go(1, 1), go(0, 1), go(0, 0), go(0, 1)], [0, 1, 1, 1, 0]);
});
test('every build puzzle can be solved with its gates, and loops are refused', () => {
  const four = (a, b, c, d) => ({ 'g0.0': a[0], 'g0.1': a[1], 'g1.0': b[0], 'g1.1': b[1], 'g2.0': c[0], 'g2.1': c[1], 'g3.0': d[0], 'g3.1': d[1], Y: 'g3' });
  const sol = { not: { 'g0.0': 'A', 'g0.1': 'A', Y: 'g0' }, and: { 'g0.0': 'A', 'g0.1': 'B', 'g1.0': 'g0', 'g1.1': 'g0', Y: 'g1' }, or: { 'g0.0': 'A', 'g0.1': 'A', 'g1.0': 'B', 'g1.1': 'B', 'g2.0': 'g0', 'g2.1': 'g1', Y: 'g2' },
    xor: four(['A', 'B'], ['A', 'g0'], ['g0', 'B'], ['g1', 'g2']), mux: four(['S', 'S'], ['g0', 'D0'], ['S', 'D1'], ['g1', 'g2']) };
  for (const p of G.PUZ) { eq.ok(G.check(p, sol[p.id]).every(r => r.got === r.want), p.id); eq.ok(G.check(p, {}).every(r => r.got === null), p.id); }
  eq.ok(G.loops(sol.and, 'g1', 'g0.0')); eq.ok(G.loops({}, 'g0', 'g0.1')); eq.ok(!G.loops(sol.and, 'g0', 'g1.0'));
});
test('challenges are always fair', () => {
  for (let i = 0; i < 300; i++) for (const q of G.deal(Math.random)) {
    if (q.opts) { eq.equal(new Set(q.opts).size, q.opts.length); eq.ok(q.opts.includes(q.right)); }
    if (q.k === 'light') { const T = each(q.c); eq.ok(T.some(r => r.out.join() === q.goal.join())); eq.notEqual(T.find(r => r.in.join() === Object.values(q.ins).join()).out.join(), q.goal.join()); }
  }
});

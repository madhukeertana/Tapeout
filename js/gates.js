/* Gates: the circuits in the gate playground, how they work and how they are drawn. No saving and no page code. */
(function (root) {
  'use strict';
  const OPS = {
    AND: ['1 only when both inputs are 1.', a => a.every(Boolean)], OR: ['1 when at least one input is 1.', a => a.some(Boolean)], NOT: ['The opposite of its input.', a => !a[0]],
    NAND: ['0 only when both inputs are 1. It can build every other gate.', a => !a.every(Boolean)], NOR: ['1 only when both inputs are 0. It can also build every other gate.', a => !a.some(Boolean)],
    XOR: ['1 when the inputs are different.', a => a[0] !== a[1]], XNOR: ['1 when the inputs are the same.', a => a[0] === a[1]]
  };
  const run = (t, a) => +OPS[t][1](a.map(Boolean));

  // ins: [name, y]. gates: id, type, centre, and for each input [source, x where its wire turns]. outs: [label, source, y, x where its wire turns].
  const one = t => ({ id: t, name: t, w: 360, h: 200, say: OPS[t][0], ins: t === 'NOT' ? [['A', 100]] : [['A', 55], ['B', 145]], gates: [{ id: 'g', t, x: 180, y: 100, in: t === 'NOT' ? [['A', 90]] : [['A', 105], ['B', 105]] }], outs: [['Y', 'g', 100]] });
  const LIST = Object.keys(OPS).map(one).concat([
    { id: 'ha', name: 'Half adder', w: 380, h: 215, say: 'Adds two bits. Sum is A XOR B, and Carry is A AND B.', ins: [['A', 50], ['B', 160]],
      gates: [{ id: 's', t: 'XOR', x: 210, y: 60, in: [['A', 0], ['B', 130]] }, { id: 'c', t: 'AND', x: 210, y: 150, in: [['A', 95], ['B', 0]] }], outs: [['Sum', 's', 60], ['Carry', 'c', 150]] },
    { id: 'fa', name: 'Full adder', w: 480, h: 265, say: 'Adds three bits, so adders can be chained. Two half adders and an OR.', ins: [['A', 40], ['B', 100], ['Cin', 160]],
      gates: [{ id: 'x', t: 'XOR', x: 140, y: 50, in: [['A', 0], ['B', 95]] }, { id: 's', t: 'XOR', x: 280, y: 60, in: [['x', 0], ['Cin', 220]] }, { id: 'p', t: 'AND', x: 280, y: 150, in: [['x', 200], ['Cin', 0]] }, { id: 'q', t: 'AND', x: 280, y: 225, in: [['A', 75], ['B', 95]] }, { id: 'o', t: 'OR', x: 385, y: 185, in: [['p', 335], ['q', 335]] }],
      outs: [['Sum', 's', 60], ['Carry', 'o', 185]] },
    { id: 'mux', name: '2:1 multiplexer', w: 440, h: 215, say: 'A selector switch. S = 0 sends D0 to Y, and S = 1 sends D1.', ins: [['S', 40], ['D0', 105], ['D1', 170]],
      gates: [{ id: 'n', t: 'NOT', x: 135, y: 40, in: [['S', 0]] }, { id: 'a', t: 'AND', x: 245, y: 95, in: [['n', 185], ['D0', 0]] }, { id: 'b', t: 'AND', x: 245, y: 160, in: [['S', 80], ['D1', 0]] }, { id: 'o', t: 'OR', x: 340, y: 127, in: [['a', 295], ['b', 295]] }], outs: [['Y', 'o', 127]] },
    { id: 'sr', name: 'SR latch', w: 380, h: 230, seq: 1, say: 'Two NOR gates that remember. S sets Q to 1, R resets it to 0, and with both at 0 it holds.', ins: [['R', 50], ['S', 180]],
      gates: [{ id: 'q', t: 'NOR', x: 200, y: 60, in: [['R', 0], ['n', 'M230 170H255V138L150 92V70H182']] }, { id: 'n', t: 'NOR', x: 200, y: 170, in: [['q', 'M230 60H255V92L150 138V160H182'], ['S', 0]] }], outs: [['Q', 'q', 60], ['Q′', 'n', 170]] },
    { id: 'dff', name: 'D flip-flop', w: 380, h: 200, seq: 1, say: 'Copies D to Q only at the moment CLK goes from 0 to 1. At every other time Q holds.', ins: [['D', 60], ['CLK', 145]], gates: [{ id: 'q', t: 'DFF', x: 200, y: 100, in: [['D', 0], ['CLK', 0]] }], outs: [['Q', 'q', 100]] }
  ]);
  const get = id => LIST.find(c => c.id === id) || LIST[0];
  const zero = c => Object.fromEntries(c.ins.map(i => [i[0], 0]));
  // the value on every wire. "was" is the result before this change, which circuits with memory need
  function solve(c, ins, was) {
    const v = Object.assign({}, was, ins);
    if (c.id === 'dff') { v.q = was ? !was.CLK && ins.CLK ? ins.D : was.q : 0; return v; }
    if (c.seq && !was) { v.q = 0; v.n = 1; }
    for (let k = 0; k < (c.seq ? 4 : 1); k++) for (const g of c.gates) v[g.id] = run(g.t, g.in.map(i => v[i[0]]));
    return v;
  }
  const rows = n => Array.from({ length: 2 ** n }, (_, k) => Array.from({ length: n }, (_, i) => k >> (n - 1 - i) & 1));
  const table = c => rows(c.ins.length).map(r => { const v = solve(c, Object.fromEntries(c.ins.map((i, k) => [i[0], r[k]]))); return { in: r, out: c.outs.map(o => v[o[1]]) }; });

  // ---------- drawing ----------
  const OR = 'M-24-20H-7Q13-18 24 0Q13 18-7 20H-24Q-13 0-24-20z', AND = 'M-24-20H2a20 20 0 0 1 0 40H-24z';
  function shape(t) {
    if (t === '?') return '<rect x="-24" y="-24" width="48" height="48" rx="10"/><text y="9">?</text>';
    if (t === 'DFF') return '<rect x="-45" y="-65" width="90" height="130" rx="10"/><text x="-26" y="-33">D</text><text x="28" y="6">Q</text><path class="nf" d="M-45 35l14 10-14 10"/>';
    const inv = /^N|XN/.test(t), p = t === 'NOT' ? 'M-20-17L15 0L-20 17z' : /AND/.test(t) ? AND : OR, tip = t === 'NOT' ? 15 : /AND/.test(t) ? 22 : 24;
    return `<path d="${p}"/>${/^X/.test(t) ? '<path class="nf" d="M-30-20Q-19 0-30 20"/>' : ''}${inv ? `<circle cx="${tip + 4}" cy="0" r="4"/>` : ''}`;
  }
  const cls = (v, hide) => hide || v == null ? '' : v ? 'hi' : 'lo';
  function draw(c, v, o) {
    o = o || {}; const at = {}; c.ins.forEach(i => at[i[0]] = [30, i[1]]); c.gates.forEach(g => at[g.id] = [g.x + (g.t === 'DFF' ? 45 : 25), g.y]);
    const wire = (s, x, y, mx) => typeof mx === 'string' ? mx : `M${at[s][0]} ${at[s][1]}${mx ? `H${mx}V${y}` : at[s][1] !== y ? `H${(at[s][0] + x) / 2}V${y}` : ''}H${x}`;
    let w = '', d = ''; const seen = {};
    const add = (s, x, y, mx) => { w += `<path class="w ${cls(v[s], o.hide)}" d="${wire(s, x, y, mx)}"/>`; seen[s] = (seen[s] || 0) + 1; if (typeof mx === 'number' && mx && c.ins.concat(c.gates.map(g => [g.id])).length && uses(s) > 1) d += `<circle class="j ${cls(v[s], o.hide)}" cx="${mx}" cy="${at[s][1]}" r="4"/>`; };
    const uses = s => c.gates.reduce((n, g) => n + g.in.filter(i => i[0] === s).length, 0) + c.outs.filter(x => x[1] === s).length;
    c.gates.forEach(g => g.in.forEach((i, k) => add(i[0], g.x - (g.t === 'DFF' ? 45 : 18), g.t === 'DFF' ? g.y + (k ? 45 : -40) : g.in.length > 1 ? g.y + (k ? 10 : -10) : g.y, i[1])));
    c.outs.forEach(x => { add(x[1], c.w - 34, x[2], 0); if (typeof x[3] !== 'number' && c.seq && c.id === 'sr') d += `<circle class="j ${cls(v[x[1]], o.hide)}" cx="255" cy="${x[2]}" r="4"/>`; });
    if (c.id === 'fa') d += `<circle class="j ${cls(v.x, o.hide)}" cx="200" cy="50" r="4"/>`;
    const gs = c.gates.map(g => `<g class="g" transform="translate(${g.x} ${g.y})">${shape(o.box ? '?' : g.t)}</g>`).join('');
    const ls = c.outs.map(x => `<g transform="translate(${c.w - 30} ${x[2]})"><circle class="lamp ${cls(v[x[1]], o.hide)}" r="14"/><text class="v" y="5">${o.hide ? '?' : v[x[1]]}</text><text class="n" y="-22">${x[0]}</text></g>`).join('');
    return `<svg viewBox="0 0 ${c.w} ${c.h}" aria-hidden="true">${w}${d}${gs}${ls}</svg>`;
  }

  // ---------- build it yourself, from NAND gates only ----------
  const FOUR = [[130, 160], [245, 65], [245, 255], [360, 160]];
  const PUZ = [
    { id: 'not', name: 'NOT', h: 220, ins: ['A'], at: [[240, 110]], want: a => 1 - a[0], tip: 'What does a NAND do when both of its inputs are the same wire?' },
    { id: 'and', name: 'AND', h: 220, ins: ['A', 'B'], at: [[165, 110], [325, 110]], want: a => a[0] & a[1], tip: 'NAND is AND with a NOT on the end. You already know how to make a NOT.' },
    { id: 'or', name: 'OR', h: 320, ins: ['A', 'B'], at: [[165, 65], [165, 255], [325, 160]], want: a => a[0] | a[1], tip: 'De Morgan: A + B is the NAND of A′ and B′.' },
    { id: 'xor', name: 'XOR', h: 320, ins: ['A', 'B'], at: FOUR, want: a => a[0] ^ a[1], tip: 'Feed the NAND of A and B into two more gates, one beside A and one beside B.' },
    { id: 'mux', name: '2:1 multiplexer', h: 320, ins: ['S', 'D0', 'D1'], at: FOUR, want: a => a[0] ? a[2] : a[1], tip: 'Make S′ first. Then NAND S′ with D0, NAND S with D1, and join the two results with one more NAND.' }
  ];
  const srcs = p => p.ins.concat(p.at.map((_, i) => 'g' + i));
  function val(p, w, s, row) {              // value of a source, or null while something it needs is not connected
    if (s == null) return null; const i = p.ins.indexOf(s); if (i >= 0) return row[i];
    const a = [0, 1].map(k => val(p, w, w[s + '.' + k], row)); return a.includes(null) ? null : run('NAND', a);
  }
  const needs = (w, s, find) => s === find || (/^g/.test(s || '') && [0, 1].some(k => needs(w, w[s + '.' + k], find)));
  const loops = (w, src, sink) => sink !== 'Y' && needs(w, src, sink.split('.')[0]);
  const check = (p, w) => rows(p.ins.length).map(r => ({ in: r, want: p.want(r), got: val(p, w, w.Y, r) }));
  const spot = (p, s) => { const i = p.ins.indexOf(s); if (i >= 0) return [38, p.h * (i + 1) / (p.ins.length + 1)]; if (s === 'Y') return [448, p.h / 2]; const [g, k] = s.split('.'), [x, y] = p.at[+g.slice(1)]; return k === undefined ? [x + 44, y] : [x - 36, y + (+k ? 27 : -27)]; };
  function drawBuild(p, w, row, sel) {
    const v = s => val(p, w, s, row), ws = Object.entries(w).map(([k, s]) => { const a = spot(p, s), b = spot(p, k), m = Math.max(28, Math.abs(b[0] - a[0]) / 2); return `<path class="w ${cls(v(s))}" d="M${a[0]} ${a[1]}C${a[0] + m} ${a[1]} ${b[0] - m} ${b[1]} ${b[0]} ${b[1]}"/>`; }).join('');
    const y = v(w.Y);
    return `<svg viewBox="0 0 480 ${p.h}" aria-hidden="true">${ws}${p.at.map(([x, yy], i) => `<g class="g ${sel === 'g' + i ? 'sel' : ''}" transform="translate(${x} ${yy}) scale(1.5)">${shape('NAND')}</g>${[0, 1].map(k => `<circle class="pin ${sel === `g${i}.${k}` ? 'sel' : ''}" cx="${x - 36}" cy="${yy + (k ? 27 : -27)}" r="7"/>`).join('')}`).join('')}<g transform="translate(448 ${p.h / 2})"><circle class="lamp ${cls(y)} ${sel === 'Y' ? 'sel' : ''}" r="17"/><text class="v" y="5">${y == null ? '?' : y}</text><text class="n" y="-26">Y</text></g></svg>`;
  }

  // ---------- a run of six challenges ----------
  function deal(rnd) {
    const pick = a => a[Math.floor(rnd() * a.length)], bits = c => Object.fromEntries(c.ins.map(i => [i[0], Math.floor(rnd() * 2)])), two = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
    const mystery = t => { const wrong = two.filter(x => x !== t).sort(() => rnd() - .5).slice(0, 3); return { k: 'mystery', c: t, opts: wrong.concat(t).sort((a, b) => two.indexOf(a) - two.indexOf(b)), right: t }; };
    const predict = id => { const c = get(id), ins = bits(c), o = pick(c.outs); return { k: 'predict', c: id, ins, out: o[0], opts: ['0', '1'], right: String(solve(c, ins)[o[1]]) }; };
    const light = id => { const c = get(id), T = table(c), goal = pick(T).out, st = pick(T.filter(r => r.out.join() !== goal.join())).in; return { k: 'light', c: id, goal, ins: Object.fromEntries(c.ins.map((i, n) => [i[0], st[n]])) }; };
    const a = pick(two), b = pick(two.filter(x => x !== a));
    return [mystery(a), predict(pick(['NAND', 'NOR', 'XNOR', 'XOR'])), light(pick(['NOR', 'XNOR', 'NAND'])), mystery(b), predict(pick(['ha', 'mux', 'fa'])), light(pick(['ha', 'fa', 'mux']))];
  }

  const api = { OPS, LIST, PUZ, get, zero, solve, rows, table, draw, srcs, val, loops, check, spot, drawBuild, deal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Gates = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* Lab: the gate playground screen. Circuits live in gates.js. app.js passes in what it needs from the app. */
window.Lab = app => {
  'use strict';
  const G = window.Gates, Fun = window.Fun, { esc, paint, toast, log, cheer, saved, save } = app;
  let tab = 'explore', X, run = null, B;
  const open = id => { const c = G.get(id), ins = G.zero(c), v = G.solve(c, ins); X = { c, ins, v, hist: [v] }; };
  const puzzle = id => { B = { p: G.PUZ.find(p => p.id === id) || G.PUZ[0], w: {}, row: 0, sel: null, tip: 0, won: 0 }; };
  open('AND'); puzzle('not');
  const pos = (x, y, w, h) => `left:${(x / w * 100).toFixed(2)}%;top:${(y / h * 100).toFixed(2)}%`;
  const board = (c, ins, v, act, o) => `<div class="board" style="aspect-ratio:${c.w}/${c.h}">${G.draw(c, v, o)}${c.ins.map(i => `<button class="sw ${ins[i[0]] ? 'on' : ''}" style="${pos(30, i[1], c.w, c.h)}" ${act ? `data-act="${act}" data-n="${i[0]}"` : 'disabled'} aria-pressed="${!!ins[i[0]]}" aria-label="Input ${i[0]}, now ${ins[i[0]]}"><small>${i[0]}</small>${ins[i[0]]}</button>`).join('')}</div>`;
  const keep = f => { const a = document.activeElement, d = a && a.dataset, q = d && d.act ? `[data-act="${d.act}"]${d.n ? `[data-n="${d.n}"]` : ''}` : ''; f(); const e = q && document.querySelector(q); if (e) e.focus({ preventScroll: true }); };
  const tt = (head, rows) => `<table class="tt"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;

  // ---------- explore ----------
  function explore() {
    const { c, ins, v, hist } = X, now = c.ins.map(i => ins[i[0]]).join(), chip = x => `<button class="mini" data-act="labc" data-n="${x.id}" aria-pressed="${x.id === c.id}">${x.name}</button>`;
    const truth = c.seq ? '' : tt(c.ins.map(i => i[0]).concat(c.outs.map(o => o[0])), G.table(c).map(r => `<tr class="${r.in.join() === now ? 'now' : ''}">${r.in.map(b => `<td>${b}</td>`).join('')}${r.out.map(b => `<td class="${b ? 'one' : ''}">${b}</td>`).join('')}</tr>`).join(''));
    const names = c.ins.map(i => [i[0], i[0]]).concat([[c.outs[0][0], c.outs[0][1]]]), N = 12, h = hist.slice(-N);
    const wave = c.seq ? `<div class="stack" style="gap:8px"><h3>What happened, step by step</h3><div class="tr">${names.map(([n, k]) => `<b>${n}</b><svg viewBox="0 0 ${N * 20} 30" preserveAspectRatio="none" aria-hidden="true"><path class="${k === 'q' ? 'q' : ''}" d="M0 ${h[0][k] ? 5 : 25}${h.map((s, i) => `V${s[k] ? 5 : 25}H${(i + 1) * 20}`).join('')}"/></svg>`).join('')}</div><p class="mut sm">${c.id === 'dff' ? 'Set D to 1. Nothing happens until CLK rises. Then change D while CLK is 1: Q ignores it.' : ins.S && ins.R ? 'Both inputs are 1, so both outputs are 0. That breaks the rule that Q′ is the opposite of Q, so designers avoid it.' : 'Set S to 1, then back to 0. Q stays at 1. That is one bit of memory.'}</p></div>` : '';
    return `<div class="stack" style="gap:12px"><div class="row chips"><b>Gates</b>${G.LIST.slice(0, 7).map(chip).join('')}</div><div class="row chips"><b>Circuits</b>${G.LIST.slice(7).map(chip).join('')}</div></div>
    <div class="two lab"><div class="stack">${board(c, ins, v, 'labflip')}<p class="mut sm">Tap the switches on the left. Gold wires carry a 1.</p></div><div class="stack"><h2>${c.name}</h2><p>${c.say}</p>${truth}${wave}</div></div>`;
  }

  // ---------- challenges ----------
  const verb = { mystery: 'Which gate is in the box?', predict: 'What comes out?', light: 'Hit the target' };
  function challenge() {
    const best = saved().best;
    if (!run) return `<div class="card stack start"><div style="width:110px">${Fun.bit('happy')}</div><h2>Six quick challenges</h2><p>Find a hidden gate, predict an output, and set the switches to hit a target. You get one answer each, so think before you tap.</p>${best != null ? `<p class="mut">Your best: ${best} of 6</p>` : ''}<button class="go" data-act="labrun">Start</button></div>`;
    if (run.i >= run.list.length) { const n = run.res.filter(Boolean).length; return `<div class="card stack start"><div style="width:110px">${Fun.bit(n > 3 ? 'joy' : 'happy')}</div><h2>${n} of 6</h2><p>${n === 6 ? 'Perfect. Every signal was clean.' : n > 3 ? 'Good reading. Try again for a clean six.' : 'Spend a minute in Explore, then come back. It will click.'}</p><div class="row" style="justify-content:center"><button class="go" data-act="labrun">Play again</button><button data-act="labtab" data-n="explore">Explore gates</button></div></div>`; }
    const q = run.list[run.i], c = G.get(q.c), v = G.solve(c, q.ins), done = run.ans !== null, ok = run.res[run.i], out = c.outs;
    const text = q.k === 'mystery' ? 'Flip the switches to test it. The table fills in as you go.' : q.k === 'predict' ? `${c.name}. The inputs are set. What is ${q.out}?` : `${c.name}. Set the switches so that ${out.map((o, i) => `<b>${o[0]} = ${q.goal[i]}</b>`).join(' and ')}, then check.`;
    const tbl = q.k === 'mystery' ? tt(['A', 'B', 'Y'], G.table(c).map(r => { const s = run.seen.has(r.in.join()); return `<tr class="${r.in.join() === c.ins.map(i => q.ins[i[0]]).join() ? 'now' : ''}">${r.in.map(b => `<td>${b}</td>`).join('')}<td class="${s && r.out[0] ? 'one' : ''}">${s ? r.out[0] : '–'}</td></tr>`; }).join('')) : '';
    const rule = q.k === 'mystery' ? `It was ${q.right}. ${G.OPS[q.right][0]}` : q.k === 'predict' ? `${q.out} is ${q.right}. ${c.say}` : ok ? c.say : `Your switches gave ${out.map(o => `${o[0]} = ${v[o[1]]}`).join(' and ')}. ${c.say}`;
    const opts = q.opts ? `<div class="pick">${q.opts.map(x => `<button class="${done ? x === q.right ? 'yes' : x === run.ans ? 'no' : '' : ''}" data-act="labans" data-n="${x}" ${done ? 'disabled' : ''}>${x}</button>`).join('')}</div>` : done ? '' : '<button class="go" data-act="labans" data-n="check">Check</button>';
    return `<div class="stack ${done ? 'shown' : ''}"><div class="qtop">${Fun.bit(!done ? 'think' : ok ? 'joy' : 'oops')}<div class="stack" style="gap:9px;flex:1"><b class="sm">${run.i + 1} of 6</b><div class="pips" aria-hidden="true">${run.list.map((_, i) => `<i class="${i < run.res.length ? run.res[i] ? 'y' : 'n' : i === run.i ? 'c' : ''}"></i>`).join('')}</div></div></div></div>
    <div class="two lab"><div>${board(c, q.ins, v, done || q.k === 'predict' ? '' : 'labset', { hide: q.k !== 'mystery' && !done, box: q.k === 'mystery' && !done })}</div><div class="stack"><h2>${verb[q.k]}</h2><p>${text}</p>${tbl}${opts}${done ? `<div class="softbox" role="status"><p><b class="${ok ? 'good' : 'bad'}">${ok ? 'Right.' : 'Not this time.'}</b> ${rule}</p></div><button class="go" data-act="labnext">${run.i < 5 ? 'Next' : 'Finish'}</button>` : ''}</div></div>`;
  }

  // ---------- build ----------
  const label = s => s === 'Y' ? 'lamp Y' : /^g/.test(s) ? s.includes('.') ? `gate ${+s[1] + 1}, input ${+s.slice(-1) + 1}` : `gate ${+s[1] + 1} output` : 'input ' + s;
  function build() {
    const { p, w, sel } = B, rows = G.check(p, w), row = rows[B.row].in, built = saved().built || {}, hit = (s, sink) => { const [x, y] = G.spot(p, s), g = /^g\d$/.test(s); return `<button class="hit ${g ? 'body' : ''} ${sink ? 'sink' : ''} ${sel === s ? 'on' : ''}" style="${pos(g ? x - 34 : x, y, 480, p.h)}" data-act="labpin" data-n="${s}" aria-label="${label(s)}${sink ? w[s] ? ', connected to ' + label(w[s]) : ', not connected' : ''}" aria-pressed="${sel === s}">${p.ins.includes(s) ? `<small>${s}</small>${row[p.ins.indexOf(s)]}` : ''}</button>`; };
    const sinks = p.at.flatMap((_, i) => [`g${i}.0`, `g${i}.1`]).concat('Y'), left = rows.filter(r => r.got !== r.want).length, i = G.PUZ.indexOf(p);
    return `<div class="row chips"><b>Build</b>${G.PUZ.map(x => `<button class="mini" data-act="labpuz" data-n="${x.id}" aria-pressed="${x === p}">${built[x.id] ? '✓ ' : ''}${x.name}</button>`).join('')}</div>
    <div class="two lab"><div class="stack"><div class="board wiring" style="aspect-ratio:480/${p.h}">${G.drawBuild(p, w, row, sel)}${G.srcs(p).map(s => hit(s)).join('')}${sinks.map(s => hit(s, 1)).join('')}</div><p class="mut sm" role="status">${sel ? `Now tap where ${label(sel)} should connect.` : 'Tap an input or a gate, then tap the round pin it should feed. Tap a connected pin to remove its wire.'}</p></div>
    <div class="stack"><h2>${p.name} from ${p.at.length === 1 ? 'one NAND' : p.at.length + ' NANDs'}</h2>${B.won ? `<div class="softbox stack" role="status"><div class="row" style="flex-wrap:nowrap"><div style="width:64px;flex:none">${Fun.bit('joy')}</div><p><b class="good">It works.</b> You made ${p.name} using only NAND gates.</p></div>${G.PUZ[i + 1] ? `<div><button class="go" data-act="labpuz" data-n="${G.PUZ[i + 1].id}">Next: ${G.PUZ[i + 1].name}</button></div>` : ''}</div>` : `<p>Connect the gates so that Y matches the “Want” column. ${left} of ${rows.length} rows still to fix.</p>`}
    ${tt(p.ins.concat('Want', 'Got', '<span class="vh">Show</span>'), rows.map((r, k) => `<tr class="${k === B.row ? 'now' : ''}">${r.in.map(b => `<td>${b}</td>`).join('')}<td>${r.want}</td><td class="${r.got === r.want ? 'good' : 'bad'}">${r.got == null ? '–' : r.got} ${r.got === r.want ? '✓' : ''}</td><td><button class="mini" data-act="labrow" data-n="${k}" aria-pressed="${k === B.row}">Show</button></td></tr>`).join(''))}
    ${B.tip ? `<p class="softbox"><b>Hint.</b> ${p.tip}</p>` : ''}<div class="row">${B.tip || B.won ? '' : '<button data-act="labtip">Give me a hint</button>'}<button class="quiet" data-act="labclear">Clear the wires</button></div></div></div>`;
  }

  const view = seg => `<div class="wrap gap in"><div class="stack">${seg}<h1>Gate playground</h1><p class="mut">Flip switches, watch the wires, and build circuits. Playing here counts as study time but not as points.</p><div class="seg" role="group" aria-label="Playground mode">${[['explore', 'Explore'], ['play', 'Challenges'], ['build', 'Build']].map(t => `<button data-act="labtab" data-n="${t[0]}" aria-pressed="${tab === t[0]}">${t[1]}</button>`).join('')}</div></div>${{ explore, play: challenge, build }[tab]()}</div>`;
  const next = () => { run.ans = null; const q = run.list[run.i]; if (q && !q.ins) q.ins = { A: 0, B: 0 }; run.seen = new Set(q ? [Object.values(q.ins).join()] : []); };
  const acts = {
    lab(d) { tab = 'explore'; open(d.n); app.go('#gates'); },
    labtab(d) { tab = d.n; keep(paint); },
    labc(d) { open(d.n); keep(paint); },
    labflip(d) { X.ins = Object.assign({}, X.ins, { [d.n]: 1 - X.ins[d.n] }); X.v = G.solve(X.c, X.ins, X.v); X.hist = X.hist.concat(X.v).slice(-12); Fun.sound('pick'); keep(paint); },
    labrun() { run = { list: G.deal(Math.random), i: 0, res: [], ans: null }; next(); paint(); },
    labset(d) { const q = run.list[run.i]; q.ins = Object.assign({}, q.ins, { [d.n]: 1 - q.ins[d.n] }); run.seen.add(Object.values(q.ins).join()); Fun.sound('pick'); keep(paint); },
    labans(d) { const q = run.list[run.i]; if (run.ans !== null) return; const c = G.get(q.c), v = G.solve(c, q.ins), ok = q.k === 'light' ? c.outs.every((o, i) => v[o[1]] === q.goal[i]) : d.n === q.right; run.ans = d.n; run.res.push(ok); paint(); Fun.sound(ok ? 'right' : 'wrong'); if (ok) Fun.burst(document.querySelector('.board')); const e = document.querySelector('[data-act=labnext]'); if (e) e.focus({ preventScroll: true }); },
    labnext() { run.i++; next(); if (run.i === run.list.length) { const n = run.res.filter(Boolean).length; save({ best: Math.max(n, saved().best || 0) }); log('apply', 'gates'); if (n === 6) cheer(); } paint(); scrollTo(0, 0); },
    labpuz(d) { puzzle(d.n); keep(paint); },
    labpin(d) {
      const s = d.n, sink = s === 'Y' || s.includes('.'), other = B.sel, oSink = other && (other === 'Y' || other.includes('.'));
      if (other === s) B.sel = null;
      else if (other && sink !== oSink) { const a = sink ? other : s, b = sink ? s : other; if (G.loops(B.w, a, b)) toast('That would make a loop. These puzzles don’t need one.'); else { B.w = Object.assign({}, B.w, { [b]: a }); Fun.sound('pick'); } B.sel = null; }
      else if (!other && sink && B.w[s]) { B.w = Object.assign({}, B.w); delete B.w[s]; }
      else B.sel = s;
      const won = G.check(B.p, B.w).every(r => r.got === r.want), first = won && !B.won; B.won = won;
      if (first) { const built = saved().built || {}; if (!built[B.p.id]) { save({ built: Object.assign({}, built, { [B.p.id]: 1 }) }); log('apply', 'gates'); } cheer(); }
      keep(paint);
    },
    labrow(d) { B.row = +d.n; keep(paint); },
    labtip() { B.tip = 1; paint(); },
    labclear() { puzzle(B.p.id); paint(); }
  };
  return { view, acts };
};

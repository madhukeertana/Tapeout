/* Engine: every decision the app makes, as plain functions with no page code.
   That keeps it easy to test (tests/engine.test.js) and to change. */
(function (root) {
  'use strict';
  const GAPS = [1, 2, 4, 14];               // reviews land 1, 3, 7 and 21 days after a topic is done
  const DAILY = 3;                          // most review items asked for in one go
  const EXAM_WINDOW = 10;                   // days before an exam when new topics pause
  const AWAY = 7;                           // days without study before comeback mode

  // ---------- dates, always local, as YYYY-MM-DD ----------
  const pad = n => String(n).padStart(2, '0');
  const day = d => { d = d ? new Date(d) : new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const at = s => new Date(s + 'T12:00:00');
  const add = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return day(d); };
  const diff = (a, b) => Math.round((at(a) - at(b)) / 864e5);   // a − b in days

  // ---------- content ----------
  function buildIndex(content, packs) {
    const subs = content.list.map(s => Object.assign({}, s, { topics: [] })), sub = {}, topics = {};
    subs.forEach((s, k) => { sub[s.id] = s; content.list[k].topics.forEach((t, i) => addTopic(s, t, s.id + '-' + (i + 1))); });
    function addTopic(s, t, id) {
      const o = Object.assign({ keys: [], p: [], trap: '' }, t, { id, sid: s.id });
      o.qs = (t.q || []).map((raw, i) => ({ id: id + '_' + i, raw }));
      topics[id] = o; s.topics.push(o);
    }
    for (const [pid, p] of Object.entries(packs || {})) {
      if (p.topic && topics[p.topic]) p.q.forEach((raw, i) => topics[p.topic].qs.push({ id: p.topic + '_' + pid + i, raw }));
      if (p.subject) {
        let s = sub[p.subject.id];
        if (!s) { s = sub[p.subject.id] = { id: p.subject.id, name: p.subject.name, term: 'Added by you', depth: 'standard', hue: 120, needs: [], why: p.subject.why || '', main: p.subject.main, iv: [], topics: [], added: 1 }; subs.push(s); }
        p.topics.forEach((t, i) => addTopic(s, Object.assign({ h: t.hours || 1.5 }, t), pid + '-' + (i + 1)));
      }
    }
    const all = Object.keys(topics), path = content.path.filter(id => topics[id]);
    return { subs, sub, topics, path: path.concat(all.filter(id => !path.includes(id))), projects: content.projects, roles: content.roles };
  }
  const rnd = (l, h) => l + Math.floor(Math.random() * (h - l + 1));
  function ask(q) {                         // turn stored question into one to show, with fresh numbers and order
    let a = q.raw;
    if (typeof a === 'function') for (let i = 0; i < 80; i++) { a = q.raw(rnd); if (new Set(a.slice(1, 5)).size === 4) break; }
    const o = a.slice(1, 5).map(String);
    for (let i = 3; i > 0; i--) { const j = rnd(0, i); [o[i], o[j]] = [o[j], o[i]]; }
    return { id: q.id, text: a[0], right: String(a[1]), why: a[5], opts: o };
  }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- topics ----------
  const T = (S, id) => S.topics[id] || {};
  const isDone = (S, id) => T(S, id).s === 'done';
  const mastered = (S, id) => isDone(S, id) && T(S, id).rev >= GAPS.length;
  const level = (S, id) => { const t = T(S, id); return t.s === 'done' ? .6 + .1 * Math.min(4, t.rev || 0) : t.s ? .1 * (t.step || 0) : 0; };
  const subjectLevel = (S, s) => s.topics.length ? s.topics.reduce((x, t) => x + level(S, t.id), 0) / s.topics.length : 0;
  const active = S => Object.keys(S.topics).find(id => S.topics[id].s === 'active');
  // a topic opens when the one before it in its subject is done, and each needed subject is at least half done
  function open(S, C, id) {
    const t = C.topics[id], s = C.sub[t.sid], i = s.topics.indexOf(t);
    if (T(S, id).s) return true;
    if (i > 0 && !isDone(S, s.topics[i - 1].id)) return false;
    return i > 0 || (s.needs || []).every(n => { const x = C.sub[n]; return !x || x.topics.filter(y => isDone(S, y.id)).length >= Math.min(3, x.topics.length / 2); });
  }
  const steps = t => t.p.length ? [0, 1, 2, 3, 4] : [0, 1, 3, 4];   // 0 check, 1 learn, 2 practise, 3 apply, 4 test
  const nextOf = (t, step) => steps(t).find(x => x > step);
  function doneTest(S, C, id) {             // this topic's questions plus up to two from earlier topics
    const own = shuffle(C.topics[id].qs).slice(0, 4);
    const old = shuffle(Object.keys(S.topics).filter(x => x !== id && isDone(S, x) && C.topics[x]).flatMap(x => C.topics[x].qs)).slice(0, 2);
    return shuffle(own.concat(old));
  }
  const passes = (right, n) => n > 0 && n - right <= (n >= 5 ? 1 : 0);   // always 80% or better

  // Which objectives to study now. Missed questions first, then the rest in teaching order, until the session is full.
  function studyPlan(S, C, id, minutes) {
    const t = C.topics[id], x = T(S, id), missed = new Set(x.missed || []), known = new Set(x.known || []);
    for (const q of t.qs) if ((S.mistakes[q.id] || {}).due) { missed.add(q.id); known.delete(q.id); }
    const all = (t.goals || []).map((g, i) => { const q = g.q.map(n => id + '_' + n); return Object.assign({ i }, g, { why: q.some(k => missed.has(k)) ? 'missed' : q.length && q.every(k => known.has(k)) ? 'known' : 'new' }); });
    const rank = { missed: 0, new: 1, known: 2 }, now = [], later = []; let left = minutes * 60;
    all.slice().sort((a, b) => rank[a.why] - rank[b.why] || a.i - b.i).forEach(g => {
      const fits = g.why !== 'known' && (!now.some(y => y.s) || (g.s || 0) <= left);
      if (fits) { now.push(g); left -= g.s || 0; } else later.push(g);
    });
    return { now, later, secs: now.reduce((n, g) => n + (g.s || 0), 0) };
  }

  // ---------- "teach me here": one short explanation, two questions, and a new explanation if either is wrong ----------
  const WAYS = [{ id: 'plain', name: 'In plain words' }, { id: 'picture', name: 'As an everyday picture' }, { id: 'steps', name: 'As a worked example' }], ROUND = 2;
  function wayOrder(S) {                    // start with the kind of explanation that has worked best for you, once there is enough to go on
    const w = (S.meta.ways || {}), tries = WAYS.reduce((n, x) => n + (w[x.id] || [0, 0])[1], 0), rate = i => { const [a, b] = w[WAYS[i].id] || [0, 0]; return (a + 1) / (b + 2); };
    return tries < 6 ? [0, 1, 2] : [0, 1, 2].sort((a, b) => rate(b) - rate(a) || a - b);
  }
  function lesson(S, C, id, g) {            // g is the objective number. Topics without written lessons are taught from their key points and problems.
    const t = C.topics[id], l = (t.lessons || [])[g];
    if (l) return { title: t.goals[g].t, rounds: wayOrder(S).map(i => ({ way: WAYS[i], text: l.ways[i] })), qs: l.q.map((raw, i) => ({ id: id + '_L' + g + 'q' + i, raw })) };
    const r = [{ way: { id: '', name: 'The key points' }, text: t.keys.map(k => '• ' + k).join('\n') }];
    if (t.p.length) r.push({ way: { id: '', name: 'As a worked example' }, text: t.p[0][1] + '\n\n' + t.p[0][2] });
    r.push({ way: { id: '', name: 'The common mistake, and a real use' }, text: (t.trap ? t.trap + '\n\n' : '') + (t.apply ? t.apply[0] + '\n\n' + t.apply[1] : t.keys[0]) });
    const q = shuffle(t.qs), qs = Array.from({ length: q.length < ROUND ? q.length : r.length * ROUND }, (_, i) => q[i % q.length]);   // few questions: go round again, never the same pair twice running
    return { title: t.name, rounds: q.length < ROUND ? r.slice(0, 1) : r, qs };
  }

  // ---------- doubts ----------
  const doubts = S => Object.entries((S.meta.doubts || {}).items || {}).map(([id, d]) => Object.assign({ id }, d)).sort((a, b) => a.at - b.at);
  const STOP = new Set('the and for are you your why how what when which does did was with that this from into have has had can not but get got its one two use used using work works mean means need needs still don dont understand confused about between difference then than them they there explain question doubt topic know really will would should could just like more'.split(' '));
  const SAME = { mux: 'multiplexer', muxes: 'multiplexer', kmap: 'karnaugh', ff: 'flipflop', fsm: 'machine', hexadecimal: 'hex', cla: 'lookahead' };
  const words = s => [...new Set(String(s).toLowerCase().replace(/flip[- ]?flops?/g, 'flipflop').replace(/k[- ]maps?/g, 'karnaugh').replace(/2['’]?s comp/g, 'two’s comp').replace(/[^a-z0-9]+/g, ' ').split(' ').map(w => SAME[w] || w).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.length > 4 ? w.replace(/(ing|ed|es|s|e)$/, '') : w))];
  let bag = null;                           // every lesson and topic as a set of words, built on the first search
  function matchDoubt(C, text, topic) {     // up to two places in the app that may answer a doubt
    if (!bag || bag.C !== C) {
      const a = []; for (const t of Object.values(C.topics)) (t.lessons || [null]).forEach((l, g) => a.push({ id: t.id, g, head: new Set(words(t.name + ' ' + (l ? t.goals[g].t : ''))), body: new Set(words(l ? l.ways.slice(0, 2).join(' ') : t.keys.join(' ') + ' ' + t.trap)) }));
      const df = {}; a.forEach(d => new Set([...d.head, ...d.body]).forEach(w => df[w] = (df[w] || 0) + 1)); bag = { C, a, df };
    }
    const q = words(text).filter(w => bag.df[w]); if (!q.length) return [];
    const val = w => Math.log(1 + bag.a.length / bag.df[w]), all = bag.a.map(d => ({ id: d.id, g: d.g, n: q.reduce((x, w) => x + val(w) * (d.head.has(w) ? 2 : d.body.has(w) ? 1 : 0), 0) + (d.id === topic ? .5 : 0) })).sort((x, y) => y.n - x.n);
    return all.filter(x => x.n >= 3.5 && x.n > all[0].n * .7).slice(0, 2);
  }

  // ---------- spaced reviews ----------
  function review(x, ok, today) {
    const rev = ok ? (x.rev || 0) + 1 : Math.max(0, (x.rev || 0) - 1);
    return Object.assign({}, x, { rev, miss: (x.miss || 0) + (ok ? 0 : 1), last: today, lastOk: ok, due: rev >= GAPS.length ? null : add(today, ok ? GAPS[rev] : 1) });
  }
  function due(S, C, today) {
    const a = [];
    for (const [id, t] of Object.entries(S.topics)) if (t.s === 'done' && t.due && t.due <= today && C.topics[id]) a.push({ kind: 'topic', id, due: t.due });
    for (const [id, m] of Object.entries(S.mistakes)) if (m.due && m.due <= today && findQ(C, id)) a.push({ kind: 'mistake', id, due: m.due });
    for (const d of doubts(S)) if (d.ans && d.due && d.due <= today) a.push({ kind: 'doubt', id: d.id, due: d.due });
    return a.sort((x, y) => x.due < y.due ? -1 : x.due > y.due ? 1 : 0);
  }
  const findQ = (C, qid) => { const t = C.topics[qid.slice(0, qid.lastIndexOf('_'))]; return t && t.qs.find(q => q.id === qid); };

  // ---------- log ----------
  const logItems = S => Object.values(S.log).flatMap(m => m.items || []).sort((a, b) => a.t - b.t);
  const within = (items, today, from, to) => items.filter(x => { const d = diff(today, day(x.t)); return d >= from && d < to; });
  const mins = a => a.reduce((n, x) => n + (x.min || 0), 0);
  function streak(S, today) {               // weeks in a row with at least two study days, kinder than a daily streak
    const days = new Set(logItems(S).map(x => day(x.t))); let n = 0;
    const wk = k => { let c = 0; for (let i = 0; i < 7; i++) if (days.has(add(today, -(k * 7 + i)))) c++; return c; };
    while (n < 200 && wk(n) >= 2) n++;
    return n;
  }

  // ---------- mode and plan rules ----------
  const exams = S => Object.values(S.events).filter(e => e.type === 'exam');
  function mode(S, today) {
    if (exams(S).some(e => { const d = diff(e.date, today); return d >= 0 && d <= EXAM_WINDOW; })) return 'exam';
    const l = logItems(S), last = l[l.length - 1];
    return last && diff(today, day(last.t)) >= AWAY ? 'comeback' : 'normal';
  }
  const passRate = a => { const r = a.filter(x => x.ok !== undefined); return r.length >= 5 ? r.filter(x => x.ok).length / r.length : null; };
  function rules(S, C, today) {
    const all = logItems(S), l = within(all, today, 0, 14), study = l.filter(x => x.min), learn = mins(l.filter(x => x.kind === 'learn')), tot = mins(l);
    const f = study.filter(x => x.focus), foc = f.length >= 4 ? f.reduce((n, x) => n + x.focus, 0) / f.length : null, pr = passRate(l), a = active(S), g = a ? (T(S, a).gates || []).filter(x => !x.pass).length : 0;
    const n = due(S, C, today).length;
    return [
      { id: 'backlog', on: n > 6, name: 'Reviews are piling up', why: n + ' items are due.', change: 'New topics wait until you are back to 6 or fewer.' },
      { id: 'watch', on: tot >= 120 && learn / tot > .4, name: 'Too much watching or reading', why: tot ? Math.round(learn / tot * 100) + '% of your last two weeks was learning. The aim is about a third.' : 'Not enough study logged yet.', change: 'Learning steps drop to 15 minutes, so more time goes to problems.' },
      { id: 'focus', on: foc !== null && foc < 2, name: 'Focus is dropping', why: foc === null ? 'Needs four sessions with a focus rating.' : 'Average focus is ' + foc.toFixed(1) + ' of 3.', change: 'Sessions shrink to 15 minutes.' },
      { id: 'forget', on: pr !== null && pr < .6, name: 'Forgetting too fast', why: pr === null ? 'Needs five reviews in two weeks.' : Math.round(pr * 100) + '% of recent reviews passed.', change: 'All due reviews come before any new topic.' },
      { id: 'stuck', on: g >= 2, name: 'Stuck on one topic', why: g ? 'The done test did not pass ' + g + ' time' + (g > 1 ? 's' : '') + '.' : 'No repeated failures.', change: 'Switch to the backup source and revisit the topic before this one.' }];
  }
  function block(S, C, today, kind) {
    const p = S.meta.profile || {}, st = (S.meta.style || {}).a || [], r = rules(S, C, today), on = id => r.find(x => x.id === id).on;
    let b = p.block || Math.min(30, +st[12] || 25);
    if (on('focus') || (kind === 'learn' && on('watch'))) b = Math.min(b, 15);
    return b;
  }

  // ---------- projects ----------
  const P = (S, id) => S.projects[id] || { done: [] };
  const finished = (S, id) => !!P(S, id).finished;
  function projectOpen(S, C, p) { return p.needs.every(id => !C.topics[id] || isDone(S, id)) && (p.after || []).every(id => finished(S, id)); }
  function projectTask(S, C) {
    const p = C.projects.filter(p => !finished(S, p.id) && projectOpen(S, C, p)).sort((a, b) => (P(S, b.id).done.length ? 1 : 0) - (P(S, a.id).done.length ? 1 : 0) || (b.flagship || 0) - (a.flagship || 0))[0];
    if (!p) return null;
    const i = p.tasks.findIndex((_, k) => !P(S, p.id).done.includes(k));
    return { p, i };
  }

  // ---------- the one next step ----------
  function next(S, C, today) {
    const st = (S.meta.style || {}).a || [];
    if (st.filter(x => x != null).length < 13) return { type: 'style', title: 'Find your study style', sub: '13 quick situations. Your plan is built from them.', min: 3, href: '#style' };
    const m = mode(S, today), d = due(S, C, today), r = rules(S, C, today), on = id => r.find(x => x.id === id).on, a = active(S);
    if (m === 'comeback') return { type: 'comeback', title: 'Welcome back. One small thing.', sub: d.length ? 'A single review. Nothing has piled up against you.' : 'Look at your current topic for 10 minutes.', min: 10, href: d.length ? '#review' : a ? '#t-' + a : '#learn', limit: 1 };
    if (d.length) return { type: 'review', title: 'Recall ' + Math.min(d.length, DAILY) + ' thing' + (Math.min(d.length, DAILY) > 1 ? 's' : '') + ' from memory', sub: d.length > DAILY ? 'Only ' + DAILY + ' now. The other ' + (d.length - DAILY) + ' can wait.' : 'Notes closed. Then you are free to move on.', min: Math.min(d.length, DAILY) * 4, href: '#review', limit: DAILY };
    if (m === 'exam') return { type: 'exam', title: 'Study for your exam', sub: 'New topics are paused. Your short reviews carry on, and the plan restarts after the exam.', min: 25, href: '#calendar' };
    const q = doubts(S).find(x => !x.ans && x.tried !== today && day(x.at) < today);   // yesterday's doubts, one at a time, before anything new
    if (q) return { type: 'doubt', id: q.id, title: 'Clear up a doubt', sub: q.text, min: 10, href: '#d-' + q.id };
    if (a) {
      const t = C.topics[a], s = T(S, a).step || 0;
      if (t) return { type: 'topic', id: a, title: ['Check what you know: ', 'Learn: ', 'Practise: ', 'Apply: ', 'Prove it: '][s] + t.name, sub: ['Two questions before any teaching.', 'One idea from one source.', 'Solve with notes closed.', 'One unfamiliar problem.', 'Pass this without notes to finish the topic.'][s], min: s === 0 ? 5 : s === 4 ? 10 : block(S, C, today, s === 1 ? 'learn' : ''), href: '#t-' + a };
    }
    const lastDone = Object.values(S.topics).reduce((x, t) => t.doneAt > x ? t.doneAt : x, 0), pt = projectTask(S, C);
    if (pt && logItems(S).filter(x => x.kind === 'project' && x.t > lastDone).length < 2) return { type: 'project', id: pt.p.id, title: pt.p.tasks[pt.i], sub: 'Project: ' + pt.p.name, min: block(S, C, today), href: '#p-' + pt.p.id };
    if (on('backlog')) return { type: 'review', title: 'Clear a few reviews', sub: '', min: 10, href: '#review', limit: DAILY };
    const n = C.path.find(id => T(S, id).s !== 'done' && open(S, C, id));
    if (n) return { type: 'new', id: n, title: (T(S, n).s === 'parked' ? 'Pick up again: ' : 'Start: ') + C.topics[n].name, sub: C.sub[C.topics[n].sid].name, min: 5, href: '#t-' + n };
    return { type: 'end', title: 'Roadmap complete', sub: 'Keep interview practice and applications going.', min: 0, href: '#career' };
  }

  // ---------- pace, roles, report ----------
  function pace(S, C, today) {
    const p = S.meta.profile || {}, weeks = Math.max(0, diff(p.target || '2029-08-01', today) / 7), have = weeks * (p.hours || 4) * .8;
    let need = 0;
    for (const id of C.path) if (!isDone(S, id)) need += C.topics[id].h * (1 - .2 * (T(S, id).step || 0)) + .4;
    for (const q of C.projects) if (!finished(S, q.id)) need += (q.tasks.length - P(S, q.id).done.length) * .5;
    return { weeks: Math.round(weeks), have: Math.round(have), need: Math.round(need), ok: have >= need };
  }
  function roles(S, C) {
    return C.roles.map(r => {
      let a = 0, b = 0; const gaps = [];
      for (const [sid, w] of Object.entries(r.w)) { const s = C.sub[sid], l = s ? subjectLevel(S, s) : 0; a += l * w; b += w; if (l < .5) gaps.push([w, s ? s.name : sid]); }
      const e = C.projects.filter(p => p.roles.includes(r.id) && P(S, p.id).fun).map(p => P(S, p.id).fun);
      return { id: r.id, name: r.name, does: r.does, ready: a / b, fun: e.length ? e.reduce((x, y) => x + y, 0) / e.length : null, rated: e.length, gaps: gaps.sort((x, y) => y[0] - x[0]).map(x => x[1]) };
    });
  }
  function bestRole(list) {                 // needs at least three rated projects before it says anything
    const n = list.reduce((x, r) => Math.max(x, r.rated), 0);
    if (n < 3) return null;
    return list.filter(r => r.fun).sort((a, b) => (b.fun / 5 * .6 + b.ready * .4) - (a.fun / 5 * .6 + a.ready * .4))[0];
  }
  function report(S, C, today) {
    const all = logItems(S), now = within(all, today, 0, 28), old = within(all, today, 28, 56), f = a => ({ min: mins(a), days: new Set(a.map(x => day(x.t))).size, pass: passRate(a), n: a.filter(x => x.min).length });
    const doneNow = Object.keys(S.topics).filter(id => isDone(S, id) && C.topics[id] && S.topics[id].doneAt && diff(today, day(S.topics[id].doneAt)) < 28);
    const forgot = Object.keys(S.topics).filter(id => isDone(S, id) && C.topics[id] && S.topics[id].lastOk === false);
    return { now: f(now), old: f(old), done: doneNow, forgot, enough: f(now).n >= 5 };
  }
  function effect(S, id, today) {           // two weeks before a rule switched on against the two after
    const r = (S.meta.rules || {})[id]; if (!r) return null;
    const l = logItems(S), g = diff(today, r); if (g < 14) return { wait: 14 - g };
    const b = passRate(within(l, r, 0, 14)), a = passRate(l.filter(x => { const d = diff(day(x.t), r); return d > 0 && d <= 14; }));
    return a === null || b === null ? { few: 1 } : { before: b, after: a };
  }

  // ---------- points, stages and badges: worked out from real study, never bought with clicks ----------
  const STAGES = [['Sand', 0], ['Ingot', 100], ['Wafer', 500], ['Patterned wafer', 1500], ['Wired wafer', 3500], ['Tested die', 6000], ['Packaged chip', 9000]];
  function progress(S, C) {                 // 100 a topic, 10 a passed review, 15 a project task, 100 a finished project
    const pts = Object.keys(S.topics).filter(id => C.topics[id] && S.topics[id].doneAt).length * 100 + logItems(S).filter(x => x.kind === 'review' && x.ok).length * 10 +
      C.projects.reduce((n, p) => n + P(S, p.id).done.length * 15 + (finished(S, p.id) ? 100 : 0), 0);
    let i = 0; while (i + 1 < STAGES.length && pts >= STAGES[i + 1][1]) i++;
    const up = STAGES[i + 1];
    return { pts, i, name: STAGES[i][0], next: up ? up[0] : null, left: up ? up[1] - pts : 0, part: up ? (pts - STAGES[i][1]) / (up[1] - STAGES[i][1]) : 1 };
  }
  function badges(S, C, today) {            // once recorded in meta.badges.got, a badge is kept
    const got = (S.meta.badges || {}).got || [], done = Object.keys(S.topics).filter(id => C.topics[id] && S.topics[id].doneAt), l = logItems(S);
    return [
      ['first', 'First light', 'Finish your first topic', 'spark', 38, done.length, 1],
      ['clock', 'Steady clock', 'Study four good weeks in a row', 'sta', 190, streak(S, today), 4],
      ['sharp', 'Clean first pass', 'Pass a topic’s test on the first try', 'bolt', 60, done.filter(id => ((S.topics[id].gates || [])[0] || {}).pass).length, 1],
      ['recall', 'Non-volatile', 'Pass 25 reviews', 'loop', 270, l.filter(x => x.kind === 'review' && x.ok).length, 25],
      ['bugs', 'Bug squasher', 'Fix 10 mistakes for good', 'bug', 14, Object.values(S.mistakes).filter(m => m.rev >= GAPS.length).length, 10],
      ['curious', 'Good question', 'Answer five of your own doubts', 'ask', 220, doubts(S).filter(d => d.ans).length, 5],
      ['block', 'Block powered', 'Finish every topic in one subject', 'chip', 160, Math.max(0, ...C.subs.map(s => s.topics.length ? s.topics.filter(t => T(S, t.id).doneAt).length / s.topics.length : 0)), 1],
      ['build', 'It works on hardware', 'Finish a project', 'tool', 95, C.projects.filter(p => finished(S, p.id)).length, 1],
      ['talk', 'Clear signal', 'Try 10 interview questions', 'talk', 338, Object.keys(S.meta.interview || {}).length, 10],
      ['nand', 'NAND is enough', 'Build all five circuits in the gate playground', 'dig', 25, Object.keys((S.meta.lab || {}).built || {}).length, 5],
      ['half', 'Half the chip', 'Light half of all topics', 'phy', 300, done.length, Math.ceil(C.path.length / 2)]
    ].map(([id, name, how, icon, hue, have, need]) => ({ id, name, how, icon, hue, have: Math.min(have, need), need, on: have >= need || got.includes(id) }));
  }

  // ---------- content packs ----------
  function checkPack(p, C) {                // returns a list of problems, empty when the pack is fine
    const e = [], str = x => typeof x === 'string' && x.trim();
    const qs = (a, w) => { if (!Array.isArray(a) || !a.length) return e.push(w + ' needs a list of questions, "q".'); a.forEach((q, i) => { if (!Array.isArray(q) || q.length !== 6 || !q.every(str)) e.push(w + ', question ' + (i + 1) + ': needs 6 texts (question, right answer, three wrong, reason).'); else if (new Set(q.slice(1, 5)).size < 4) e.push(w + ', question ' + (i + 1) + ': two answers are the same.'); }); };
    if (!p || typeof p !== 'object') return ['This is not a content pack.'];
    if (p.topic) { if (!C.topics[p.topic]) e.push('There is no topic "' + p.topic + '".'); qs(p.q, 'The pack'); return e; }
    if (!p.subject || !str(p.subject.id) || !/^[a-z0-9]{1,12}$/.test(p.subject.id)) return ['It needs "topic", or a "subject" with a short lower-case id.'];
    if (!C.sub[p.subject.id] && !str(p.subject.name)) e.push('A new subject needs a name.');
    if (!Array.isArray(p.topics) || !p.topics.length) return e.concat('It needs a list of "topics".');
    p.topics.forEach((t, i) => {
      const w = 'Topic ' + (i + 1); if (!t || !str(t.name)) return e.push(w + ' needs a name.');
      if (!Array.isArray(t.keys) || !t.keys.length || !t.keys.every(str)) e.push(w + ' needs "keys", a list of texts.');
      if (t.p && !(Array.isArray(t.p) && t.p.every(x => Array.isArray(x) && x.length === 3 && x.every(str)))) e.push(w + ': each problem in "p" needs a level, a problem and a solution.');
      if (!Array.isArray(t.apply) || t.apply.length !== 2 || !t.apply.every(str)) e.push(w + ' needs "apply", a problem and its solution.');
      qs(t.q, w);
    });
    return e;
  }

  const api = { GAPS, DAILY, day, at, add, diff, buildIndex, ask, shuffle, isDone, mastered, level, subjectLevel, active, open, studyPlan, wayOrder, lesson, ROUND, doubts, matchDoubt, steps, nextOf, doneTest, passes, review, due, findQ, logItems, streak, mode, rules, block, finished, projectOpen, projectTask, next, pace, roles, bestRole, report, effect, STAGES, progress, badges, checkPack };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);

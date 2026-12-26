/* App: draws the screens and handles taps. Decisions live in engine.js, saving in store.js. */
(() => {
'use strict';
const E = window.Engine, Fun = window.Fun, St = window.Store, S = St.S, $ = i => document.getElementById(i), app = $('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const url = u => /^https:\/\//.test(u || '') ? esc(u) : '';
const link = r => !r ? '' : url(r.u) ? `<a href="${url(r.u)}" target="_blank" rel="noopener">${esc(r.t)}</a>` : esc(r.t);
const today = () => E.day(), nice = (s, o) => E.at(s).toLocaleDateString('en-IN', o || { weekday: 'short', day: 'numeric', month: 'short' });
const pct = x => Math.round(x * 100) + '%', plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
let C = E.buildIndex(TAPEOUT, S.packs), route = '', Z = null, ui = {}, stale = false;
const prof = () => Object.assign({ hours: 4, days: [1, 3, 5, 6], time: '19:00', target: '2029-08-01' }, S.meta.profile), setMeta = (k, d) => St.put('meta', k, d);

// ---------- drafts: anything half typed survives a reload ----------
let drafts = {}; try { drafts = JSON.parse(localStorage.getItem('tapeout-drafts')) || {}; } catch (e) {}
const saveDrafts = () => { try { localStorage.setItem('tapeout-drafts', JSON.stringify(drafts)); } catch (e) {} };
const area = (id, ph, label) => `<label>${label}<textarea id="${esc(id)}" data-draft placeholder="${esc(ph)}">${esc(drafts[id])}</textarea></label>`;
const take = id => { const v = (drafts[id] || '').trim(); delete drafts[id]; saveDrafts(); return v; };

// ---------- timer and study log ----------
let since = Date.now(), clock = null; try { clock = JSON.parse(localStorage.getItem('tapeout-clock')); } catch (e) {}
const keepClock = () => { try { localStorage.setItem('tapeout-clock', JSON.stringify(clock)); } catch (e) {} };
function startClock(min, kind, ref) { if (clock) return; clock = { t: Date.now(), min, kind, ref }; keepClock(); tick(); }
function tick() {
  const b = $('timer'); b.hidden = !clock; if (!clock) return;
  const s = Math.floor((Date.now() - clock.t) / 1000), left = clock.min * 60 - s, a = Math.abs(left);
  if (!b.firstChild) b.innerHTML = '<span></span><button data-act="stop">Finish</button>';
  b.style.setProperty('--p', Math.min(1, s / (clock.min * 60)).toFixed(3));
  b.firstChild.textContent = (left < 0 ? '+' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0');
  if (left <= 0 && !clock.rang) { clock.rang = 1; keepClock(); toast('Time is up. Finish this thought, then take a break.'); }
}
setInterval(tick, 1000);
function log(kind, ref, extra) {
  const it = Object.assign({ t: Date.now(), kind, ref }, extra);
  if (clock) { it.min = Math.min(90, Math.max(1, Math.round((it.t - clock.t) / 6e4))); clock = null; keepClock(); $('timer').hidden = true; }
  else { const m = Math.min(45, Math.round((it.t - since) / 6e4)); if (m) it.min = m; }     // no timer: count time on this screen, 45 minutes at most
  since = it.t;
  const k = today().slice(0, 7), m = S.log[k] || { items: [] }; St.put('log', k, { items: m.items.concat(it) });
  const old = S.meta.rules || {}, now = Object.assign({}, old); let ch = false;     // remember when each plan rule first switched on
  E.rules(S, C, today()).forEach(r => { if (r.on && !now[r.id]) { now[r.id] = today(); ch = true; } }); if (ch) setMeta('rules', now);
  keepBadges();
  if (it.min >= 5) setTimeout(() => toast('How was your focus?<br>' + ['Drifting', 'Okay', 'Locked in'].map((x, i) => `<button data-act="focus" data-t="${it.t}" data-v="${i + 1}">${x}</button>`).join(''), 9000), 500);
}
const badgeS = () => Object.assign({ got: [], seen: [] }, S.meta.badges);
function keepBadges(seen) { const o = badgeS(), got = E.badges(S, C, today()).filter(b => b.on).map(b => b.id), n = { got, seen: seen ? got : o.seen }; if (n.got.length !== o.got.length || n.seen.length !== o.seen.length) setMeta('badges', n); }
let host = null; function look() { const l = S.meta.look || {}, r = document.documentElement; Fun.soundOn = !!l.sound; if (l.theme) { host = host || { was: r.dataset.theme }; r.dataset.theme = l.theme; } else if (host) { if (host.was) r.dataset.theme = host.was; else delete r.dataset.theme; host = null; } }
let tt; function toast(h, ms) { const t = $('toast'); t.innerHTML = h; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms || 3800); }

// ---------- quiz, used everywhere ----------
function quiz(qs, onEnd, o) { Z = Object.assign({ list: qs.map(E.ask), i: 0, pick: null, shown: false, res: [], onEnd, at: route }, o); paint(); }
function quizHTML() {
  const q = Z.list[Z.i], r = Z.res[Z.i], t = C.topics[q.id.slice(0, q.id.lastIndexOf('_'))];
  let run = 0; for (let i = Z.res.length - 1; i >= 0 && Z.res[i].ok; i--) run++;
  const mood = !Z.shown ? 'think' : r.ok ? 'joy' : 'oops';
  return `<div class="stack quiz ${Z.shown ? 'shown' : ''}"><div class="qtop">${Fun.bit(mood)}<div class="stack" style="gap:9px;flex:1"><div class="row sp"><span class="sm"><b>${Z.i + 1} of ${Z.list.length}</b>${Z.mixed && t ? ` <span class="mut">${esc(t.name)}</span>` : ''}</span>${run > 1 ? `<span class="tag run">${run} in a row</span>` : ''}</div><div class="pips" aria-hidden="true">${Z.list.map((_, i) => `<i class="${Z.res[i] ? Z.res[i].ok ? 'y' : 'n' : i === Z.i ? 'c' : ''}"></i>`).join('')}</div></div></div>
  <h2>${esc(q.text)}</h2><div class="stack" style="gap:10px">${q.opts.map((x, i) => `<button class="opt ${Z.shown ? x === q.right ? 'r' : i === Z.pick ? 'w' : '' : ''}" data-act="pick" data-i="${i}" ${Z.shown ? 'disabled' : ''} aria-pressed="${!Z.shown && Z.pick === i}"><kbd aria-hidden="true">${Z.shown && x === q.right ? '✓' : Z.shown && i === Z.pick ? '✕' : 'ABCD'[i]}</kbd><span>${esc(x)}</span></button>`).join('')}</div>
  ${Z.shown ? `<div class="softbox stack"><p><b class="${r.ok ? 'good' : 'bad'}">${r.ok ? r.sure ? 'Right.' : 'Right, though you were guessing.' : 'Not this time.'}</b> ${esc(q.why)}</p>${r.ok || Z.noBook ? '' : area('think', 'I thought…', 'What were you thinking? This goes in your mistake book.')}</div><button class="go" data-act="qnext">${Z.i + 1 < Z.list.length ? 'Next' : 'Finish'}</button>`
  : `<div class="row"><button class="go" data-act="answer" data-sure="1" ${Z.pick === null ? 'disabled' : ''}>I’m sure</button><button data-act="answer" ${Z.pick === null ? 'disabled' : ''}>I’m guessing</button><button class="quiet" data-act="answer" data-idk="1">I don’t know</button></div><p class="mut sm keys">Keyboard: 1 to 4 to choose, Enter if you’re sure, G if you’re guessing.</p>`}</div>`;
}
function saveMistake(q, r, think) { const m = S.mistakes[q.id] || { n: 0 }; St.put('mistakes', q.id, { n: m.n + 1, rev: 0, due: E.add(today(), 1), at: Date.now(), text: q.text, right: q.right, pick: r.pick, why: q.why, sure: r.sure, think: think || m.think || '' }); }

// ---------- pieces ----------
const icon = { today: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/>', learn: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 2v4M14 2v4M10 18v4M14 18v4M2 10h4M2 14h4M18 10h4M18 14h4"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', build: '<path d="M14 6a4 4 0 0 0 5 5l-8.500 8.500a2.800 2.800 0 0 1-4-4L15 7M14 6l3-3 4 4-2 4"/>', career: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>' };
const tabs = [['today', 'Today'], ['learn', 'Learn'], ['calendar', 'Calendar'], ['build', 'Build'], ['career', 'Career']];
const seg = (a, cur) => `<nav class="seg" aria-label="Sections">${a.map(x => `<a href="#${x[0]}" ${x[0] === cur ? 'aria-current="page"' : ''}>${x[1]}</a>`).join('')}</nav>`;
const learnSeg = c => seg([['learn', 'Roadmap'], ['doubts', 'Doubts'], ['mistakes', 'Mistake book'], ['gates', 'Gates']], c), careerSeg = c => seg([['career', 'Interview'], ['resume', 'Resume'], ['internships', 'Internships'], ['certificates', 'Certificates'], ['roles', 'Role finder']], c), meSeg = c => seg([['me', 'Plan'], ['style', 'Study style'], ['shelf', 'Badges'], ['report', 'Monthly check'], ['content', 'Add content'], ['data', 'Settings']], c);
function die() {
  const a = E.active(S);
  return `<div class="die" id="die"><div class="floor">${C.subs.map(s => `<a class="blk ${s.depth === 'core' ? 'core' : ''} ${s.topics.every(t => E.isDone(S, t.id)) ? 'full' : ''}" style="--h:${+s.hue || 0}" href="#s-${esc(s.id)}" aria-label="${esc(s.name)}, ${pct(E.subjectLevel(S, s))} complete">${s.depth === 'core' ? Fun.glyph(s.id) : ''}<b>${esc(s.name)}</b><span class="cells">${s.topics.map(t => `<i class="${t.id === a ? 'now' : ''}" style="--v:${E.level(S, t.id).toFixed(2)}"></i>`).join('')}</span></a>`).join('')}<span class="mark">Tapeout<br>${esc(prof().target.slice(0, 4))}</span></div></div>`;
}
// study days as a logic signal: high on days you studied, low on days you did not
function wave() {
  const N = 14, W = 20, days = new Set(E.logItems(S).map(x => E.day(x.t))), d = Array.from({ length: N }, (_, i) => days.has(E.add(today(), i - N + 1))), y = v => v ? 6 : 34, n = d.filter(Boolean).length;
  return `<div class="wave"><svg viewBox="0 0 ${N * W} 40" preserveAspectRatio="none" role="img" aria-label="You studied on ${n} of the last 14 days">${d.map((_, i) => i ? `<path class="grid" d="M${i * W} 0v40"/>` : '').join('')}<path class="sig" pathLength="1" d="M0 ${y(d[0])}${d.map((v, i) => (i ? `V${y(v)}` : '') + `H${(i + 1) * W}`).join('')}"/></svg><div class="row sp sm mut"><span>Studied ${n} of the last 14 days</span><span>Today ${d[N - 1] ? 'is a 1' : 'is a 0 so far'}</span></div></div>`;
}
function stage() {
  const g = E.progress(S, C), b = E.badges(S, C, today()).filter(x => x.on), fresh = b.filter(x => !badgeS().seen.includes(x.id)).length;
  return `<a class="stage" href="#shelf"><span class="wafer s${g.i}" aria-hidden="true"></span><span class="stack" style="gap:7px;flex:1"><span class="row sp"><b>${g.name}</b>${fresh ? `<span class="tag hot">${plural(fresh, 'new badge')}</span>` : `<span class="mut sm">${g.pts} points</span>`}</span><span class="bar"><i style="width:${pct(g.part)}"></i></span><span class="mut sm">${g.next ? `${g.left} points to ${g.next.toLowerCase()}` : 'Fully packaged. Go and ship.'}</span></span></a>`;
}
const says = n => ({ style: 'Hi, I’m Bit! There’s nothing on me yet. Shall we fix that?', comeback: 'You’re back! I kept your cells warm.', review: 'Memory needs a refresh now and then. Mine too.', exam: 'Exam mode. I’ll just hum quietly.', doubt: 'You asked a good question. Let’s settle it.', new: 'Ooh, a fresh block. I’ve got room for it.', project: 'Time to build something real.', end: 'Look at me. Fully lit!' })[n.type] || ['Two quick questions, no pressure.', 'One idea. That’s all I need today.', 'Notes closed. You’ve got this.', 'A strange new problem? My favourite.', 'Prove it, and I light up a cell.'][(S.topics[n.id] || {}).step || 0];
const go = (h, t) => `<a class="btn go" href="${h}">${t}</a>`;

// ---------- screens ----------
const V = {};
V.today = () => {
  const n = E.next(S, C, today()), p = E.pace(S, C, today()), w = E.logItems(S).filter(x => E.diff(today(), E.day(x.t)) < 7), m = w.reduce((a, x) => a + (x.min || 0), 0), d = E.due(S, C, today()).length;
  const nm = prof().name, h = new Date().getHours(), done = Object.keys(S.topics).filter(i => E.isDone(S, i)).length, on = E.rules(S, C, today()).filter(r => r.on), app = soon();
  return `<div class="wrap gap in"><div class="hero"><div class="stack"><h1>${h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}${nm ? ', ' + esc(nm.split(' ')[0]) : ''}</h1><div class="hello"><p class="say" id="say" aria-live="polite">${says(n)}</p><button class="poke" data-act="poke" aria-label="Bit, your study chip. Press for a joke or a fact">${Fun.bit(h < 5 || h > 22 ? 'sleep' : n.type === 'comeback' || n.type === 'end' ? 'joy' : 'happy')}</button></div>
  <div class="next"><svg class="trace" viewBox="0 0 240 200" aria-hidden="true"><path d="M240 30H170l-30 30v40l-30 30H60"/><path d="M240 60h-50l-24 24v50l-36 36H90"/><path d="M240 110h-30l-20 20v70"/><path class="p" pathLength="100" d="M240 30H170l-30 30v40l-30 30H60"/><path class="p b" pathLength="100" d="M240 60h-50l-24 24v50l-36 36H90"/><circle cx="56" cy="130" r="4"/><circle cx="86" cy="170" r="4"/></svg><p class="mut">Your next step${n.min ? ', about ' + n.min + ' minutes' : ''}</p><h2>${esc(n.title)}</h2><p class="mut">${esc(n.sub)}</p><button class="go" data-act="start">${n.type === 'comeback' ? 'Ease back in' : n.type === 'exam' ? 'See my calendar' : 'Start'}</button></div>
  <div class="stats"><div><div class="big">${(m / 60).toFixed(1)}<span class="mut" style="font-size:.55em"> / ${prof().hours} h</span></div><p class="sm mut">this week</p></div><div><div class="big">${d}</div><p class="sm mut">to review</p></div><div><div class="big">${E.streak(S, today())}</div><p class="sm mut">good weeks in a row</p></div></div>${wave()}</div>
  <div class="stack">${die()}${stage()}<p class="mut sm">${done ? `${done} of ${C.path.length} topics lit. ` : 'Your chip is dark for now. Each topic you finish lights a cell. '}${p.ok ? `You have about ${Math.max(0, p.have - p.need)} hours to spare before ${nice(prof().target, { month: 'long', year: 'numeric' })}.` : `At this pace you are about ${p.need - p.have} hours short, so choose what to skip or add time.`}</p></div></div>
  ${on.length ? `<div class="softbox stack"><h3>Your plan has changed</h3>${on.map(r => `<p><b>${r.name}.</b> ${r.why} ${r.change}</p>`).join('')}</div>` : ''}
  ${app.length ? `<div class="stack"><h2>Apply soon</h2><div class="list">${app.map(i => `<a class="item" href="#internships"><div><b>${esc(i.name)}</b><br><span class="mut sm">Usually opens ${nice(i.apply + '-01', { month: 'long', year: 'numeric' })}</span></div><span class="tag hot">Get ready</span></a>`).join('')}</div></div>` : ''}</div>`;
};
const soon = () => TAPEOUT.internships.filter(i => { const d = E.diff(i.apply + '-01', today()); return d > -45 && d < 75 && !(S.career[i.id] || {}).status; });

const cells = (s, a) => `<span class="cells" style="--h:${+s.hue || 0}">${s.topics.map(t => `<i class="${t.id === a ? 'now' : ''}" style="--v:${E.level(S, t.id).toFixed(2)}"></i>`).join('')}</span>`;
V.learn = () => {
  const a = E.active(S);
  return `<div class="wrap gap in"><div class="stack">${learnSeg('learn')}<h1>Your roadmap</h1><p class="mut">Work on one topic at a time. A topic is finished only when you pass its test without notes.</p></div>
  <div class="tiles">${C.subs.map(s => { const op = E.open(S, C, s.topics[0].id), n = s.topics.filter(t => E.isDone(S, t.id)).length; return `<a class="card tile" href="#s-${esc(s.id)}" style="--c:oklch(.7 .15 ${+s.hue || 0})"><div class="row sp"><span class="ico" style="--h:${+s.hue || 0}">${Fun.glyph(s.id)}</span>${a && C.topics[a] && C.topics[a].sid === s.id ? '<span class="tag hot">Now</span>' : n === s.topics.length ? '<span class="tag ok">Done</span>' : op ? '' : '<span class="tag">Later</span>'}</div><h3>${esc(s.name)}</h3><p class="mut sm">${esc(s.term)}. ${n} of ${plural(s.topics.length, 'topic')}</p>${cells(s, a)}</a>`; }).join('')}</div></div>`;
};
V.s = id => {
  const s = C.sub[id]; if (!s) return V.learn(); const ps = C.projects.filter(p => p.subjects.includes(id)), miss = (s.needs || []).map(n => C.sub[n]).filter(Boolean);
  return `<div class="wrap gap in"><div class="stack"><a href="#learn" class="mut">Roadmap</a><div class="row" style="flex-wrap:nowrap;gap:16px"><span class="ico big" style="--h:${+s.hue || 0}">${Fun.glyph(s.id)}</span><h1>${esc(s.name)}</h1></div><p>${esc(s.why)}</p>${miss.length && !E.open(S, C, s.topics[0].id) ? `<p class="mut">Opens after the first topics of ${miss.map(x => esc(x.name)).join(' and ')}.</p>` : ''}</div>
  <div class="two"><div class="stack"><h2>Topics</h2><div class="path" style="--h:${+s.hue || 0}">${s.topics.map((t, i) => { const x = S.topics[t.id] || {}, op = E.open(S, C, t.id), off = k => [0, 30, 60, 30][k % 4], a = off(i) + 25, b = off(i + 1) + 25, nx = s.topics[i + 1], wire = nx ? `<svg class="wire ${x.s === 'done' ? 'lit' : ''} ${nx.id === E.active(S) ? 'flow' : ''}" viewBox="0 0 120 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${a} 0V30L${b} 70V100"/></svg>` : ''; return `<a class="stop ${x.s === 'done' ? 'done' : x.s === 'active' ? 'act' : op ? '' : 'shut'}" href="#t-${t.id}" style="--x:${off(i)}px">${wire}<span class="node" aria-hidden="true">${x.s === 'active' ? Fun.bit('happy') : x.s === 'done' ? E.mastered(S, t.id) ? '★' : '✓' : i + 1}</span><div><b>${esc(t.name)}</b><br><span class="mut sm">${E.mastered(S, t.id) ? 'Mastered' : x.s === 'done' ? 'Done. Next review ' + nice(x.due) : x.s === 'active' ? 'In progress' : x.s === 'parked' ? 'Parked' : 'About ' + t.h + ' hours'}</span></div>${op ? '' : '<span class="tag">Locked</span>'}</a>`; }).join('')}</div></div>
  <div class="stack"><h2>Resources</h2><div class="softbox stack"><p><b>Main source</b><br>${link(s.main) || 'Not set'}</p>${s.practice ? `<p><b>Practice</b><br>${link(s.practice)}</p>` : ''}${s.book ? `<p><b>Book</b><br>${link(s.book)}</p>` : ''}${s.backup ? `<details><summary>I’m stuck, show the backup</summary><p>${link(s.backup)}</p></details>` : ''}</div>
  ${ps.length ? `<h2>Projects</h2><div class="list">${ps.map(p => `<a class="item" href="#p-${p.id}"><div><b>${esc(p.name)}</b><br><span class="mut sm">${esc(p.why)}</span></div></a>`).join('')}</div>` : ''}</div></div></div>`;
};
const clockTime = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
function goalsHTML(t, s, b) {
  const x = S.topics[t.id] || {}, teach = (g, label) => `<button class="mini" data-act="teach" data-id="${t.id}" data-g="${g}">${label}</button>`;
  if (!t.goals) { const u = s.find ? { t: 'Search for this topic in the course', u: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(s.find + ' ' + t.name) } : s.main; return `<div class="stack"><h2>Learn this in ${b} minutes</h2><p>By the end, you should be able to explain each of these:</p><ul>${t.keys.map(k => `<li>${esc(k)}</li>`).join('')}</ul><p>${link(u) || 'Use your main source.'}</p><p class="mut sm">Exact videos are not picked for this topic yet.</p><div class="softbox stack"><p><b>Would you rather learn it here?</b> Read a short explanation and answer two questions. If you miss one, it is explained another way.</p><div>${teach(0, x.taught ? 'Teach me again' : 'Teach me here')}</div></div></div>`; }
  const p = E.studyPlan(S, C, t.id, b), tag = { missed: '<span class="tag hot">You missed this</span>', known: '<span class="tag ok">You know this</span>', new: '' };
  const row = (g, n) => `<div class="item goal">${n ? `<span class="num">${n}</span>` : ''}<div><b>${esc(g.t)}</b> ${(x.taught || {})[g.i] ? '<span class="tag ok">Learned here</span>' : tag[g.why]}<br>${g.id ? `<a href="https://www.youtube.com/watch?v=${encodeURIComponent(g.id)}" target="_blank" rel="noopener">${esc(g.v)}</a> <span class="mut sm">${clockTime(g.s)}</span>` : '<span class="mut">No video for this one</span>'}<div class="under">${teach(g.i, (x.taught || {})[g.i] ? 'Teach me again' : 'Teach me here instead')}</div></div></div>`;
  return `<div class="stack"><h2>${p.now.length ? `Learn ${p.now.length === 1 ? 'this' : 'these ' + p.now.length} now, ${Math.round(p.secs / 60)} minutes of video` : 'You already know this part'}</h2><p>Watch the video, or choose “Teach me here” for a short explanation and two questions. By the end, you can:</p><div class="list">${p.now.map((g, i) => row(g, i + 1)).join('')}</div>${p.later.length ? `<details><summary>Not needed now (${p.later.length})</summary><div class="list">${p.later.map(g => row(g)).join('')}</div></details>` : ''}</div>`;
}
// the short lesson: explain, ask two questions, explain another way
function teachHTML(t) {
  const l = ui.tl, L = l.L, n = L.rounds.length, r = L.rounds[l.r], para = `<div class="para">${esc(r.text)}</div>`;
  const vid = (t.goals || [])[l.g], plan = t.goals ? E.studyPlan(S, C, t.id, E.block(S, C, today(), 'learn')).now.filter(g => !((S.topics[t.id] || {}).taught || {})[g.i]) : [];
  const back = '<button class="quiet" data-act="tlend">Back to the topic</button>';
  if (l.st === 'pass') return `<div class="stack"><span class="tag ok" style="justify-self:start">Learned</span><h2>You’ve got it</h2><p>Both right: ${esc(L.title)}.${l.guess ? ' You were guessing on at least one, so it may help to see it once more another way.' : ''}</p><div class="row">${plan.length ? `<button class="go" data-act="teach" data-id="${t.id}" data-g="${plan[0].i}">Next: ${esc(plan[0].t)}</button>` : ''}${l.guess && l.r + 1 < n ? '<button data-act="tlmore">Explain it another way</button>' : ''}${back}</div></div>${doubtBox(t.id)}`;
  if (l.st === 'stuck') return `<div class="stack"><h2>Let’s come at this from outside</h2><p>You have now seen ${n === 1 ? 'the explanation' : plural(n, 'explanation')} and it still isn’t clear. That happens. Save it as a doubt, and Tapeout will bring it back tomorrow.</p>${vid && vid.id ? `<p>Or watch: <a href="https://www.youtube.com/watch?v=${encodeURIComponent(vid.id)}" target="_blank" rel="noopener">${esc(vid.v)}</a> <span class="mut sm">${clockTime(vid.s)}</span></p>` : ''}</div>${doubtBox(t.id, 'I still don’t get this: ' + L.title)}<div class="row"><button data-act="teach" data-id="${t.id}" data-g="${l.g}">Start this lesson again</button>${back}</div>`;
  return `<div class="stack"><p class="mut">${l.r ? 'Not quite yet, so here it is another way' : 'Read this once, slowly'}. ${esc(r.way.name)}, ${l.r + 1} of ${n}.</p><h2>${esc(L.title)}</h2>${para}<div class="row"><button class="go" data-act="tltest">Test me on it</button>${back}</div></div>`;
}
const doubtBox = (id, pre) => { const k = 'dbt-' + (id || 'new'), n = E.doubts(S).filter(d => !d.ans && d.topic === id).length; if (pre && !drafts[k]) { drafts[k] = pre; saveDrafts(); } return `<div class="stack ask">${area(k, 'Why does…', id ? 'Still have a doubt, or a topic to come back to?' : 'Your doubt, or a topic you want to learn')}<div class="row"><button data-act="dadd" data-id="${id || ''}">Save it for later</button>${id && n ? `<a href="#doubts" class="mut">${plural(n, 'open doubt')} on this topic</a>` : ''}</div></div>`; };
const STEP = ['Check', 'Learn', 'Practise', 'Apply', 'Prove'];
V.t = id => {
  const t = C.topics[id]; if (!t) return V.learn(); const s = C.sub[t.sid], x = S.topics[id] || {}, a = E.active(S), st = x.step || 0, fails = (x.gates || []).filter(g => !g.pass).length;
  const head = `<div class="stack"><a href="#s-${esc(s.id)}" class="mut">${esc(s.name)}</a><h1>${esc(t.name)}</h1></div>`;
  if (Z && Z.at === route) return `<div class="wrap narrow gap">${head}${quizHTML()}</div>`;
  if (ui.tl && ui.tl.id === id) return `<div class="wrap narrow gap in">${head}${teachHTML(t)}</div>`;
  if (ui.win === id) return `<div class="wrap narrow stack win" style="--h:${+s.hue || 0}"><div class="chip">${Fun.bit('joy')}</div><h1>${esc(t.name)} is lit</h1><p class="row" style="justify-content:center"><span class="tag ok">+100 points</span>${ui.up ? `<span class="tag hot">You are now: ${ui.up}</span>` : ''}</p><p>You proved it without notes. Short reviews will come back after 1, 3, 7 and 21 days.</p>${go('#today', 'What’s next')}<div style="text-align:left;width:100%">${doubtBox(id)}</div></div>`;
  const notes = `<div class="stack"><h2>Key points</h2><ul>${t.keys.map(k => `<li>${esc(k)}</li>`).join('')}</ul>${t.trap ? `<p class="softbox"><b>Common mistake.</b> ${esc(t.trap)}</p>` : ''}</div>`;
  if (x.s === 'done') return `<div class="wrap narrow gap in">${head}<div class="row"><span class="tag ok">${E.mastered(S, id) ? 'Mastered' : 'Done'}</span>${x.due ? `<span class="mut">Next review ${nice(x.due)}</span>` : ''}</div>${x.note ? `<div class="stack"><h2>In your words</h2><p style="white-space:pre-wrap">${esc(x.note)}</p></div>` : ''}<details><summary>Show the key points</summary>${notes}</details>${labCard(id)}<div class="row"><button data-act="extra" data-id="${id}">Practise again</button><button class="quiet" data-act="redo" data-id="${id}">Study it again from the start</button></div>${doubtBox(id)}</div>`;
  if (x.s !== 'active') {
    const op = E.open(S, C, id);
    return `<div class="wrap narrow gap in">${head}<div class="card stack"><p>${op ? 'First, two quick questions to see what you already know. No teaching until then.' : 'This opens when you finish the topic before it. You can open it early if you already know that part.'}</p>${a && a !== id && C.topics[a] ? `<p class="mut">You are working on ${esc(C.topics[a].name)}. Starting this will park it, with your progress kept.</p>` : ''}<div class="row"><button class="go" data-act="begin" data-id="${id}">${op ? x.s === 'parked' ? 'Pick it up again' : 'Start' : 'Open it early'}</button></div></div><p class="mut">About ${t.h} hours in total, in short sessions.</p></div>`;
  }
  const bar = `<ol class="steps">${E.steps(t).map(i => `<li class="${i < st ? 'd' : i === st ? 'c' : ''}" ${i === st ? 'aria-current="step"' : ''}>${STEP[i]}</li>`).join('')}</ol>`, b = E.block(S, C, today(), st === 1 ? 'learn' : '');
  const stuck = s.backup ? `<details ${fails >= 2 ? 'open' : ''}><summary>I’m stuck</summary><p>Try the backup: ${link(s.backup)}. Or copy your question for any AI tool.</p><p><button data-act="askai" data-id="${id}">Copy a question for AI</button></p></details>` : '';
  let body = '';
  if (st === 0) body = `<div class="card stack"><h2>What do you already know?</h2><p>Two questions. Get both right and be sure, and you can go straight to the test.</p><button class="go" data-act="pre" data-id="${id}">Begin</button></div>`;
  if (st === 1) body = `${goalsHTML(t, s, b)}<div class="card stack"><p>Do only what is listed above. Stop when the time is up, even mid-video.</p><div class="row"><button data-act="clock" data-min="${b}" data-kind="learn" data-ref="${id}">Start ${b}-minute timer</button></div></div>${notes}${area('note-' + id, 'Explain it as if to a junior…', 'Now close everything and explain it in your own words')}${stuck}<button class="go" data-act="step" data-id="${id}" data-kind="learn">I can explain it</button>`;
  if (st === 2) body = `${fails && t.goals ? goalsHTML(t, s, 15) : ''}<div class="card stack"><h2>Practise with notes closed</h2><p>Solve each on paper before you look.</p><div class="row"><button data-act="clock" data-min="${b}" data-kind="apply" data-ref="${id}">Start ${b}-minute timer</button></div></div><div>${t.p.map(p => `<details><summary><span class="tag">${esc(p[0])}</span> ${esc(p[1])}</summary><p class="softbox">${esc(p[2])}</p></details>`).join('')}</div>${s.practice ? `<p>More practice: ${link(s.practice)}</p>` : ''}${fails ? `<p class="mut">You have tried the test ${plural(fails, 'time')}. The questions you missed are in your mistake book.</p>` : ''}${stuck}<button class="go" data-act="step" data-id="${id}" data-kind="apply">I solved these</button>`;
  if (st === 3) body = `<div class="card stack"><h2>Something you haven’t seen</h2><p>${esc(t.apply[0])}</p></div>${area('app-' + id, 'Work it out here or on paper…', 'Your approach')}<details><summary>Show one good answer</summary><p class="softbox">${esc(t.apply[1])}</p></details>${stuck}<button class="go" data-act="step" data-id="${id}" data-kind="apply">Done, compare and move on</button>`;
  if (st === 4) body = `<div class="card stack"><h2>Prove it</h2><p>No notes. Questions from this topic, mixed with a few from earlier ones. You need at least 80%.</p><button class="go" data-act="gate" data-id="${id}">Take the test</button></div><button class="quiet" data-act="back" data-id="${id}">Go back and practise more</button>${stuck}`;
  return `<div class="wrap narrow gap in">${head}${bar}${st > 0 && st < 4 ? labCard(id) : ''}${body}${doubtBox(id)}<button class="quiet" data-act="park" data-id="${id}" style="justify-self:start">Park this topic</button></div>`;
};

// review session: recall first, then one question
V.review = () => {
  if (!ui.rv) { const d = E.due(S, C, today()), n = E.next(S, C, today()); ui.rv = { list: d.slice(0, n.limit || E.DAILY), i: 0, ok: 0 }; }
  const r = ui.rv, it = r.list[r.i];
  if (!r.list.length) return `<div class="wrap narrow stack win" style="--h:160"><div class="chip">${Fun.bit('joy')}</div><h1>Nothing to review</h1><p>Your memory is up to date.</p>${go('#today', 'What’s next')}</div>`;
  if (!it) return `<div class="wrap narrow stack win" style="--h:60"><div class="chip">${Fun.bit('joy')}</div><h1>${r.ok} of ${r.list.length} remembered</h1><p>${r.ok === r.list.length ? 'These will come back later, with more space between them.' : 'What slipped comes back tomorrow. Finding it now is the point.'}</p>${go('#today', 'What’s next')}</div>`;
  const top = `<div class="row sp"><h1>Recall</h1><span class="tag">${r.i + 1} of ${r.list.length}</span></div>`;
  if (Z && Z.at === route) return `<div class="wrap narrow gap">${top}${quizHTML()}</div>`;
  if (it.kind === 'mistake') { const m = S.mistakes[it.id] || {}; return `<div class="wrap narrow gap in">${top}<div class="card stack"><p class="mut">You missed this kind of question before.</p>${m.think ? `<p>Back then you thought: “${esc(m.think)}”</p>` : ''}<button class="go" data-act="rvq">Try it again</button></div></div>`; }
  if (it.kind === 'doubt') { const d = getD(it.id) || {}; return `<div class="wrap narrow gap in">${top}<div class="stack"><p class="mut">You once asked:</p><h2>${esc(d.text)}</h2></div>${area('rv-' + it.id, 'The answer is…', 'Answer it from memory')}${r.show ? `<div class="softbox stack"><p><b>What you wrote back then</b></p><p style="white-space:pre-wrap">${esc(d.ans)}</p></div><div class="row"><button class="go" data-act="rvd" data-ok="1">I remembered it</button><button data-act="rvd">Not yet</button></div>` : '<button class="go" data-act="rvshow">Show my answer</button>'}</div>`; }
  const t = C.topics[it.id];
  return `<div class="wrap narrow gap in">${top}<div class="stack"><h2>${esc(t.name)}</h2><p>Write down everything you remember. Rough words are fine.</p></div>${area('rv-' + it.id, 'I remember that…', 'From memory')}${r.show ? `<div class="stack"><h2>Tick what you had</h2><div>${t.keys.map((k, i) => `<label class="ck"><input type="checkbox" data-key="${i}">${esc(k)}</label>`).join('')}</div><button class="go" data-act="rvq">One question to finish</button></div>` : '<button class="go" data-act="rvshow">Show the key points</button>'}</div>`;
};
// ---------- doubts ----------
const getD = id => ((S.meta.doubts || {}).items || {})[id];
const setD = (id, d) => { const items = Object.assign({}, (S.meta.doubts || {}).items); if (d === null) delete items[id]; else items[id] = Object.assign({}, items[id], d); setMeta('doubts', { items }); };
const doubtPrompt = d => { const t = C.topics[d.topic]; return `I am a first-year electronics student${t ? ` learning ${t.name} (${C.sub[t.sid].name})` : ''}. My doubt: ${d.text}\n\nExplain it in about four lines, in simple words. Then ask me two short questions and wait for my answers. If I get one wrong, explain it a different way, for example with an everyday picture or a worked example, and ask two new questions. When I get both right, give me a two-line summary to save.`; };
V.doubts = () => {
  const a = E.doubts(S), op = a.filter(d => !d.ans), ok = a.filter(d => d.ans).reverse(), tn = d => C.topics[d.topic] ? esc(C.topics[d.topic].name) : 'No topic yet';
  return `<div class="wrap narrow gap in"><div class="stack">${learnSeg('doubts')}<h1>Doubts</h1><p class="mut">Write a question down the moment it appears, then carry on. One comes back each day until you have answered it.</p></div>${doubtBox('')}
  <div class="stack"><div class="row sp"><h2>${op.length ? plural(op.length, 'open doubt') : 'No open doubts'}</h2>${op.length > 1 ? '<button data-act="dcopy">Copy them all</button>' : ''}</div><div class="list">${op.map(d => `<div class="item"><div><b>${esc(d.text)}</b><br><span class="mut sm">${tn(d)}</span></div><a class="btn" href="#d-${esc(d.id)}">Tackle it</a></div>`).join('')}</div></div>
  ${ok.length ? `<div class="stack"><h2>Answered</h2><div>${ok.map(d => `<details><summary>${esc(d.text)}</summary><div class="softbox stack"><p style="white-space:pre-wrap">${esc(d.ans)}</p><p class="mut sm">${tn(d)}. ${d.due ? 'Back on ' + nice(d.due) + '.' : 'Remembered for good.'}</p><div class="row"><a class="btn" href="#d-${esc(d.id)}">Change my answer</a></div></div></details>`).join('')}</div></div>` : ''}</div>`;
};
V.d = id => {
  const d = getD(id); if (!d) return V.doubts();
  const m = E.matchDoubt(C, d.text, d.topic), p = doubtPrompt(d);
  return `<div class="wrap narrow gap in"><div class="stack"><a href="#doubts" class="mut">Doubts</a><h1 class="dq">${esc(d.text)}</h1></div>
  ${m.length ? `<div class="stack"><h2>This may answer it</h2><div class="list">${m.map(x => { const t = C.topics[x.id], l = E.lesson(S, C, x.id, x.g); return `<div class="item goal"><div class="stack" style="gap:10px"><b>${esc(l.title)}</b><div class="para sm">${esc(l.rounds[0].text)}</div><div><button class="mini" data-act="teach" data-id="${t.id}" data-g="${x.g}">Teach me this</button></div></div></div>`; }).join('')}</div></div>` : '<p class="softbox">Nothing in Tapeout matches this closely, so ask outside.</p>'}
  <div class="stack"><h2>${m.length ? 'Still unclear? Ask an AI' : 'Ask an AI'}</h2><p>This sends your doubt with instructions to explain briefly, test you, and explain it another way if you miss.</p><div class="row"><a class="btn" href="https://claude.ai/new?q=${encodeURIComponent(p)}" target="_blank" rel="noopener">Ask Claude</a><button data-act="dask" data-id="${esc(id)}">Copy for any AI tool</button></div></div>
  <div class="stack"><h2>Close it in your own words</h2>${d.ans && drafts['ans-' + id] === undefined ? (drafts['ans-' + id] = d.ans, '') : ''}${area('ans-' + id, 'So the reason is…', 'Your answer. It will come back for review, so write it for your future self')}<div class="row"><button class="go" data-act="dans" data-id="${esc(id)}">Save my answer</button>${d.ans ? '' : `<button data-act="dlater" data-id="${esc(id)}">Not today</button>`}<button class="quiet" data-act="ddel" data-id="${esc(id)}">Delete</button></div></div></div>`;
};
V.mistakes = () => {
  const a = Object.entries(S.mistakes).sort((x, y) => (y[1].sure ? 1 : 0) - (x[1].sure ? 1 : 0) || y[1].at - x[1].at), open = a.filter(x => x[1].due), fixed = a.length - open.length;
  return `<div class="wrap narrow gap in"><div class="stack">${learnSeg('mistakes')}<h1>Mistake book</h1><p class="mut">${a.length ? `${open.length} still open, ${fixed} fixed. Each comes back after 1, 3, 7 and 21 days, often with new numbers.` : 'Empty for now. Every wrong answer lands here with what you were thinking.'}</p></div><div>${open.map(([id, m]) => { const t = C.topics[id.slice(0, id.lastIndexOf('_'))]; return `<details><summary>${m.sure ? '<span class="tag hot">You were sure</span> ' : ''}${esc(m.text)}</summary><div class="softbox stack"><p><b>Right answer:</b> ${esc(m.right)}</p>${m.pick ? `<p><b>You chose:</b> ${esc(m.pick)}</p>` : ''}${m.think ? `<p><b>You thought:</b> ${esc(m.think)}</p>` : ''}<p>${esc(m.why)}</p><p class="mut sm">${t ? esc(t.name) + '. ' : ''}Back on ${nice(m.due)}.</p></div></details>`; }).join('')}</div></div>`;
};

// ---------- calendar ----------
const KIND = { exam: ['Exam', '#ff7a63'], study: ['Study', '#8b7bf0'], review: ['Reviews', '#3fb8a2'], apply: ['Applications', '#d99a2b'], other: ['Other', '#b06a9a'] };
function dayItems(d) {
  const a = [], t = today(), p = prof(); let n = 0;
  if (d >= t) { for (const x of Object.values(S.topics).concat(Object.values(S.mistakes), E.doubts(S))) if (x.due && (x.due === d || (d === t && x.due < t)) && (x.s === 'done' || x.text)) n++; if (n) a.push({ type: 'review', title: plural(n, 'review') + ' due' }); }
  if (d >= t && p.days.includes(E.at(d).getDay()) && !Object.values(S.events).some(e => e.type === 'exam' && E.diff(e.date, d) >= 0 && E.diff(e.date, d) <= 3)) a.push({ type: 'study', title: 'Study session, ' + p.time });
  TAPEOUT.internships.forEach(i => { if (i.apply + '-01' === d) a.push({ type: 'apply', title: i.name + ': usually opens this month' }); });
  Object.entries(S.events).forEach(([id, e]) => { if (e.date === d) a.push(Object.assign({ id }, e)); });
  return a;
}
V.calendar = () => {
  const sel = ui.day || today(), m = ui.month || sel.slice(0, 7), first = E.at(m + '-01'), s0 = E.add(m + '-01', -((first.getDay() + 6) % 7)), days = Array.from({ length: 42 }, (_, i) => E.add(s0, i)), it = dayItems(sel), md = E.mode(S, today());
  return `<div class="wrap gap in"><div class="row sp"><h1>${first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h1><div class="row"><button data-act="mon" data-n="-1" aria-label="Previous month">‹</button><button data-act="mon" data-n="0">Today</button><button data-act="mon" data-n="1" aria-label="Next month">›</button></div></div>
  ${md === 'exam' ? '<p class="softbox"><b>Exam mode is on.</b> New topics are paused and only short reviews continue. It turns off after your last exam.</p>' : ''}
  <div class="two"><div class="stack"><div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span>${x}</span>`).join('')}${days.map(d => `<button data-act="day" data-d="${d}" class="${d.slice(0, 7) !== m ? 'o' : ''} ${d === today() ? 't' : ''}" aria-pressed="${d === sel}" aria-label="${nice(d)}, ${plural(dayItems(d).length, 'item')}">${+d.slice(8)}<div class="dots">${dayItems(d).slice(0, 4).map(x => `<i style="--k:${(KIND[x.type] || KIND.other)[1]}"></i>`).join('')}</div></button>`).join('')}</div><div class="row sm mut">${Object.values(KIND).map(k => `<span class="row" style="gap:6px"><i style="width:9px;height:9px;border-radius:50%;background:${k[1]}"></i>${k[0]}</span>`).join('')}</div></div>
  <div class="stack"><h2>${nice(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><div class="list">${it.map(x => `<div class="item"><i class="dot" style="background:${(KIND[x.type] || KIND.other)[1]};opacity:1"></i><div><b>${esc(x.title)}</b>${x.time ? `<br><span class="mut sm">${esc(x.time)}</span>` : ''}</div>${x.id ? `<button class="quiet" data-act="delev" data-id="${esc(x.id)}">Delete</button>` : ''}</div>`).join('') || '<p class="mut">Nothing planned.</p>'}</div>
  <form class="card form" data-form="event"><h3 class="full">Add to this day</h3><label class="full">What<input id="ev-title" required maxlength="80" placeholder="Analog mid-term"></label><label>Type<select id="ev-type"><option value="exam">Exam</option><option value="study">Extra study</option><option value="apply">Application deadline</option><option value="other">Other</option></select></label><label>Time (optional)<input id="ev-time" type="time"></label><button class="go full">Add</button></form>
  <button data-act="ics">Export to my phone’s calendar</button></div></div></div>`;
};

// ---------- projects ----------
const P = id => Object.assign({ done: [] }, S.projects[id]);
V.build = () => {
  const card = p => { const x = P(p.id), op = E.projectOpen(S, C, p); return `<a class="card tile" href="#p-${p.id}" style="--c:var(--gold)"><div class="row sp"><h3>${esc(p.name)}</h3>${x.finished ? '<span class="tag ok">Finished</span>' : op ? x.done.length ? '<span class="tag hot">Building</span>' : '<span class="tag">Ready</span>' : ''}</div><p class="mut sm">${esc(p.why)}</p><div class="bar"><i style="width:${pct(x.done.length / p.tasks.length)}"></i></div></a>`; };
  return `<div class="wrap gap in"><div class="stack"><h1>Build your proof</h1><p class="mut">Projects are what interviewers ask about. These build on each other, and each is split into half-hour tasks.</p></div><div class="stack"><h2>For your resume</h2><div class="tiles">${C.projects.filter(p => p.flagship).map(card).join('')}</div></div><div class="stack"><h2>Smaller builds</h2><div class="tiles">${C.projects.filter(p => !p.flagship).map(card).join('')}</div></div></div>`;
};
V.p = id => {
  const p = C.projects.find(x => x.id === id); if (!p) return V.build(); const x = P(id), need = p.needs.filter(t => C.topics[t] && !E.isDone(S, t)), all = x.done.length === p.tasks.length, b = E.block(S, C, today());
  return `<div class="wrap gap in"><div class="stack"><a href="#build" class="mut">Projects</a><h1>${esc(p.name)}</h1><p>${esc(p.why)}</p>${need.length || (p.after || []).some(a => !E.finished(S, a)) ? `<p class="softbox">Best after: ${need.map(t => esc(C.topics[t].name)).concat((p.after || []).filter(a => !E.finished(S, a)).map(a => esc(C.projects.find(y => y.id === a).name))).join(', ')}. You can still start now.</p>` : ''}</div>
  <div class="two"><div class="stack"><div class="row sp"><h2>Tasks</h2><button data-act="clock" data-min="${b}" data-kind="project" data-ref="${id}">${b}-minute timer</button></div><div>${p.tasks.map((t, i) => `<label class="ck"><input type="checkbox" data-task="${i}" data-id="${id}" ${x.done.includes(i) ? 'checked' : ''}>${esc(t)}</label>`).join('')}</div></div>
  <div class="stack"><h2>Make it yours</h2><p>${esc(p.own)} Interviewers notice what you added yourself. If you followed a tutorial, say so.</p><h2>For your resume</h2><form class="form" data-form="project" data-id="${id}"><label class="full">What you built<input id="pr-what" maxlength="140" value="${esc(x.what)}" placeholder="a parameterised UART with parity in Verilog"></label><label class="full">How you tested it<input id="pr-how" maxlength="140" value="${esc(x.how)}" placeholder="a self-checking testbench sending random frames"></label><label class="full">Measured result (${esc(p.measure)})<input id="pr-res" maxlength="140" value="${esc(x.res)}" placeholder="Only numbers you measured"></label><label class="full">Link<input id="pr-link" type="url" value="${esc(x.link)}" placeholder="https://github.com/…"></label><label>How much did you enjoy it?<select id="pr-fun">${['', 1, 2, 3, 4, 5].map(v => `<option value="${v}" ${String(x.fun || '') === String(v) ? 'selected' : ''}>${v ? v + (v === 1 ? ', not for me' : v === 5 ? ', loved it' : '') : 'Not rated'}</option>`).join('')}</select></label><button class="full">Save</button></form>
  ${x.finished ? '<p class="good"><b>Finished.</b> It is on your resume.</p>' : `<button class="go" data-act="finish" data-id="${id}" ${all ? '' : 'disabled'}>${all ? 'Mark as finished' : 'Finish every task first'}</button>`}
  <h2>They will ask</h2><ul>${p.ask.map(q => `<li>${esc(q)}</li>`).join('')}</ul></div></div></div>`;
};

// ---------- career ----------
const ivAll = () => C.subs.flatMap(s => (s.iv || []).map((q, i) => ({ id: s.id + i, s: s.name, sid: s.id, q: q[0], a: q[1], pts: q[2] }))).concat(TAPEOUT.hr.map((q, i) => ({ id: 'hr' + i, s: 'About you', q: q[0], a: q[1], pts: q[2] }))).concat(C.projects.filter(p => E.finished(S, p.id)).flatMap(p => p.ask.map((q, i) => ({ id: 'p' + p.id + i, s: p.name, q, a: '', pts: ['Answered directly', 'Used my own numbers', 'Gave a reason, not just a fact', 'Under two minutes'] }))));
const ivS = () => S.meta.interview || {};
V.career = () => {
  const all = ivAll();
  if (ui.iv) {
    const v = ui.iv, q = all.find(x => x.id === v.list[v.i]);
    if (!q) { const av = v.sc.length ? v.sc.reduce((a, b) => a + b, 0) / v.sc.length : 0; return `<div class="wrap narrow stack win" style="--h:40"><div class="chip">${Fun.bit('joy')}</div><h1>${pct(av)} of the key points</h1><p>${av >= .75 ? 'Strong. Next time, aim for shorter answers.' : 'Say the first sentence as the direct answer, then explain. These questions will come back.'}</p><button class="go" data-act="ivend">Done</button></div>`; }
    return `<div class="wrap narrow gap in"><div class="row sp"><span class="tag">${esc(q.s)}</span>${v.list.length > 1 ? `<span class="mut">${v.i + 1} of ${v.list.length}</span>` : ''}</div><h1 style="font-size:clamp(26px,4vw,38px)">${esc(q.q)}</h1>${v.show ? `${q.a ? `<div class="softbox"><p><b>A good answer.</b> ${esc(q.a)}</p></div>` : ''}<div><h2>Which points did you make?</h2>${q.pts.map((k, i) => `<label class="ck"><input type="checkbox" data-key="${i}">${esc(k)}</label>`).join('')}</div><button class="go" data-act="ivnext">${v.i + 1 < v.list.length ? 'Next question' : 'Finish'}</button>` : `<p class="mut">Answer aloud, as if someone is across the table. Two minutes at most. Typing is fine too.</p>${area('iv-' + q.id, 'Notes, or your whole answer…', 'Your answer')}<div class="row"><button class="go" data-act="ivshow">Compare my answer</button><button data-act="clock" data-min="2" data-kind="apply" data-ref="iv">2-minute timer</button></div>`}</div>`;
  }
  const g = {}; all.forEach(q => (g[q.s] = g[q.s] || []).push(q)); const due = all.filter(q => (ivS()[q.id] || {}).due <= today()).length, tried = all.filter(q => ivS()[q.id]).length;
  return `<div class="wrap gap in"><div class="stack">${careerSeg('career')}<h1>Interview practice</h1><p class="mut">${tried} of ${all.length} questions tried${due ? `, ${due} due again` : ''}. Speak first, then compare.</p></div><div class="row"><button class="go" data-act="mock">Mock interview, 5 questions</button>${due ? '<button data-act="ivdue">Practise what is due</button>' : ''}</div><div>${Object.entries(g).map(([n, a]) => `<details ${n === 'About you' ? 'open' : ''}><summary>${esc(n)} <span class="mut sm">${a.length}</span></summary><div class="list">${a.map(q => { const r = ivS()[q.id]; return `<div class="item"><div>${esc(q.q)}</div>${r ? `<span class="tag ${r.sc >= .75 ? 'ok' : ''}">${pct(r.sc)}</span>` : ''}<button data-act="iv" data-id="${esc(q.id)}">Try</button></div>`; }).join('')}</div></details>`).join('')}</div></div>`;
};
const ST = ['', 'Saved', 'Applied', 'Interview', 'Offer', 'Closed'];
V.internships = () => {
  const mine = Object.entries(S.career).filter(x => x[1].custom), row = (id, i, c) => { const s = S.career[id] || {}; return `<article class="card stack" style="gap:10px"><div class="row sp"><h3>${esc(i.name)}</h3>${c ? '' : `<span class="tag">Year ${i.year}</span>`}</div>${c ? (i.date ? `<p class="mut sm">Deadline ${nice(i.date)}</p>` : '') : `<p class="sm"><b>Apply from ${nice(i.apply + '-01', { month: 'long', year: 'numeric' })}</b>, for ${nice(i.when + '-01', { month: 'long', year: 'numeric' })}</p>`}<p>${esc(i.note)}</p>${url(i.u) ? `<p class="sm"><a href="${url(i.u)}" target="_blank" rel="noopener">Check the details</a></p>` : ''}<div class="row"><label style="flex:1">Status<select data-status="${esc(id)}">${ST.map(x => `<option value="${x}" ${x === (s.status || '') ? 'selected' : ''}>${x || 'Not started'}</option>`).join('')}</select></label>${c ? `<button class="quiet" data-act="deljob" data-id="${esc(id)}">Delete</button>` : ''}</div></article>`; };
  return `<div class="wrap gap in"><div class="stack">${careerSeg('internships')}<h1>Internships</h1><p class="mut">Checked in ${TAPEOUT.checked}. Dates and rules change every year, so confirm on the official page before you plan around them.</p></div><div class="tiles">${TAPEOUT.internships.map(i => row(i.id, i)).join('')}${mine.map(([id, j]) => row(id, j, 1)).join('')}</div>
  <form class="card form" data-form="job"><h2 class="full">Track another one</h2><label>Company and role<input id="jb-name" required maxlength="90"></label><label>Deadline<input id="jb-date" type="date"></label><label>Link<input id="jb-u" type="url" placeholder="https://"></label><label class="full">Notes<input id="jb-note" maxlength="200"></label><button class="go">Add</button></form></div>`;
};
V.certificates = () => `<div class="wrap gap in"><div class="stack">${careerSeg('certificates')}<h1>Certificates</h1><p class="mut">One or two that match your role are plenty. A project you can explain usually counts for more. Costs checked in ${TAPEOUT.checked}.</p></div><div class="tiles">${TAPEOUT.certs.map(c => { const s = S.career['cert-' + c.id] || {}; return `<article class="card stack" style="gap:10px"><div class="row sp"><h3>${esc(c.name)}</h3></div><p class="sm"><b>${c.slot}</b>. For ${c.roles.map(r => TAPEOUT.roles.find(x => x.id === r).name.toLowerCase()).join(', ')}.</p><p>${esc(c.worth)}</p><p class="mut sm">${esc(c.cost)}</p><p class="sm"><a href="${url(c.u)}" target="_blank" rel="noopener">Open the course</a></p><label>Status<select data-status="cert-${c.id}">${['', 'Planned', 'Doing', 'Earned'].map(x => `<option ${x === (s.status || '') ? 'selected' : ''} value="${x}">${x || 'Not started'}</option>`).join('')}</select></label></article>`; }).join('')}</div></div>`;
V.roles = () => {
  const l = E.roles(S, C).sort((a, b) => b.ready - a.ready), b = E.bestRole(l), n = C.projects.filter(p => P(p.id).fun).length;
  return `<div class="wrap gap in"><div class="stack">${careerSeg('roles')}<h1>${b ? esc(b.name) + ' looks like your fit' : 'Which role suits you?'}</h1><p class="mut">${b ? 'Based on how much you enjoyed those projects, and the skills you have proved. Use it to start a conversation with a professor or senior, not as a verdict.' : `You don’t need to decide yet. Rate at least three projects for the same role, and this will suggest one. Aim to choose by the end of 2nd year. Rated so far: ${n}.`}</p></div><div class="tiles">${l.map(r => `<article class="card stack" style="gap:10px"><h3>${r.name}</h3><p>${r.does}</p><div class="row sp sm"><span>Skills proved</span><b>${pct(r.ready)}</b></div><div class="bar"><i style="width:${pct(r.ready)}"></i></div><p class="mut sm">${r.fun ? 'Enjoyment ' + r.fun.toFixed(1) + ' of 5. ' : ''}${r.gaps.length ? 'Biggest gaps: ' + r.gaps.slice(0, 3).map(esc).join(', ') + '.' : 'No large gaps.'}</p></article>`).join('')}</div></div>`;
};

// ---------- resume ----------
const low = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
function resume(roleId) {
  const p = prof(), r = TAPEOUT.roles.find(x => x.id === roleId) || TAPEOUT.roles[0], w = s => r.w[s] || 0, x = [];
  const pj = C.projects.filter(q => E.finished(S, q.id)).sort((a, b) => b.roles.includes(r.id) - a.roles.includes(r.id) || (b.flagship || 0) - (a.flagship || 0)).slice(0, 4);
  const sk = C.subs.filter(s => s.topics.filter(t => E.isDone(S, t.id)).length >= s.topics.length / 2 || pj.some(q => q.subjects.includes(s.id))).sort((a, b) => w(b.id) - w(a.id)).map(s => s.name);
  const ce = TAPEOUT.certs.filter(c => (S.career['cert-' + c.id] || {}).status === 'Earned').map(c => c.name), ex = (p.exp || '').split('\n').filter(Boolean);
  const bul = q => { const d = P(q.id), a = [], end = s => s.trim().replace(/\.$/, '') + '.'; a.push(end(d.what ? (/^(built|designed|wrote|created)/i.test(d.what) ? d.what : 'Built ' + low(d.what)) : 'Built ' + low(q.name))); if (d.how) a.push(end('Verified with ' + d.how.replace(/^(verified|tested) (with|using) /i, ''))); if (d.res) a.push(end(d.res.charAt(0).toUpperCase() + d.res.slice(1))); return a; };
  const miss = []; if (!p.name) miss.push('your name'); if (!p.email) miss.push('your email'); if (!p.cgpa) miss.push('your CGPA'); if (!pj.length) miss.push('a finished project'); pj.forEach(q => { const d = P(q.id); if (!d.res) miss.push('a measured result for ' + q.name); if (!d.link) miss.push('a link for ' + q.name); }); if (!pj.some(q => q.flagship && q.roles.includes(r.id))) miss.push('a main project for ' + r.name.toLowerCase());
  const h = (t, b) => b ? `<h2>${t}</h2>${b}` : '', contact = [p.email, p.phone, p.links].filter(Boolean).map(esc).join(' | ');
  const html = `<h1>${esc(p.name || 'Your name')}</h1><p>${contact || 'Email | Phone | GitHub'}</p>${h('Education', `<p><b>${esc(p.college || 'KL University (KLEF)')}</b>, ${esc(p.degree || 'B.Tech, Electronics and Communication Engineering, 2026 to 2030')}${p.cgpa ? `. CGPA ${esc(p.cgpa)}` : ''}</p>`)}${h('Skills', sk.length ? `<p>${sk.map(esc).join(', ')}</p>` : '')}${h('Projects', pj.map(q => `<p><b>${esc(q.name)}</b>${url(P(q.id).link) ? `, <a href="${url(P(q.id).link)}">${esc(P(q.id).link.replace('https://', ''))}</a>` : ''}</p><ul>${bul(q).map(b => `<li>${esc(b)}</li>`).join('')}</ul>`).join(''))}${h('Experience', ex.length ? `<ul>${ex.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : '')}${h('Certificates', ce.length ? `<p>${ce.map(esc).join(', ')}</p>` : '')}`;
  return { html, miss, r };
}
V.resume = () => {
  const p = prof(), R = resume(ui.role || p.role || 'rtl'), f = (k, l, ph, t) => `<label>${l}<input id="rs-${k}" ${t ? `type="${t}"` : ''} maxlength="160" value="${esc(p[k])}" placeholder="${esc(ph)}"></label>`;
  return `<div class="wrap gap in"><div class="stack noprint">${careerSeg('resume')}<h1>Your resume</h1><p class="mut">It fills itself in as you finish projects. A skill appears only once you have tested half its topics or used it in a finished project, so you can defend every line.</p><label style="max-width:340px">Version for<select data-role>${TAPEOUT.roles.map(r => `<option value="${r.id}" ${r.id === R.r.id ? 'selected' : ''}>${r.name}</option>`).join('')}</select></label></div>
  <div class="two"><div class="stack"><div class="paper" id="paper">${R.html}</div><div class="row noprint"><button class="go" data-act="rsave">Download</button><button data-act="rcopy">Copy as text</button>${St.cloud ? '' : '<button data-act="print">Print or save as PDF</button>'}</div></div>
  <div class="stack noprint">${R.miss.length ? `<div class="softbox stack"><h3>Still missing</h3><ul>${R.miss.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}<form class="form" data-form="resume">${f('name', 'Full name', '')}${f('email', 'Email', '', 'email')}${f('phone', 'Phone', '')}${f('links', 'GitHub or LinkedIn', 'github.com/you')}${f('college', 'College', 'KL University (KLEF)')}${f('degree', 'Degree', 'B.Tech, ECE, 2026 to 2030')}${f('cgpa', 'CGPA', '')}<label class="full">Internships and activities, one per line<textarea id="rs-exp">${esc(p.exp)}</textarea></label><button class="go">Save</button></form></div></div></div>`;
};

// ---------- you: plan, style, report, content, settings ----------
V.me = () => {
  const r = E.rules(S, C, today()), p = E.pace(S, C, today());
  return `<div class="wrap narrow gap in"><div class="stack">${meSeg('me')}<h1>How your plan adapts</h1><p class="mut">These rules watch how you study and change the plan. No guesswork, and you can see each reason.</p></div><div class="list">${r.map(x => { const e = E.effect(S, x.id, today()); return `<div class="item"><div><b>${x.name}</b> ${x.on ? '<span class="tag hot">On</span>' : ''}<br><span class="mut">${x.why} ${x.on ? '' : 'If it happens: '}${x.change}</span>${e ? `<br><span class="sm">${e.wait ? `Checking if it helps. Result in ${plural(e.wait, 'day')}.` : e.few ? 'Not enough reviews to tell if it helped.' : `Reviews passed: ${pct(e.before)} before, ${pct(e.after)} after.`}</span>` : ''}</div></div>`; }).join('')}</div><div class="softbox stack"><h3>Your pace</h3><p>About ${p.need} hours of work left, and about ${p.have} hours available over ${p.weeks} weeks at ${prof().hours} hours a week. A fifth is kept aside for exams and bad weeks.</p></div></div>`;
};
const SQ = [
['A new topic starts tomorrow. What do you usually do?', { S: 'Try a few problems early to see what I am missing', W: 'Watch the whole lecture first, then maybe some problems', K: 'Search for the best channel or notes', C: 'Leave it until the exam is closer' }],
['You are 45 minutes into a study hour. What is most likely happening?', { W: 'I am still watching or reading', S: 'I am solving with my notes closed', D: 'I have checked my phone several times', K: 'I have switched to another video' }],
['A video made perfect sense. What next?', { W: 'Play the next one', D: 'Take a break that becomes a long one', S: 'Close it and redo the example myself', C: 'Save it for revision before the exam' }],
['You are stuck on a problem. What do you do?', { K: 'Look for another explanation somewhere else', W: 'Read the full solution and move on', D: 'Drift off to something else', S: 'Keep trying, then look up only the step I need' }],
['You got a question wrong on Monday. When do you see it again?', { C: 'Just before the exam', S: 'I redo it a few days later', W: 'I read the answer, it looked clear, so I don’t', K: 'I start a new playlist on it instead' }],
['The exam is in 10 days. What does your week look like?', { D: 'I have a plan, but it slips each day', C: 'The real work starts 2 or 3 days before', K: 'I gather notes, PDFs and past papers', S: 'A short session most days' }],
['What do your notes look like?', { W: 'Neat copies of what was in the video', S: 'My own questions and mistakes', K: 'Saved links and PDFs from many places', C: 'Mostly written in the last few days' }],
['Where is your phone while you study?', { D: 'Next to me, and I reply to messages', W: 'In my hand, since I study on it', S: 'Out of reach or in another room', C: 'I only put it away when an exam is near' }],
['You missed a day. What happens next?', { S: 'I do a shorter session the next day', C: 'I make up for it in one long sitting', D: 'A few more days slip too', K: 'I start again with a new plan or course' }],
['How do you know you have learned something?', { W: 'It looks familiar when I see it', C: 'My marks tell me', S: 'I can solve a new problem on it', D: 'I don’t usually check' }],
['When is your head clearest?', { Morning: 'Early morning', Afternoon: 'Afternoon', Evening: 'Evening', Night: 'Late at night' }],
['How long can you study on a normal weekday, outside class?', { 30: 'About 30 minutes', 60: 'About an hour', 90: 'About an hour and a half', 120: 'Two hours or more' }],
['How long before your attention usually drifts?', { 15: 'About 15 minutes', 25: 'About 25 minutes', 30: 'About 30 minutes', 45: 'Longer than that' }]];
const SP = { S: ['Problem solver', 'You learn by doing and you check yourself.', 'Keep solving first, and bring old mistakes back on purpose.'], W: ['Passive watcher', 'Watching feels like learning, but the feeling fades because you rarely test it.', 'For every video, solve two problems with it closed.'], C: ['Last-minute studier', 'You can work hard under pressure, but most of it is gone after the exam.', 'Guard a few short sessions each week. Reviews here do the spacing for you.'], D: ['Distracted starter', 'You sit down, but your attention is pulled away before the hard part.', 'Phone in another room, one small task, short timer.'], K: ['Resource collector', 'You look for the perfect source in place of finishing a good one.', 'One source per topic. The backup stays hidden until you are stuck.'] };
V.style = () => {
  const a = (S.meta.style || {}).a || [], i = SQ.findIndex((_, k) => a[k] == null);
  if (i >= 0) return `<div class="wrap narrow gap in"><div class="stack">${a.length || S.meta.profile ? '' : '<h1>First, how do you study?</h1>'}<p class="mut">Pick what you really do, even if it is not what you should do. ${i + 1} of ${SQ.length}.</p><div class="bar"><i style="width:${pct(i / SQ.length)}"></i></div></div><div class="stack"><h2>${SQ[i][0]}</h2>${Object.entries(SQ[i][1]).map(([k, v]) => `<button class="opt" data-act="sty" data-v="${k}">${v}</button>`).join('')}</div>${i ? '<button class="quiet" data-act="styback" style="justify-self:start">Back</button>' : ''}</div>`;
  const sc = Object.keys(SP).map(k => { const n = SQ.filter(q => q[1][k]).length; return [k, a.slice(0, 10).filter(x => x === k).length / n]; }).sort((x, y) => y[1] - x[1]), t = sc[0][0], w = sc.find(x => x[0] !== 'S' && x[1] > 0);
  const hist = (S.meta.style.hist || []).slice(-1)[0], next = E.add(S.meta.style.on || today(), 28);
  return `<div class="wrap narrow gap in"><div class="stack">${meSeg('style')}<h1>${SP[t][0]}</h1><p>${SP[t][1]}</p></div><div class="stack">${sc.map(x => `<div><div class="row sp sm"><span>${SP[x[0]][0]}</span><b>${pct(x[1])}</b></div><div class="bar"><i style="width:${pct(x[1])}"></i></div></div>`).join('')}<p class="mut sm">How often you chose that answer when it was offered.</p></div>${w && w[0] !== t ? `<div class="softbox stack"><h3>Watch out for: ${SP[w[0]][0].toLowerCase()}</h3><p>${SP[w[0]][1]}</p></div>` : ''}<div class="stack"><h2>What to do about it</h2><p>${SP[w ? w[0] : 'S'][2]}</p><p>Your best time is ${a[10] === 'Night' ? 'late at night' : 'the ' + esc(String(a[10]).toLowerCase())}. Sessions are set to ${E.block(S, C, today())} minutes to match your attention.</p></div><div class="row"><button data-act="styagain">Take it again</button><span class="mut">${next <= today() ? 'Four weeks have passed, so it is a good time.' : 'Best repeated around ' + nice(next) + '.'}</span></div>${hist ? `<p class="mut">Last time: ${SP[hist][0].toLowerCase()}.</p>` : ''}</div>`;
};
V.shelf = () => {
  const g = E.progress(S, C), seen = badgeS().seen, b = E.badges(S, C, today()), n = b.filter(x => x.on).length;
  if (b.some(x => x.on && !seen.includes(x.id))) setTimeout(() => keepBadges(1));
  return `<div class="wrap narrow gap in"><div class="stack">${meSeg('shelf')}<h1>From sand to chip</h1><p class="mut">You have ${g.pts} points${g.next ? `, ${g.left} away from ${g.next.toLowerCase()}` : ''}. A finished topic is worth 100, a passed review 10, a project task 15 and a finished project 100. Watching videos earns nothing.</p></div>
  <ol class="fab">${E.STAGES.map((s, i) => `<li class="${i < g.i ? 'd' : i === g.i ? 'c' : ''}" ${i === g.i ? 'aria-current="step"' : ''}><span class="wafer s${i}" aria-hidden="true"></span><b>${s[0]}</b><span class="mut sm">${s[1]}</span></li>`).join('')}</ol>
  <div class="stack"><h2>${n} of ${b.length} badges</h2><div class="badges">${b.map(x => `<div class="badge ${x.on ? 'on' : ''}" style="--h:${x.hue}"><span class="ic">${Fun.glyph(x.icon)}</span><b>${x.name}</b><span class="mut sm">${x.how}</span>${x.on ? seen.includes(x.id) ? '<span class="tag ok">Earned</span>' : '<span class="tag hot">New</span>' : `<span class="mut sm">${x.need > 1 ? `${x.have} of ${x.need}` : x.have ? pct(x.have) : 'Not yet'}</span>`}</div>`).join('')}</div></div></div>`;
};
V.report = () => {
  const r = E.report(S, C, today()), on = E.rules(S, C, today()).find(x => x.on), nm = id => esc(C.topics[id].name), cmp = (l, a, b) => `<div><div class="big" style="font-size:32px">${a}</div><p class="sm mut">${l}${r.old.n ? '<br>before: ' + b : ''}</p></div>`;
  return `<div class="wrap narrow gap in"><div class="stack">${meSeg('report')}<h1>Last four weeks</h1></div>${r.enough ? '' : '<p class="softbox">There are fewer than five timed sessions here, so treat this as a sketch, not a pattern.</p>'}<div class="stats">${cmp('hours', (r.now.min / 60).toFixed(1), (r.old.min / 60).toFixed(1))}${cmp('study days', r.now.days, r.old.days)}${cmp('reviews passed', r.now.pass === null ? 'n/a' : pct(r.now.pass), r.old.pass === null ? 'n/a' : pct(r.old.pass))}</div><div class="two"><div class="stack"><h2>Finished</h2>${r.done.length ? `<ul>${r.done.map(i => `<li>${nm(i)}</li>`).join('')}</ul>` : '<p class="mut">No topics yet.</p>'}</div><div class="stack"><h2>Slipping</h2>${r.forgot.length ? `<ul>${r.forgot.map(i => `<li><a href="#t-${i}">${nm(i)}</a></li>`).join('')}</ul>` : '<p class="mut">Nothing forgotten.</p>'}</div></div><div class="next"><p class="mut">One thing to change</p><h2>${on ? on.change : r.now.days < 8 ? 'Study on two days a week at least, even for 15 minutes.' : 'Keep your rhythm. Try one harder problem each week.'}</h2></div></div>`;
};
const packPrompt = () => `Write a content pack for my study app Tapeout. Reply with JSON only.

Topic: [WRITE THE TOPIC HERE]. Level: electronics undergraduate preparing for semiconductor interviews.

Format:
{"subject":{"id":"shortid","name":"Subject name","why":"One sentence"},
 "topics":[{"name":"Topic name","hours":1.5,
  "keys":["3 to 5 key facts"],
  "trap":"The most common mistake",
  "q":[["Question","Right answer","Wrong","Wrong","Wrong","Why the right answer is right"]],
  "p":[["Easy","Problem","Solution"],["Medium","Problem","Solution"],["Interview","Problem","Solution"]],
  "apply":["An unfamiliar real-world problem","A good answer"]}]}

Rules: at least 4 questions per topic. All four answers must differ and be similar in length. Check every calculation twice. Plain text only.
To add topics to a subject I already have, use its id: ${C.subs.map(s => s.id).join(', ')}.
To add questions to one existing topic, use this instead: {"topic":"dig-1","q":[ ... ]}`;
V.content = () => `<div class="wrap narrow gap in"><div class="stack">${meSeg('content')}<h1>Add your own content</h1><p class="mut">Ask any AI tool for new topics or questions with this prompt, then paste the answer below. Check the answers against your book first, because AI tools make mistakes.</p></div><div class="stack"><h2>1. Copy the prompt</h2><pre>${esc(packPrompt())}</pre><button data-act="cpprompt">Copy the prompt</button></div><div class="stack"><h2>2. Paste the result</h2>${area('pack', '{"subject": …}', 'Content pack')}<div id="packmsg" role="status"></div><button class="go" data-act="addpack">Check and add</button></div>${Object.keys(S.packs).length ? `<div class="stack"><h2>Added so far</h2><div class="list">${Object.entries(S.packs).map(([id, p]) => `<div class="item"><div><b>${esc(p.topic ? 'Questions for ' + ((C.topics[p.topic] || {}).name || p.topic) : p.topics.map(t => t.name).join(', '))}</b></div><button class="quiet" data-act="delpack" data-id="${esc(id)}">Remove</button></div>`).join('')}</div></div>` : ''}</div>`;
V.data = () => {
  const p = prof(), s = { local: 'Saved in this browser only. Clearing browser data erases it, so export a backup now and then.', saved: 'Saved to your account.', saving: 'Saving…', connecting: 'Connecting…', waiting: 'Not synced yet. Changes are safe in this browser and will retry.', offline: 'Saved in this browser. It could not reach your account storage.', full: 'This browser could not save. Export a backup now.' }[St.status()];
  return `<div class="wrap narrow gap in"><div class="stack">${meSeg('data')}<h1>Settings</h1></div><form class="form" data-form="profile"><label>Hours a week<input id="st-hours" type="number" min="1" max="60" step="0.5" value="${esc(p.hours)}"></label><label>Session length<select id="st-block"><option value="">Match my attention</option>${[15, 20, 25, 30].map(x => `<option ${p.block === x ? 'selected' : ''} value="${x}">${x} minutes</option>`).join('')}</select></label><label>Study time<input id="st-time" type="time" value="${esc(p.time)}"></label><label>Be job-ready by<input id="st-target" type="date" value="${esc(p.target)}" required></label><div class="full"><b class="sm">Study days</b><div class="row">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="ck"><input type="checkbox" id="st-d${d}" ${p.days.includes(d) ? 'checked' : ''}>${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]}</label>`).join('')}</div></div><button class="go full">Save</button></form>
  <div class="stack"><h2>Look and sound</h2><div class="form"><label>Theme<select data-look="theme">${[['', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']].map(x => `<option value="${x[0]}" ${((S.meta.look || {}).theme || '') === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label><label>Sounds<select data-look="sound">${[['', 'Off'], ['1', 'On']].map(x => `<option value="${x[0]}" ${((S.meta.look || {}).sound || '') === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label></div></div>
  <div class="stack"><h2>Your data</h2><p id="sync">${s}</p><div class="row"><button data-act="export">Export a backup</button><label class="btn" style="font-size:16px">Import a backup<input type="file" id="imp" accept=".json,application/json" hidden></label></div><p class="mut sm">Use export and import to move your progress between the online and offline versions. Importing replaces what is here.</p></div>
  <div class="stack"><h2>Start over</h2>${ui.wipe ? '<p>This deletes all progress here. Export a backup first if you might want it.</p><div class="row"><button data-act="wipe" class="bad">Delete everything</button><button data-act="nowipe">Keep it</button></div>' : '<div><button data-act="askwipe">Delete all progress</button></div>'}</div></div>`;
};

// ---------- drawing ----------
const owner = { today: 'today', learn: 'learn', s: 'learn', t: 'learn', mistakes: 'learn', gates: 'learn', doubts: 'learn', d: 'learn', review: 'today', calendar: 'calendar', build: 'build', p: 'build', career: 'career', resume: 'career', internships: 'career', certificates: 'career', roles: 'career' };
function paint() {
  const m = route.match(/^([stpd])-(.+)$/), k = m ? m[1] : V[route] && route.length > 1 ? route : 'today';
  const open = [...app.querySelectorAll('details[open]')].map(d => d.querySelector('summary').textContent), ticks = [...app.querySelectorAll('[data-key]:checked')].map(x => x.dataset.key), same = app.dataset.r === route;
  look(); app.innerHTML = V[k](m && m[2]);
  if (same) { app.querySelectorAll('.in').forEach(x => x.classList.remove('in')); app.querySelectorAll('details').forEach(d => { if (open.includes(d.querySelector('summary').textContent)) d.open = true; }); if (!Z) ticks.forEach(t => { const e = app.querySelector(`[data-key="${t}"]`); if (e) e.checked = true; }); }
  app.querySelectorAll('.seg').forEach(g => { const c = g.querySelector('[aria-current]'); if (c) g.scrollLeft = c.offsetLeft - g.offsetLeft - (g.clientWidth - c.offsetWidth) / 2; });
  app.dataset.r = route; stale = false;
  $('nav').innerHTML = tabs.map(t => `<a href="#${t[0]}" ${owner[k] === t[0] ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${icon[t[0]]}</svg>${t[1]}</a>`).join('');
}
const smooth = f => document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches ? document.startViewTransition(f) : f();
function nav() {
  const r = location.hash.slice(1) || 'today'; if (r === route) return;
  route = r; since = Date.now(); if (Z && Z.at !== r) Z = null; ui.rv = null; ui.iv = null; if (ui.win && r !== 't-' + ui.win) ui.win = null; ui.wipe = 0; if (ui.tl && r !== 't-' + ui.tl.id) ui.tl = null;
  smooth(() => { paint(); scrollTo(0, 0); app.focus({ preventScroll: true }); });
}
const to = h => { if (location.hash === h) { route = ''; nav(); } else location.hash = h; };
const setT = (id, d) => St.put('topics', id, Object.assign({}, S.topics[id], d));
const copy = async (t, ok) => { try { await navigator.clipboard.writeText(t); toast(ok || 'Copied'); } catch (e) { toast('Your browser blocked copying. Select the text instead.'); } };
async function download(name, text, type) {
  if (St.cloud) { try { const d = await window.claude.use('downloads'); if (d) await d.save({ filename: name, data: new Blob([text], { type }) }); else toast('Downloads are not available here.'); } catch (e) { toast('The download was cancelled or blocked.'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

const cheer = () => { Fun.sound('win'); setTimeout(() => Fun.burst(null, 60), 350); };

// ---------- gate playground ----------
const LAB = { 'dig-2': ['NAND', 'See each gate and its truth table in action.'], 'dig-4': ['fa', 'Try an adder and a multiplexer with real switches.'], 'dig-5': ['dff', 'Flip D and CLK, and watch what the flip-flop remembers.'] };
const labCard = id => LAB[id] ? `<div class="labcard"><span class="ico" style="--h:190">${Fun.glyph('dig')}</span><div><b>Play with it</b><br><span class="mut sm">${LAB[id][1]}</span></div><button class="mini" data-act="lab" data-n="${LAB[id][0]}">Open</button></div>` : '';
const lab = window.Lab({ esc, paint, toast, log, cheer, go: h => to(h), saved: () => S.meta.lab || {}, save: d => setMeta('lab', Object.assign({}, S.meta.lab, d)) });
V.gates = () => lab.view(learnSeg('gates'));

// ---------- what each button does ----------
const A = {
  ...lab.acts,
  poke(d, b) { $('say').textContent = Fun.line(); b.innerHTML = Fun.bit('joy', 'hop'); Fun.sound('pick'); },
  start() { const n = E.next(S, C, today()); if (n.type === 'topic' || n.type === 'new') to(n.href); else if (n.type === 'project') { startClock(n.min, 'project', n.id); to(n.href); } else to(n.href); },
  clock(d) { if (clock) return toast('A timer is already running.'); startClock(+d.min, d.kind, d.ref); },
  stop() { const c = clock; if (c.ref === 'iv') { clock = null; keepClock(); $('timer').hidden = true; return; } log(c.kind, c.ref); toast('Session saved.'); },
  focus(d) { for (const [k, m] of Object.entries(S.log)) if (m.items.some(x => x.t === +d.t)) St.put('log', k, { items: m.items.map(x => x.t === +d.t ? Object.assign({}, x, { focus: +d.v }) : x) }); toast('Thanks, noted.'); },
  pick(d) { Z.pick = +d.i; Fun.sound('pick'); paint(); const e = app.querySelector(`[data-i="${d.i}"]`); if (e) e.focus({ preventScroll: true }); },
  answer(d) { const q = Z.list[Z.i], pick = d.idk ? '' : q.opts[Z.pick]; if (d.idk) Z.pick = null; Z.res[Z.i] = { ok: pick === q.right, sure: !!d.sure, pick, id: q.id }; Z.shown = true; paint(); const ok = Z.res[Z.i].ok; Fun.sound(ok ? 'right' : 'wrong'); if (ok) Fun.burst(app.querySelector('.opt.r')); },
  qnext() { const q = Z.list[Z.i], r = Z.res[Z.i], th = take('think'); if (!r.ok && !Z.noBook) saveMistake(q, r, th); if (Z.i + 1 < Z.list.length) { Z.i++; Z.pick = null; Z.shown = false; smooth(paint); } else { const z = Z; Z = null; z.onEnd(z.res); smooth(paint); scrollTo(0, 0); } },
  teach(d) { const g = +d.g || 0, r = 't-' + d.id; ui.tl = { id: d.id, g, r: 0, L: E.lesson(S, C, d.id, g), st: '' }; since = Date.now(); if (route !== r) to('#' + r); else { smooth(paint); scrollTo(0, 0); } },
  tltest() {
    const l = ui.tl, k = E.ROUND, way = l.L.rounds[l.r].way.id;
    quiz(l.L.qs.slice(l.r * k, l.r * k + k), r => {
      const ok = r.every(x => x.ok);
      if (way) { const w = S.meta.ways || {}, o = w[way] || [0, 0]; setMeta('ways', Object.assign({}, w, { [way]: [o[0] + (ok ? 1 : 0), o[1] + 1] })); }
      l.guess = r.some(x => x.ok && !x.sure); l.st = ok ? 'pass' : l.r + 1 < l.L.rounds.length ? '' : 'stuck';
      if (ok) { const x = S.topics[l.id]; if (x && x.s) setT(l.id, { taught: Object.assign({}, x.taught, { [l.g]: 1 }) }); } else if (l.st === '') l.r++;
      if (l.st) log('learn', l.id);
    }, { noBook: 1 });
  },
  tlmore() { ui.tl.r++; ui.tl.st = ''; smooth(paint); scrollTo(0, 0); },
  tlend() { ui.tl = null; smooth(paint); scrollTo(0, 0); },
  dadd(d) { const v = take('dbt-' + (d.id || 'new')); if (!v) return toast('Write your doubt first.'); let topic = d.id; if (!topic) { const m = E.matchDoubt(C, v)[0]; topic = m ? m.id : ''; } setD('q' + Date.now().toString(36), { text: v, topic, at: Date.now() }); toast('Saved. It will come back tomorrow, or tackle it now under Learn, Doubts.'); if (ui.tl && ui.tl.st === 'stuck') ui.tl = null; paint(); },
  dask(d) { copy(doubtPrompt(getD(d.id)), 'Copied. Paste it into any AI tool.'); },
  dcopy() { copy('I am a first-year electronics student. Help me clear these doubts one at a time. For each, explain it in about four lines, ask me two questions, and explain it another way if I miss one.\n\n' + E.doubts(S).filter(x => !x.ans).map((x, i) => `${i + 1}. ${x.text}${C.topics[x.topic] ? ' (' + C.topics[x.topic].name + ')' : ''}`).join('\n'), 'All open doubts copied.'); },
  dans(d) { const v = take('ans-' + d.id); if (!v) return toast('Write the answer in your own words first.'); setD(d.id, { ans: v, rev: 0, due: E.add(today(), 1) }); log('learn', 'doubt'); toast('Doubt cleared. It comes back tomorrow for a quick check.'); to('#doubts'); },
  dlater(d) { setD(d.id, { tried: today() }); toast('It will come back tomorrow.'); to('#today'); },
  ddel(d) { take('ans-' + d.id); setD(d.id, null); toast('Deleted.'); to('#doubts'); },
  rvd(d) { const r = ui.rv, it = r.list[r.i], ok = !!d.ok; take('rv-' + it.id); setD(it.id, E.review(getD(it.id), ok, today())); log('review', it.id, { ok }); if (ok) r.ok++; r.i++; r.show = 0; if (r.i === r.list.length && r.ok === r.i) cheer(); smooth(paint); scrollTo(0, 0); },
  begin(d) { const a = E.active(S); if (a && a !== d.id) setT(a, { s: 'parked' }); setT(d.id, { s: 'active', step: (S.topics[d.id] || {}).step || 0 }); smooth(paint); },
  park(d) { setT(d.id, { s: 'parked' }); toast('Parked. Your progress is kept.'); to('#today'); },
  pre(d) { const t = C.topics[d.id]; quiz(E.shuffle(t.qs).slice(0, 2), r => { const all = r.every(x => x.ok && x.sure); log('check', d.id); setT(d.id, { missed: r.filter(x => !x.ok).map(x => x.id), known: r.filter(x => x.ok && x.sure).map(x => x.id), pre: r.filter(x => x.ok).length, step: all ? 4 : 1 }); toast(all ? 'You know this already. Try the test now.' : 'Good. Now you know what to look for.'); }, { noBook: 1 }); },
  step(d) { const t = C.topics[d.id], st = S.topics[d.id].step || 0, x = { step: E.nextOf(t, st) }; if (st === 1) { const n = take('note-' + d.id); if (n) x.note = n; } if (st === 3) take('app-' + d.id); log(d.kind, d.id); setT(d.id, x); smooth(paint); scrollTo(0, 0); },
  back(d) { setT(d.id, { step: C.topics[d.id].p.length ? 2 : 1 }); smooth(paint); },
  gate(d) { quiz(E.doneTest(S, C, d.id), r => { const ok = r.filter(x => x.ok).length, pass = E.passes(ok, r.length), g = (S.topics[d.id].gates || []).concat({ t: Date.now(), ok, n: r.length, pass }); log('apply', d.id); if (pass) { const was = E.progress(S, C).i; setT(d.id, { s: 'done', gates: g, doneAt: Date.now(), rev: 0, due: E.add(today(), 1), step: 4 }); const g2 = E.progress(S, C); ui.up = g2.i > was ? g2.name : ''; ui.win = d.id; keepBadges(); cheer(); } else { setT(d.id, { gates: g, step: C.topics[d.id].p.length ? 2 : 1 }); toast(`${ok} of ${r.length}. Not yet, but now you know exactly what to fix.`, 5000); } }, { mixed: 1 }); },
  extra(d) { quiz(E.shuffle(C.topics[d.id].qs).slice(0, 4), r => { log('apply', d.id); toast(r.filter(x => x.ok).length + ' of ' + r.length + ' right.'); }); },
  redo(d) { const a = E.active(S); if (a) setT(a, { s: 'parked' }); setT(d.id, { s: 'active', step: 1, gates: [], taught: {} }); smooth(paint); },
  askai(d) { const t = C.topics[d.id]; copy(`I am an electronics undergraduate learning ${t.name} (${C.sub[t.sid].name}). I am stuck on: [WRITE IT HERE]. Do not give me the answer straight away. Ask me one question at a time to find what I misunderstand, then give me one new problem to check.`, 'Copied. Paste it into any AI tool.'); },
  rvshow() { ui.rv.show = 1; paint(); },
  rvq() {
    const r = ui.rv, it = r.list[r.i], keys = [...app.querySelectorAll('[data-key]')], had = keys.length ? keys.filter(x => x.checked).length / keys.length : 1;
    const q = it.kind === 'topic' ? E.shuffle(C.topics[it.id].qs)[0] : E.findQ(C, it.id);
    quiz([q], a => { const ok = a[0].ok && had >= .6; if (it.kind === 'topic') { St.put('topics', it.id, E.review(S.topics[it.id], ok, today())); take('rv-' + it.id); } else if (a[0].ok) St.put('mistakes', it.id, E.review(S.mistakes[it.id], true, today())); log('review', it.id, { ok }); if (ok) r.ok++; r.i++; r.show = 0; if (r.i === r.list.length && r.ok === r.i) cheer(); });
  },
  mon(d) { if (d.n === '0') { ui.day = ui.month = null; } else { const m = E.at((ui.month || (ui.day || today()).slice(0, 7)) + '-01'); m.setMonth(m.getMonth() + +d.n); ui.month = E.day(m).slice(0, 7); } smooth(paint); },
  day(d) { ui.day = d.d; ui.month = d.d.slice(0, 7); paint(); const e = app.querySelector(`[data-d="${d.d}"]`); if (e) e.focus({ preventScroll: true }); },
  delev(d) { St.put('events', d.id, null); paint(); },
  ics() {
    const f = s => s.replace(/-/g, ''), p = prof(), x = t => String(t).replace(/([,;\\])/g, '\\$1').replace(/\n/g, ' '), ev = [], stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), one = (id, d, t, rule, min) => ev.push('BEGIN:VEVENT', 'UID:' + id + '@tapeout', 'DTSTAMP:' + stamp, ...(rule || min ? ['DTSTART:' + f(d) + 'T' + min.replace(':', '') + '00', 'DURATION:PT30M'] : ['DTSTART;VALUE=DATE:' + f(d)]), ...(rule ? ['RRULE:' + rule] : []), 'SUMMARY:' + x(t), 'END:VEVENT');
    if (p.days.length) { let d = today(); while (!p.days.includes(E.at(d).getDay())) d = E.add(d, 1); one('study', d, 'Tapeout: one small step', 'FREQ=WEEKLY;COUNT=' + p.days.length * 16 + ';BYDAY=' + p.days.map(i => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][i]).join(','), p.time); }
    Object.entries(S.events).forEach(([id, e]) => one(id, e.date, e.title, '', e.time)); TAPEOUT.internships.forEach(i => { if (i.apply + '-01' > today()) one('in-' + i.id, i.apply + '-01', 'Check applications: ' + i.name); });
    download('tapeout-calendar.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tapeout//EN', ...ev, 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
  },
  finish(d) { const f = app.querySelector('[data-form=project]'); F.project(f, d.id, 1); St.put('projects', d.id, Object.assign(P(d.id), { finished: today() })); keepBadges(); cheer(); toast('Finished. It is on your resume now.'); smooth(paint); },
  iv(d) { ui.iv = { list: [d.id], i: 0, sc: [] }; smooth(paint); scrollTo(0, 0); },
  ivdue() { ui.iv = { list: ivAll().filter(q => (ivS()[q.id] || {}).due <= today()).slice(0, 5).map(q => q.id), i: 0, sc: [] }; smooth(paint); },
  mock() { const a = ivAll(), kn = new Set(C.subs.filter(s => s.topics.some(t => (S.topics[t.id] || {}).s)).map(s => s.id)), tech = E.shuffle(a.filter(q => q.sid && (!kn.size || kn.has(q.sid)))), pr = E.shuffle(a.filter(q => !q.sid && !q.id.startsWith('hr'))).slice(0, 1), hr = a.filter(q => q.id.startsWith('hr')); ui.iv = { list: [hr[0]].concat(pr, tech.slice(0, 3 - pr.length), E.shuffle(hr.slice(1)).slice(0, 1)).map(q => q.id), i: 0, sc: [] }; const spare = tech.map(q => q.id).concat(a.map(q => q.id)).filter(x => !ui.iv.list.includes(x)); while (ui.iv.list.length < 5) ui.iv.list.splice(1, 0, spare.shift()); smooth(paint); scrollTo(0, 0); },
  ivshow() { ui.iv.show = 1; paint(); },
  ivnext() { const v = ui.iv, id = v.list[v.i], k = [...app.querySelectorAll('[data-key]')], sc = k.filter(x => x.checked).length / k.length, o = ivS()[id] || {}, r = E.review({ rev: o.rev, miss: o.miss }, sc >= .75, today()); v.sc.push(sc); setMeta('interview', Object.assign({}, ivS(), { [id]: { sc, rev: r.rev, miss: r.miss, due: r.due || undefined } })); take('iv-' + id); if (clock && clock.ref === 'iv') { clock = null; keepClock(); $('timer').hidden = true; } v.i++; v.show = 0; if (v.i >= v.list.length) log('apply', 'interview'); smooth(paint); scrollTo(0, 0); },
  ivend() { ui.iv = null; smooth(paint); },
  deljob(d) { St.put('career', d.id, null); paint(); },
  rcopy() { copy($('paper').innerText, 'Resume copied.'); }, print() { window.print(); },
  rsave() { const n = (prof().name || 'resume').replace(/[^\w ]/g, '').trim().replace(/ +/g, '-') || 'resume'; download(n + '-resume.html', '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Resume</title><style>body{font:11pt/1.4 Arial,sans-serif;max-width:190mm;margin:12mm auto;padding:0 8mm;color:#111}h1{font-size:20pt;margin:0}h2{font-size:12pt;border-bottom:1px solid #111;margin:12px 0 5px}p,ul{margin:3px 0}a{color:inherit}</style>' + resume(ui.role || prof().role || 'rtl').html + '</html>', 'text/html'); },
  sty(d) { const m = S.meta.style || {}, a = Array.from({ length: SQ.length }, (_, k) => (m.a || [])[k] ?? null), i = a.findIndex(x => x === null); a[i] = d.v; setMeta('style', Object.assign({}, m, { a, on: today() })); smooth(paint); scrollTo(0, 0); },
  styback() { const m = S.meta.style, a = m.a.slice(); let i = a.findIndex(x => x === null); a[i - 1] = null; setMeta('style', Object.assign({}, m, { a })); smooth(paint); },
  styagain() { const m = S.meta.style, n = {}; m.a.slice(0, 10).forEach(x => n[x] = (n[x] || 0) + 1); setMeta('style', { a: [], hist: (m.hist || []).concat(Object.keys(n).sort((a, b) => n[b] - n[a])[0]) }); smooth(paint); },
  cpprompt() { copy(packPrompt(), 'Prompt copied.'); },
  addpack() { const m = $('packmsg'); let p; try { p = JSON.parse((drafts.pack || '').replace(/^[^{]*/, '').replace(/[^}]*$/, '')); } catch (e) { m.innerHTML = '<p class="bad">That is not valid JSON. Copy the whole answer, from the first { to the last }.</p>'; return; } const e = E.checkPack(p, C); if (e.length) { m.innerHTML = `<ul class="bad">${e.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; return; } take('pack'); St.put('packs', 'x' + Date.now().toString(36), p); C = E.buildIndex(TAPEOUT, S.packs); toast('Added to your roadmap.'); smooth(paint); },
  delpack(d) { St.put('packs', d.id, null); C = E.buildIndex(TAPEOUT, S.packs); paint(); },
  export() { download('tapeout-backup-' + today() + '.json', St.exportAll(), 'application/json'); },
  askwipe() { ui.wipe = 1; paint(); }, nowipe() { ui.wipe = 0; paint(); }, wipe() { St.clear(); C = E.buildIndex(TAPEOUT, S.packs); drafts = {}; saveDrafts(); ui.wipe = 0; to('#today'); toast('Everything was deleted.'); }
};
const F = {
  event() { St.put('events', 'e' + Date.now(), { title: $('ev-title').value.trim(), type: $('ev-type').value, time: $('ev-time').value, date: ui.day || today() }); paint(); toast('Added.'); },
  project(f, id, quiet) { St.put('projects', id, Object.assign(P(id), { what: $('pr-what').value.trim(), how: $('pr-how').value.trim(), res: $('pr-res').value.trim(), link: $('pr-link').value.trim(), fun: +$('pr-fun').value || null })); if (!quiet) toast('Saved.'); },
  job() { St.put('career', 'j' + Date.now(), { custom: 1, name: $('jb-name').value.trim(), date: $('jb-date').value, u: $('jb-u').value.trim(), note: $('jb-note').value.trim(), status: 'Saved' }); if ($('jb-date').value) St.put('events', 'j' + Date.now(), { title: 'Deadline: ' + $('jb-name').value.trim(), type: 'apply', date: $('jb-date').value, time: '' }); paint(); toast('Added.'); },
  resume() { const p = Object.assign({}, S.meta.profile); ['name', 'email', 'phone', 'links', 'college', 'degree', 'cgpa', 'exp'].forEach(k => p[k] = $('rs-' + k).value.trim()); setMeta('profile', p); paint(); toast('Saved.'); },
  profile() { const p = Object.assign({}, S.meta.profile, { hours: Math.max(1, +$('st-hours').value || 4), time: $('st-time').value || '19:00', target: $('st-target').value, days: [0, 1, 2, 3, 4, 5, 6].filter(d => $('st-d' + d).checked) }); const b = +$('st-block').value; if (b) p.block = b; else delete p.block; setMeta('profile', p); paint(); toast('Saved. Your plan is updated.'); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled && A[b.dataset.act]) A[b.dataset.act](b.dataset, b); });
document.addEventListener('keydown', e => {     // quizzes from the keyboard
  if (!Z || Z.at !== route || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const el = e.target.closest('button,a,summary'), n = '1234'.indexOf(e.key), press = s => { const b = app.querySelector(s); if (b && !b.disabled) { e.preventDefault(); b.click(); } };
  if (!Z.shown && n >= 0 && n < Z.list[Z.i].opts.length) press(`.opt[data-i="${n}"]`);
  else if (!Z.shown && e.key.toLowerCase() === 'g') press('[data-act=answer]:not([data-sure]):not([data-idk])');
  else if (e.key === 'Enter' && (!el || (el.matches('.opt[aria-pressed=true]') && !Z.shown))) press(Z.shown ? '[data-act=qnext]' : '[data-act=answer][data-sure]');
});
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (F[f.dataset.form]) F[f.dataset.form](f, f.dataset.id); });
document.addEventListener('input', e => { if ('draft' in e.target.dataset) { drafts[e.target.id] = e.target.value; saveDrafts(); } });
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (d.task !== undefined) { const p = P(d.id), i = +d.task; p.done = t.checked ? p.done.concat(i) : p.done.filter(x => x !== i); const f = app.querySelector('[data-form=project]'); if (f) F.project(f, d.id, 1); St.put('projects', d.id, Object.assign(P(d.id), { done: p.done }, t.checked ? {} : { finished: null })); if (t.checked) { log('project', d.id); toast('One task closer.'); } paint(); }
  if (d.status !== undefined) St.put('career', d.status, Object.assign({}, S.career[d.status], { status: t.value }));
  if (d.look !== undefined) { setMeta('look', Object.assign({}, S.meta.look, { [d.look]: t.value })); look(); Fun.sound('right'); }
  if (d.role !== undefined) { ui.role = t.value; paint(); }
  if (t.id === 'imp' && t.files[0]) { try { St.importAll(await t.files[0].text()); C = E.buildIndex(TAPEOUT, S.packs); paint(); toast('Backup imported.'); } catch (x) { toast('That file could not be read as a Tapeout backup.'); } }
});
// gentle tilt of the die on computers
app.addEventListener('pointermove', e => { const d = $('die'); if (!d || e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const r = d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; d.style.transform = Math.abs(x) < .6 && Math.abs(y) < .6 ? `perspective(1100px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg)` : ''; });
// new data from another device: redraw unless you are in the middle of something
St.on(k => { if (k === 'remote') { C = E.buildIndex(TAPEOUT, S.packs); if (!Z && !ui.iv && !ui.rv && !ui.tl && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) paint(); else stale = true; } else if (k === 'state' && $('sync') && route === 'data' && !/INPUT|SELECT/.test((document.activeElement || {}).tagName)) paint(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !Z && !ui.iv && !ui.rv && app.dataset.r === 'today') paint(); });
addEventListener('hashchange', nav); nav(); tick(); St.connect();
})();

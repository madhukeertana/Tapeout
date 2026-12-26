/* Fun: Bit the mascot, little icons, confetti and sounds. Nothing here decides anything or saves anything. */
(function () {
  'use strict';
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  // ---------- Bit, a small chip with feelings ----------
  const EYES = {
    happy: '<g class="eyes"><circle cx="39" cy="47" r="5"/><circle cx="61" cy="47" r="5"/></g>',
    joy: '<path class="ln" d="M33 49q6-9 12 0M55 49q6-9 12 0"/>',
    oops: '<g class="eyes"><circle cx="39" cy="49" r="4"/><circle cx="61" cy="49" r="4"/></g><path class="ln" d="M33 41l9-3M67 41l-9-3"/>',
    think: '<g class="eyes"><circle cx="42" cy="44" r="5"/><circle cx="64" cy="44" r="5"/></g>',
    sleep: '<path class="ln" d="M33 47q6 6 12 0M55 47q6 6 12 0"/>'
  };
  const MOUTH = { happy: '<path class="ln" d="M42 58q8 7 16 0"/>', joy: '<path d="M40 56h20q-2 12-10 12t-10-12z"/>', oops: '<path class="ln" d="M43 62q3.500-5 7 0t7 0"/>', think: '<path class="ln" d="M46 60h9"/>', sleep: '<circle cx="50" cy="60" r="3"/>' };
  const pins = [34, 50, 66].map(y => `<path d="M8 ${y}h12M80 ${y}h12"/>`).join('') + [38, 62].map(x => `<path d="M${x} 82v11h${x < 50 ? -6 : 6}"/>`).join('');
  const bit = (mood, cls) => { const m = EYES[mood] ? mood : 'happy'; return `<svg class="bit ${m} ${cls || ''}" viewBox="0 0 100 100" aria-hidden="true"><g class="pins">${pins}</g><rect class="body" x="16" y="18" width="68" height="66" rx="17"/><circle class="led" cx="50" cy="10" r="4"/><path class="pins" d="M50 14v5"/><rect class="face" x="24" y="29" width="52" height="45" rx="12"/><g class="look">${EYES[m]}${MOUTH[m]}</g>${m === 'sleep' ? '<text x="80" y="20">z</text>' : ''}</svg>`; };

  const LINES = [
    'There are 10 kinds of people: those who read binary, and those who don’t.',
    'The Intel 4004 came out in 1971 with about 2,300 transistors. We all start small.',
    'DRAM forgets unless it is refreshed many times a second. You only need days 1, 3, 7 and 21.',
    'Why did the flip-flop miss the bus? Setup violation. It arrived too close to the clock edge.',
    'XOR’s dating profile: “Only happy when we disagree.”',
    'NAND can build every other gate by itself. Be like NAND.',
    'I asked a floating input how it was feeling. It couldn’t say.',
    'Chip designs once went to the factory on magnetic tape. That is the usual story behind the word “tapeout”.',
    'Debugging tip: explain the problem to me out loud. I won’t judge. I can’t, I’m a chip.',
    'My favourite exercise? Shift registers. One step at a time.',
    'Sand, heat, light and patience. That is how chips get made, and engineers too.',
    'A latch is transparent. I respect that in a friend.'
  ];
  let at = Math.floor(Math.random() * LINES.length);
  const line = () => LINES[at++ % LINES.length];

  // ---------- icons, one per subject, plus a few for badges ----------
  const G = {
    dig: '<path d="M7 5h5a7 7 0 0 1 0 14H7zM2 9h5M2 15h5M19 12h3"/>',
    ver: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6M13.500 4l-3 16"/>',
    c: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9l3 3-3 3M13 15h4"/>',
    ana: '<path d="M2 12c2.500-9 5-9 7.500 0S15 21 17 12c1-4 3-6 5-6"/>',
    scr: '<circle cx="6" cy="5" r="2.500"/><circle cx="6" cy="19" r="2.500"/><circle cx="18" cy="8" r="2.500"/><path d="M6 7.500v9M18 10.500c0 4-6 3-11 6.500"/>',
    arc: '<rect x="3" y="3" width="7" height="7" rx="1.500"/><rect x="14" y="3" width="7" height="7" rx="1.500"/><rect x="8.500" y="14" width="7" height="7" rx="1.500"/><path d="M6.500 10v2h11v-2M12 12v2"/>',
    cmo: '<path d="M3 12h6M9 6v12M12.500 6v12M12.500 8H20V3M12.500 16H20v5"/>',
    emb: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
    fpg: '<path d="M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5zM9 6.500h6M9 17.500h6M6.500 9v6M17.500 9v6"/>',
    sta: '<path d="M2 17h4V7h6v10h6V7h4"/>',
    vfy: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5"/>',
    phy: '<path d="M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5"/>',
    avl: '<path d="M5 4l14 8-14 8zM8 9h3M8 15h3M9.500 13.500v3M19 12h3M2 9h3M2 15h3"/>',
    apt: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 11c.5.500.5 1 .5 2h6c0-1 0-1.500.5-2A6 6 0 0 0 12 3z"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 2v4M14 2v4M10 18v4M14 18v4M2 10h4M2 14h4M18 10h4M18 14h4"/>',
    spark: '<path d="M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z"/>',
    bug: '<rect x="8" y="8" width="8" height="12" rx="4"/><path d="M9 8a3 3 0 0 1 6 0M4 8l4 3M20 8l-4 3M3 14h5M16 14h5M4 20l4-3M20 20l-4-3"/>',
    loop: '<path d="M20 11a8 8 0 0 0-14-4L3 10M3 4v6h6M4 13a8 8 0 0 0 14 4l3-3M21 20v-6h-6"/>',
    tool: '<path d="M14 6a4 4 0 0 0 5 5l-8.500 8.500a2.800 2.800 0 0 1-4-4L15 7M14 6l3-3 4 4-2 4"/>',
    talk: '<path d="M4 4h16v12h-8l-5 4v-4H4zM8 9h8M8 12h5"/>',
    ask: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .800-1 1.700M12 17v.1"/>',
    bolt: '<path d="M13 2L5 14h6l-1 8 9-12h-6z"/>'
  };
  const glyph = id => `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">${G[id] || G.chip}</svg>`;

  // ---------- confetti: tiny dies in the wafer colours ----------
  function burst(el, n) {
    if (calm() || !document.body.animate) return;
    const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight * .3, width: 0, height: 0 }, x = r.left + r.width / 2, y = r.top + r.height / 2, big = !el;
    const box = document.createElement('div'); box.className = 'bits'; box.setAttribute('aria-hidden', 'true');
    const cs = ['#ff7a63', '#e8bd68', '#58c9b9', '#8b7bf0', '#f6dda4'];
    for (let i = 0; i < (n || 14); i++) {
      const p = document.createElement('i'), a = Math.random() * 6.283, d = (big ? 120 : 50) + Math.random() * (big ? 320 : 110), dx = Math.cos(a) * d + (el ? (Math.random() - .5) * r.width * .7 : 0), dy = Math.sin(a) * d * .7 - (big ? 90 : 20), turn = Math.random() * 720 - 360;
      p.style.cssText = `left:${x}px;top:${y}px;background:${cs[i % cs.length]}`; box.append(p);
      p.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${turn * .6}deg)`, opacity: 1, offset: .45, easing: 'ease-in' }, { transform: `translate(${dx * 1.15}px,${dy + (big ? 460 : 90)}px) rotate(${turn}deg)`, opacity: 0 }], { duration: (big ? 1700 : 800) + Math.random() * 500, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' });
    }
    document.body.append(box); setTimeout(() => box.remove(), 2600);
  }

  // ---------- sounds, off until switched on in Settings ----------
  let ac = null; const NOTES = { right: [660, 880], wrong: [220, 196], win: [523, 659, 784, 1047], pick: [440] };
  function sound(name) {
    if (!api.soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      NOTES[name].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(name === 'pick' ? .04 : .1, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .24); });
    } catch (e) {}
  }
  const api = window.Fun = { bit, line, glyph, burst, sound, soundOn: false };
})();

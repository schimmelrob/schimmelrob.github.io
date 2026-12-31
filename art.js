/* Animated strip on the start page.
   In index.html:  <canvas data-look="strokes" data-model="conform">
   data-look:   strokes | weave
   data-model:  conform | order | tipping | identity | both                      */
(() => {
const R = Math.random, rnd = n => Math.floor(R() * n), PI = Math.PI;
const INK = '#23163d', COBALT = '#2430a8', PURPLE = '#8657d6', LILAC = '#b195ea', WHITE = '#ffffff', GROUND = '#dccdf3';
const NORM = [INK, WHITE, PURPLE, COBALT, LILAC];              // weave: colour of each norm
const WHEEL = [INK, COBALT, PURPLE, WHITE, '#f6efe2', LILAC];  // weave: colour of each direction
const RULE = { theta: .5, thetaGroups: .43, beta: 16, pace: .07, recruit: .0006 };

const wrap = d => Math.atan2(Math.sin(d), Math.cos(d));
const wrapLine = d => wrap(2 * d) / 2;                          // strokes have no head, so 0 and 180 degrees are the same

/* ---------- the population and its rules (no drawing here) ---------- */
function population(w, h, model) {
  const n = w * h, P = { w, h, n, model, t: 0, nb: [], a: [], g: [], tr: [], nw: [], cm: [], fl: [], nov: [], d: [], jit: [] };
  for (let i = 0; i < n; i++) {
    const x = i % w, y = i / w | 0, l = [];
    if (h === 1) for (let k = 1; k < 5; k++) l.push((x + k) % w, (x - k + w) % w);
    else for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
      const X = x + dx, Y = y + dy; if ((dx || dy) && X >= 0 && Y >= 0 && X < w && Y < h) l.push(Y * w + X);
    }
    P.nb.push(l); P.a.push(R() * 2 * PI); P.tr.push(0); P.nw.push(0); P.cm.push(0); P.fl.push(0); P.nov.push(0); P.d.push(0); P.jit.push((R() - .5) * .22);
  }
  // two groups living in patches
  const seeds = Math.max(4, 2 * Math.round(w / (h === 1 ? 20 : 15)));
  if (h === 1) for (let i = 0; i < n; i++) P.g.push(Math.floor(i / n * seeds) % 2);
  else {
    const s = Array.from({ length: seeds }, (_, k) => [(k + .5 + (R() - .5) * .5) * w / seeds, h * (.5 + (R() - .5) * .8), k % 2]);
    for (let i = 0; i < n; i++) { const x = i % w, y = i / w | 0; let b = 1e9, g = 0; for (const q of s) { const e = (q[0] - x) ** 2 + .35 * (q[1] - y) ** 2 + R() * 4; if (e < b) { b = e; g = q[2]; } } P.g.push(g); }
  }
  P.next = 1; P.spark = 1; P.strong = true; P.phase = 'rest'; P.wait = 40; P.pool = 0;
  if (model === 'tipping' || model === 'both') P.a = P.a.map((_, i) => P.jit[i]);
  return P;
}
const share = (P, f) => { let a = 0, b = 0; for (let i = 0; i < P.n; i++) if (!f || f(i)) { b++; a += P.nw[i]; } return b ? a / b : 0; };
const committed = P => { let a = 0, b = 0; for (let i = 0; i < P.n; i++) if (P.model !== 'both' || P.g[i] === P.spark) { b++; a += P.cm[i]; } return a / b; };

function stepConform(P) {
  P.t++; if (P.t % 110 === 0) poke(P, rnd(P.n));
  P.a = P.a.map((v, i) => {
    let x = 0, y = 0; for (const j of P.nb[i]) { x += Math.cos(P.a[j]); y += Math.sin(P.a[j]); }
    const df = wrap(Math.atan2(y, x) - v); P.d[i] = P.d[i] * .93 + Math.abs(df) * .07;
    return v + df * .045 + (R() - .5) * .09 + .004;
  });
}
/* Two resting states. You follow your neighbours only if things look orderly, around you and overall (P.G).
   Order keeps itself going, and so does disorder. Shocks build up until order gives way.
   It then stays disordered until clicks plant enough aligned patches. */
const ORDER = { theta: .7, steep: 22, noise: .4 };
const hits = (P, i, r, f) => { const x = i % P.w, y = i / P.w | 0; for (let j = 0; j < P.n; j++) if (Math.hypot(j % P.w - x, (j / P.w | 0) - y) < r) f(j); };
const scramble = (P, i, r) => hits(P, i, r, j => { P.a[j] = R() * 2 * PI; P.d[j] = .9; P.hold[j] = 0; });
function organise(P, i, r) { if (P.dir === undefined) P.dir = R() * 2 * PI; hits(P, i, r, j => { P.a[j] = P.dir + (R() - .5) * .2; P.d[j] = 0; P.hold[j] = 360; }); }
function stepOrder(P, quiet) {
  if (!P.hold) { P.hold = P.a.map(() => 0); P.mode = 'order'; P.G = 1; P.gapT = 130; P.due = 130; for (let k = 0; k < 90; k++) stepConform(P); P.t = 0; }
  P.t++;
  if (P.mode === 'order' && !quiet && --P.due <= 0) { scramble(P, rnd(P.n), Math.sqrt(P.n * .07 / PI) + 1); P.gapT = Math.max(14, P.gapT * .84); P.due = P.gapT; }
  let G = 0;
  P.a = P.a.map((v, i) => {
    let x = 0, y = 0; for (const j of P.nb[i]) { x += Math.cos(P.a[j]); y += Math.sin(P.a[j]); }
    const r = Math.hypot(x, y) / P.nb[i].length, f = P.hold[i] ? 1 : 1 / (1 + Math.exp(-ORDER.steep * (.5 * r + .5 * P.G - ORDER.theta)));
    if (P.hold[i]) P.hold[i]--; G += r;
    const df = wrap(Math.atan2(y, x) - v); P.d[i] = P.d[i] * .93 + Math.abs(df) * .07;
    return v + df * .06 * f + (R() - .5) * (.08 + ORDER.noise * (1 - f)) + .004 * f;
  });
  P.G = P.G * .9 + G / P.n * .1;
  if (P.mode === 'order' && P.G < .42) { P.mode = 'disorder'; P.dir = undefined; }
  if (P.mode === 'disorder' && P.G > .86) { P.mode = 'order'; P.gapT = 150; P.due = 260; }
}
/* Identity: move towards your own group. k is how you treat the other group:
   +1 you copy them like anyone else, -1 you turn away from them. */
function stepIdentity(P) {
  P.t++; const k = P.k = Math.max(-1, Math.min(1, 1.7 * Math.cos(P.t * 2 * PI / 660)));
  const c = P.a.map(v => Math.cos(2 * v)), s = P.a.map(v => Math.sin(2 * v)), m = [[0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < P.n; i++) { const q = m[P.g[i]]; q[0] += c[i]; q[1] += s[i]; q[2]++; }
  m.forEach(q => { q[0] /= q[2] || 1; q[1] /= q[2] || 1; });
  P.gap = Math.abs(wrap(Math.atan2(m[0][1], m[0][0]) - Math.atan2(m[1][1], m[1][0]))) / 2;
  P.a = P.a.map((v, i) => {
    const g = P.g[i], o = m[g], u = m[1 - g]; let x = 3 * (o[0] + k * u[0]), y = 3 * (o[1] + k * u[1]);
    for (const j of P.nb[i]) { const f = P.g[j] === g ? 1 : k; x += f * c[j]; y += f * s[j]; }
    const df = wrap(Math.atan2(y, x) - 2 * v) / 2; P.d[i] = P.d[i] * .93 + Math.abs(df) * .07;
    return v + df * .06 + (R() - .5) * .12 + .002;
  });
}
/* Tipping: a new norm needs enough neighbours before others switch. Committed people never switch back.
   With strong identity ("both"), only your own group persuades you and the other group puts you off. */
function pull(P, i) {
  let own = 0, no = 0, oth = 0, nt = 0;
  for (const j of P.nb[i]) if (P.g[j] === P.g[i]) { no++; own += P.nw[j]; } else { nt++; oth += P.nw[j]; }
  if (P.model === 'both' && P.strong) return (no ? own / no : 0) - (nt ? .8 * oth / nt : 0);
  return (own + oth) / (no + nt);
}
function recruit(P) {
  const l = []; for (let i = 0; i < P.n; i++) if (!P.cm[i] && (P.model !== 'both' || P.g[i] === P.spark)) l.push(i);
  if (l.length) { const i = l[rnd(l.length)]; P.cm[i] = P.nw[i] = 1; P.fl[i] = 1; }
}
function newRound(P) {
  for (let i = 0; i < P.n; i++) { if (P.nw[i]) P.tr[i] = P.next; P.nw[i] = P.cm[i] = 0; }
  const used = new Set(P.tr), far = t => Math.min(...[...used].map(u => Math.min((t - u + 5) % 5, (u - t + 5) % 5)));
  const free = [0, 1, 2, 3, 4].filter(t => !used.has(t)).sort((a, b) => far(b) - far(a) || R() - .5);
  P.next = free.length ? free[0] : rnd(5); P.spark = rnd(2); P.strong = !P.strong; P.phase = 'rest'; P.wait = 70; P.pool = 0;
}
function stepTipping(P, hold) {
  P.t++;
  if (!hold) {
    if (P.phase === 'rest' && --P.wait <= 0) P.phase = 'build';
    if (P.phase === 'build') {
      const elig = P.model === 'both' ? P.g.filter(g => g === P.spark).length : P.n;
      if (committed(P) < .5) { P.pool += RULE.recruit * elig; while (P.pool >= 1) { P.pool--; recruit(P); } }
      const got = P.model === 'both' && P.strong ? share(P, i => P.g[i] === P.spark) : share(P);
      if (got > .93) { P.phase = 'done'; P.wait = 120; }
    }
    if (P.phase === 'done' && --P.wait <= 0) newRound(P);
  }
  for (let i = 0; i < P.n; i++) {
    if (!P.cm[i] && R() < RULE.pace) {
      const v = R() < 1 / (1 + Math.exp(-RULE.beta * (pull(P, i) - (P.model === 'both' ? RULE.thetaGroups : RULE.theta)))) && (hold || P.phase !== 'rest') ? 1 : 0;
      if (v !== P.nw[i]) { P.nw[i] = v; P.fl[i] = 1; }
    }
    P.fl[i] *= .94; P.nov[i] += P.nw[i] ? (1 - P.nov[i]) * .2 : -P.nov[i] * .035;
    P.a[i] += wrapLine((P.nw[i] ? P.next : P.tr[i]) * PI / 5 + P.jit[i] - P.a[i]) * .13 + (R() - .5) * .05;
  }
}
function borders(P) { // weave only: group borders wander a little
  const g = P.g, n = P.n, at = i => (i + n) % n, take = (i, j) => { g[i] = g[j]; P.tr[i] = P.tr[j]; P.nw[i] = P.nw[j]; P.a[i] = P.a[j]; P.cm[i] = 0; };
  for (let i = 0; i < n; i++) { const j = at(i + 1); if (g[i] !== g[j] && R() < .3) {
    if (R() < .5) { if ([1, 2, 3, 4].every(k => g[at(i - k)] === g[i])) take(i, j); } else if ([1, 2, 3, 4].every(k => g[at(j + k)] === g[j])) { take(j, i); i++; } } }
}
function poke(P, i, r = P.h === 1 ? 5 : 4.2) {
  if (P.model === 'order') { const q = Math.sqrt(P.n * .09 / PI) + 1; return P.mode === 'disorder' ? organise(P, i, Math.sqrt(P.n * .15 / PI) + 1) : scramble(P, i, q); }
  if (P.phase === 'done' && P.model !== 'conform' && P.model !== 'identity') newRound(P);
  if (P.phase === 'rest') P.phase = 'build';
  const x = i % P.w, y = i / P.w | 0;
  for (let j = 0; j < P.n; j++) if (Math.hypot(j % P.w - x, (j / P.w | 0) - y) < r) {
    if (P.model === 'conform' || P.model === 'identity') { P.a[j] = R() * 2 * PI; P.d[j] = .9; }
    else if (R() < .5 && Math.hypot(j % P.w - x, (j / P.w | 0) - y) < r * .75) { P.cm[j] = P.nw[j] = 1; P.fl[j] = 1; }
  }
}
const stepPop = P => P.model === 'order' ? stepOrder(P) : P.model === 'conform' ? stepConform(P) : P.model === 'identity' ? stepIdentity(P) : stepTipping(P);
if (typeof module !== 'undefined') { module.exports = { population, stepPop, stepTipping, share, committed, RULE, poke, stepOrder, scramble, organise, ORDER }; return; }

/* ---------- drawing ---------- */
const hex = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)), HI = hex(INK), HW = hex(WHITE);
const fade = t => `rgb(${HI.map((v, k) => Math.round(v + (HW[k] - v) * t))})`;
function art(cv) {
  const g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, c = 0, P, rows = [], off = 0, copy = null, seen = true, last = 0;
  const A = { look: cv.dataset.look || 'strokes', model: cv.dataset.model || 'conform', run: !still, pal: { ground: null, crowd: '#111111', mid: cv.dataset.mid || '#5b3aa8', out: cv.dataset.out || WHITE } };
  const rowOf = () => {
    if (A.model === 'conform') { // plain copying from the row above
      const p = copy || Array.from({ length: P.n }, () => rnd(5)), n = P.n;
      copy = p.map((_, x) => { if (R() < .012) return rnd(5); const l = p[(x - 1 + n) % n], r = p[(x + 1) % n]; return l === r ? l : [l, p[x], r][rnd(3)]; });
      return copy.map(v => [NORM[v], 0, 0]);
    }
    return P.a.map((v, i) => A.model === 'identity'
      ? [WHEEL[Math.round(((v % PI + PI) % PI) / PI * 6) % 6], P.g[i], 0]
      : [NORM[P.nw[i] ? P.next : P.tr[i]], A.model === 'both' ? P.g[i] : 0, P.cm[i]]);
  };
  const step = () => {
    const weave = A.look === 'weave';
    if (!(weave && A.model === 'conform')) stepPop(P);
    if (weave) { off += c / 8; if (off >= c) { off -= c; if (A.model !== 'conform' && A.model !== 'tipping') borders(P); rows.push(rowOf()); while (rows.length > H / c + 2) rows.shift(); } }
  };
  // optional: colour each stroke by its direction, with a little stickiness so colours do not flicker
  const wheelOf = (i, v) => { const n = A.pal.wheel.length, u = ((v % PI + PI) % PI) / PI * n; P.b = P.b || [];
    let e = Math.abs(u - (P.b[i] + .5)); e = Math.min(e, n - e); if (!(e < .68)) P.b[i] = Math.floor(u) % n; return P.b[i]; };
  const draw = () => {
    g.clearRect(0, 0, W, H); if (A.pal.ground) { g.fillStyle = A.pal.ground; g.fillRect(0, 0, W, H); }
    if (A.look === 'weave') {
      rows.forEach((r, y) => r.forEach(([col, dot, stay], x) => {
        const X = x * c, Y = y * c - off, s = c - 1.5; g.fillStyle = col;
        if (dot) { g.beginPath(); g.arc(X + s / 2, Y + s / 2, s / 2, 0, 7); g.fill(); } else g.fillRect(X, Y, s, s);
        if (stay) { g.fillStyle = col === INK || col === COBALT ? WHITE : INK; g.fillRect(X + s * .36, Y + s * .36, s * .28, s * .28); }
      })); return;
    }
    g.lineCap = 'round'; const l = c * .43;
    for (let i = 0; i < P.n; i++) {
      const x = (i % P.w) * c, y = (i / P.w | 0) * c, d = P.d[i], v = P.a[i];
      if (A.model === 'conform' || A.model === 'order') { g.strokeStyle = d > .42 ? A.pal.out : A.pal.wheel ? A.pal.wheel[wheelOf(i, v)] : d > .24 ? A.pal.mid : A.pal.crowd; g.lineWidth = 2 + Math.min(3.5, d * 4); }
      else if (A.model === 'tipping') { g.strokeStyle = fade(P.nov[i]); g.lineWidth = 2 + 2 * P.nov[i] + 1.5 * P.fl[i]; }
      else if (A.model === 'identity') { g.strokeStyle = P.g[i] ? WHITE : INK; g.lineWidth = P.g[i] ? 3.6 : 2.4; }
      else { g.strokeStyle = P.fl[i] > .45 ? PURPLE : P.g[i] ? WHITE : INK; g.lineWidth = (P.g[i] ? 3.6 : 2.4) + 2 * P.fl[i]; }
      g.beginPath(); g.moveTo(x - Math.cos(v) * l, y - Math.sin(v) * l); g.lineTo(x + Math.cos(v) * l, y + Math.sin(v) * l); g.stroke();
    }
  };
  const start = () => {
    const small = W < 600, weave = A.look === 'weave'; c = weave ? (small ? 11 : 15) : small ? 17 : 24; copy = null; rows = []; off = 0;
    P = weave ? population(Math.ceil(W / c), 1, A.model) : population(Math.ceil(W / c) + 1, Math.ceil(H / c) + 1, A.model);
    const warm = weave ? Math.ceil(H / c + 2) * 8 : 40; for (let i = 0; i < warm; i++) step();
    if (still) for (let i = 0; i < 2500 && (A.model === 'tipping' || A.model === 'both') && share(P) < .35; i++) step();
    draw();
  };
  A.set = o => { Object.assign(A, o); start(); };
  A.step = step; A.draw = draw; A.pop = () => P;
  A.stats = () => {
    if (A.model === 'order') return { lines: [P.G], text: P.mode };
    if (A.model === 'identity') return { lines: [P.gap / (PI / 2)], text: Math.round(P.gap * 180 / PI) + '° apart' };
    if (A.model === 'tipping') { const s = share(P); return { lines: [s], text: Math.round(s * 100) + '% switched' }; }
    if (A.model === 'both') { const s = [0, 1].map(k => share(P, i => P.g[i] === k)); return { lines: s, text: P.strong ? 'strong identity' : 'weak identity' }; }
    return null;
  };
  A.toggle = () => A.run = !A.run;
  cv.addEventListener('click', e => {
    const b = cv.getBoundingClientRect(), x = Math.round((e.clientX - b.left) / c), y = Math.round((e.clientY - b.top) / c);
    if (A.look === 'weave' && A.model === 'conform') { const v = rnd(5); for (let k = -4; k <= 4; k++) if (copy[x + k] !== undefined) copy[x + k] = (k & 1) ? v : (v + 2) % 5; }
    else poke(P, A.look === 'weave' ? Math.min(P.n - 1, x) : Math.min(P.h - 1, y) * P.w + Math.min(P.w - 1, x));
    draw();
  });
  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || (w === W && h === H)) return;
    W = w; H = h; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); start();
  };
  const ro = new ResizeObserver(size); ro.observe(cv); size();
  const io = new IntersectionObserver(e => seen = e[e.length - 1].isIntersecting); io.observe(cv);
  const hint = cv.parentNode.querySelector('.art-hint'), tellHint = () => { if (hint) hint.hidden = !(A.model === 'order' && P.mode === 'disorder'); };
  const loop = t => { requestAnimationFrame(loop); if (!A.run || !seen || !W || t - last < 30) return; last = t; step(); draw(); tellHint(); }; requestAnimationFrame(loop);
  const b = cv.parentNode.querySelector('.art-pause');
  if (b) { const l = () => { b.dataset.on = A.run; b.setAttribute('aria-label', A.run ? 'Pause animation' : 'Play animation'); }; b.addEventListener('click', () => { A.toggle(); l(); }); l(); }
  return A;
}
window.siteArt = [...document.querySelectorAll('canvas[data-model]')].map(art);
})();

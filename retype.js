/* A cursor runs through a text and types it again, one letter at a time. */
function retype(el, { from = '', speed = 70 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || el.dataset.busy) return;
  el.dataset.busy = 1; const html = el.innerHTML, walk = document.createTreeWalker(el, 4), parts = []; let total = 0;
  while (walk.nextNode()) { const n = walk.currentNode, text = n.data; parts.push({ n, text, start: total, old: from ? from.slice(total, total + text.length) : text }); total += text.length; }
  const cur = document.createElement('span'); cur.className = 'caret'; const tail = document.createTextNode('');
  let t0, last = -1;
  const tick = t => {
    t0 ??= t; const at = Math.floor((t - t0) / speed);
    if (at >= total) { el.innerHTML = html; delete el.dataset.busy; return; }
    if (at !== last) {
      last = at;
      for (const p of parts) {
        const k = at - p.start;
        if (k < 0) p.n.data = p.old; else if (k >= p.text.length) p.n.data = p.text;
        else { p.n.data = p.text.slice(0, k); cur.textContent = p.text[k]; tail.data = p.old.slice(k + 1); p.n.after(cur, tail); }
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* Which texts retype: the headline of the CV page when it opens, section titles when you scroll to them. */
{
  const cv = document.querySelector('.cv h1');
  if (cv) retype(cv, { speed: 95 });
  const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); retype(e.target, { speed: 95 }); } }), { threshold: 0.6 });
  document.querySelectorAll('.research h2').forEach(h => seen.observe(h));
}
/* On phones, tapping a photo shows its natural colours. */
document.querySelectorAll('.home img, .cv img').forEach(i => i.addEventListener('click', () => { if (!matchMedia('(hover: hover)').matches) i.classList.toggle('nat'); }));

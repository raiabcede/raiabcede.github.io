'use strict';
// Elias editorial hero, vanilla port: splash, masked name, typed promises, ink cursor, rolling nav labels.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;

  // Rolling nav labels (every page that loads this script)
  document.querySelectorAll('.nav-link').forEach(a => {
    const t = a.textContent.trim();
    a.innerHTML = `<span class="ea-roll"><span>${t}</span><span aria-hidden="true">${t}</span></span>`;
  });

  const hero = document.querySelector('.ea-hero');
  if (!hero) return;

  // Name split into letters, each rising inside its own mask; the last name drops in from the right
  // ponytail: per-pair kerning is lost by splitting; measure with canvas like the original if it ever shows
  hero.querySelectorAll('[data-split]').forEach((el, line) => {
    const letters = [...el.textContent.trim()];
    const rev = el.hasAttribute('data-reverse');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = letters.map((ch, i) => {
      const order = rev ? letters.length - 1 - i : i;
      const delay = (line ? 0.25 : 0.1) + order * 0.055;
      return `<span class="ea-mask"><span style="--from:${line ? '-125%' : '125%'};transition-delay:${delay}s">${ch}</span></span>`;
    }).join('');
  });
  const nameEl = hero.querySelector('.ea-name');
  nameEl.insertAdjacentHTML('afterbegin', `<span class="sr-only">${nameEl.dataset.label || 'Ryan Abcede'}</span>`);

  // Splash: waits for the display font (max 1.2s), traces, floods, then opens a hole onto the hero
  const splash = hero.querySelector('.ea-splash');
  if (splash) body.append(splash); // out of <main>'s stacking context so it covers the fixed header
  let opened = false;
  function open() {
    if (opened) return;
    opened = true;
    body.classList.add('ea-go');
    startLetter();
    if (reduce || !splash) { splash && splash.remove(); return; }
    const end = Math.hypot(innerWidth, innerHeight) / 2 + 24, t0 = performance.now(), dur = 850;
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      splash.style.setProperty('--hole', e * end + 'px');
      if (p < 1) requestAnimationFrame(step);
      else { splash.remove(); document.documentElement.style.overflow = ''; }
    })(t0);
  }
  if (reduce) open();
  else {
    document.documentElement.style.overflow = 'hidden';
    splash.addEventListener('pointerdown', open);
    addEventListener('keydown', open, { once: true });
    Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))])
      .then(() => setTimeout(open, 1400));
  }

  // The letter: each promise typed out, stamped, sealed in an envelope, then the next sheet arrives
  const pad = hero.querySelector('[data-letter]');
  // A page can set window.EA_LETTER to change any of these
  const L = Object.assign({
    eyebrow: 'A note to your project', greeting: 'Dear client,', sealed: 'Sealed for your project', postmark: 'Launch',
    messages: [
      'I will reply to your message within 24 hours, every time.',
      'I will show you mockups before a single line of code is written.',
      'I will build it clean, fast, and ready to grow with you.',
      'I will stay after launch to keep everything running smoothly.'
    ]
  }, window.EA_LETTER);
  const MESSAGES = L.messages;
  const pad2 = n => String(n).padStart(2, '0');
  const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  const wait = ms => new Promise(r => {
    // holds while the hero is off screen or the tab is hidden
    const tick = () => (visible && !document.hidden) ? setTimeout(r, ms) : setTimeout(tick, 300);
    tick();
  });

  function sheet(i) {
    pad.innerHTML = `<div class="ea-sheet">
      <p class="ea-eyebrow">${L.eyebrow}</p>
      <span class="ea-stamp">Signed &amp; sent</span>
      <p class="ea-greeting">${L.greeting}</p>
      <p class="ea-field"></p>
      <p class="ea-meta">Promise ${pad2(i + 1)} / ${pad2(MESSAGES.length)}</p></div>`;
    return { field: pad.querySelector('.ea-field'), stamp: pad.querySelector('.ea-stamp') };
  }

  async function startLetter() {
    if (!pad) return;
    if (reduce) { const s = sheet(0); s.field.textContent = MESSAGES[0]; s.stamp.classList.add('is-ready'); return; }
    for (let i = 0; ; i = (i + 1) % MESSAGES.length) {
      const { field, stamp } = sheet(i), msg = MESSAGES[i];
      for (let n = 1; n <= msg.length; n++) {
        field.innerHTML = '';
        field.append(msg.slice(0, n));
        field.insertAdjacentHTML('beforeend', '<span class="ea-caret"></span>');
        await wait(75 + (/[,.]/.test(msg[n - 1]) ? 360 : 0));
      }
      stamp.classList.add('is-ready');
      await wait(1400);
      stamp.classList.add('is-pressed');
      await wait(800);
      const date = tomorrow();
      pad.innerHTML = `<div class="ea-envelope-view">
        <p class="ea-eyebrow">${L.sealed} · ${date}</p>
        <span class="ea-envelope"><span class="ea-env-letter"></span><span class="ea-env-side ea-env-left"></span>
          <span class="ea-env-side ea-env-right"></span><span class="ea-env-bottom"></span><span class="ea-env-flap"></span>
          <span class="ea-seal">R</span><span class="ea-postmark"><span>${L.postmark}</span><b>${date}</b></span></span></div>`;
      await wait(4800);
    }
  }

  // Ink cursor: only with a mouse and without reduced motion; the ring trails the dot
  if (reduce || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const cur = document.createElement('div');
  cur.className = 'ea-cursor';
  cur.innerHTML = '<i class="ring"></i><i class="dot"></i>';
  body.append(cur);
  body.classList.add('ea-has-cursor');
  const [ring, dot] = cur.children;
  let x = -100, y = -100, rx = x, ry = y;
  addEventListener('pointermove', e => {
    x = e.clientX; y = e.clientY;
    cur.style.opacity = 1;
    cur.classList.toggle('is-link', !!e.target.closest('a, button, input, select, textarea, label, [data-faq-toggle]'));
  }, { passive: true });
  document.addEventListener('pointerleave', () => { cur.style.opacity = 0; });
  addEventListener('pointerdown', () => cur.classList.add('is-down'));
  addEventListener('pointerup', () => cur.classList.remove('is-down'));
  (function loop() {
    rx += (x - rx) * 0.25; ry += (y - ry) * 0.25;
    dot.style.translate = `${x}px ${y}px`;
    ring.style.translate = `${rx}px ${ry}px`;
    requestAnimationFrame(loop);
  })();
})();

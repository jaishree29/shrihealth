// Physical scrolling for pointer devices: drag-to-scroll with momentum, iOS rubber banding,
// and eased mouse-wheel scrolling. Touch devices keep native scrolling untouched.

const V_SEL = '.scroller, .sheet__body';
const H_SEL = '.hscroll, .chips, .cal-strip';
const DECAY = 0.95;          // per 16ms frame, close to UIScrollView's normal rate
const rubber = (x, d) => (1 - 1 / ((Math.abs(x) * 0.55) / d + 1)) * d * Math.sign(x);
export const easeIOS = t => 1 - Math.pow(1 - t, 4);

const anims = new WeakMap();
const stop = el => { const a = anims.get(el); if (a) cancelAnimationFrame(a); anims.delete(el); };

export function tween(from, to, dur, step, ease = easeIOS) {
  return new Promise(res => {
    const t0 = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - t0) / dur);
      step(from + (to - from) * ease(t));
      t < 1 ? requestAnimationFrame(tick) : res();
    };
    requestAnimationFrame(tick);
  });
}

/** Overscroll offset is drawn as a transform on the scroller's first child. */
function setOver(sc, axis, px) {
  const inner = sc.firstElementChild;
  if (!inner) return;
  inner.style.transform = px ? (axis === 'y' ? `translate3d(0,${px}px,0)` : `translate3d(${px}px,0,0)`) : '';
  sc._over = px;
  sc.dispatchEvent(new CustomEvent('overscroll', { detail: px }));
}
function springBack(sc, axis) {
  const from = sc._over || 0;
  if (!from) return;
  tween(from, 0, 520, v => setOver(sc, axis, Math.abs(v) < .3 ? 0 : v));
}

const max = (sc, axis) => axis === 'y' ? sc.scrollHeight - sc.clientHeight : sc.scrollWidth - sc.clientWidth;
const pos = (sc, axis) => axis === 'y' ? sc.scrollTop : sc.scrollLeft;
const setPos = (sc, axis, v) => axis === 'y' ? (sc.scrollTop = v) : (sc.scrollLeft = v);

function momentum(sc, axis, v) {
  stop(sc);
  let last = performance.now();
  const tick = now => {
    const dt = Math.min(32, now - last); last = now;
    v *= Math.pow(DECAY, dt / 16);
    const next = pos(sc, axis) + v * dt;
    const m = max(sc, axis);
    if (next < 0 || next > m) {
      setPos(sc, axis, next < 0 ? 0 : m);
      // Hit an edge while moving: overshoot a little, then settle.
      const kick = Math.max(-60, Math.min(60, -v * 22));
      tween(0, kick, 160, x => setOver(sc, axis, x), t => Math.sin(t * Math.PI / 2)).then(() => springBack(sc, axis));
      return anims.delete(sc);
    }
    setPos(sc, axis, next);
    if (Math.abs(v) > 0.02) anims.set(sc, requestAnimationFrame(tick)); else anims.delete(sc);
  };
  anims.set(sc, requestAnimationFrame(tick));
}

function snapTarget(sc, v) {
  const kids = [...sc.children];
  const pad = parseFloat(getComputedStyle(sc).scrollPaddingLeft) || 0;
  const goal = sc.scrollLeft + v * 180;
  let best = 0, bestD = Infinity;
  for (const k of kids) { const d = Math.abs(k.offsetLeft - pad - goal); if (d < bestD) { bestD = d; best = k.offsetLeft - pad; } }
  return Math.max(0, Math.min(max(sc, 'x'), best));
}

export function enablePhysicalScroll(root) {
  let drag = null, suppressClick = false;

  root.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (e.target.closest('input, textarea, select, label.switch, [data-nodrag], .sheet__grab, .sheet__head, .chart-scrub')) return;
    const v = e.target.closest(V_SEL), h = e.target.closest(H_SEL);
    if (!v && !h) return;
    drag = { v, h, x: e.clientX, y: e.clientY, axis: null, samples: [], id: e.pointerId };
  });

  root.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.axis) {
      if (Math.hypot(dx, dy) < 6) return;
      const horizontal = Math.abs(dx) > Math.abs(dy);
      drag.sc = horizontal ? drag.h : drag.v;
      if (!drag.sc) { drag = null; return; }
      drag.axis = horizontal ? 'x' : 'y';
      stop(drag.sc);
      if (drag.axis === 'x') drag.sc.style.scrollSnapType = 'none';
      drag.start = pos(drag.sc, drag.axis) - (drag.sc._over ? -drag.sc._over : 0);
      drag.origin = drag.axis === 'y' ? e.clientY : e.clientX;
      root.classList.add('is-grabbing');
      try { root.setPointerCapture(e.pointerId); } catch {}
    }
    const { sc, axis } = drag;
    const p = axis === 'y' ? e.clientY : e.clientX;
    const want = drag.start - (p - drag.origin);
    const m = max(sc, axis), size = axis === 'y' ? sc.clientHeight : sc.clientWidth;
    if (want < 0) { setPos(sc, axis, 0); setOver(sc, axis, rubber(-want, size)); }
    else if (want > m) { setPos(sc, axis, m); setOver(sc, axis, -rubber(want - m, size)); }
    else { setPos(sc, axis, want); if (sc._over) setOver(sc, axis, 0); }
    const now = performance.now();
    drag.samples.push([now, p]);
    while (drag.samples.length && now - drag.samples[0][0] > 90) drag.samples.shift();
  });

  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { sc, axis, samples } = drag;
    root.classList.remove('is-grabbing');
    if (sc) {
      suppressClick = true;
      let vel = 0;
      if (samples.length > 1) {
        const [t0, p0] = samples[0], [t1, p1] = samples[samples.length - 1];
        vel = t1 > t0 ? -(p1 - p0) / (t1 - t0) : 0;
      }
      if (sc._over) springBack(sc, axis);
      else if (axis === 'x') {
        const to = snapTarget(sc, vel);
        tween(sc.scrollLeft, to, 480, x => (sc.scrollLeft = x)).then(() => (sc.style.scrollSnapType = ''));
      } else if (Math.abs(vel) > 0.1) momentum(sc, axis, vel);
    }
    drag = null;
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('click', e => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); suppressClick = false; } }, true);
  root.addEventListener('pointerdown', () => { suppressClick = false; }, true);

  // Eased wheel: notched mouse wheels jump 100px at a time; glide instead. Trackpads stay native.
  root.addEventListener('wheel', e => {
    const notched = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY) && e.deltaX === 0);
    if (!notched || e.ctrlKey) return;
    const sc = e.target.closest(V_SEL);
    if (!sc) return;
    e.preventDefault();
    const delta = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
    const m = max(sc, 'y');
    if (!anims.has(sc)) sc._target = sc.scrollTop;
    sc._target = Math.max(0, Math.min(m, sc._target + delta * 1.1));
    if (anims.has(sc)) return;
    const tick = () => {
      const d = sc._target - sc.scrollTop;
      if (Math.abs(d) < .5) { sc.scrollTop = sc._target; return anims.delete(sc); }
      sc.scrollTop += d * 0.16;
      anims.set(sc, requestAnimationFrame(tick));
    };
    anims.set(sc, requestAnimationFrame(tick));
  }, { passive: false });
}

export function scrollToTop(sc) {
  if (!sc || sc.scrollTop === 0) return;
  stop(sc);
  tween(sc.scrollTop, 0, 600, v => (sc.scrollTop = v));
}

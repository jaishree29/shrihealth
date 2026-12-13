// Navigation engine: UINavigationController-style stack, tab bar, card sheets,
// edge swipe-back, collapsing large titles, banners and toasts.
import { icon } from './icons.js';
import { enablePhysicalScroll, scrollToTop, tween, easeIOS } from './motion.js';

export const screens = {};
export const register = defs => Object.assign(screens, defs);

const app = document.querySelector('.app');
const stackEl = app.querySelector('.stack');
const sheetLayer = app.querySelector('.sheet-layer');
const statusbar = app.querySelector('.statusbar');
const DUR = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--d-push')) || 540;
const wait = ms => new Promise(r => setTimeout(r, ms));
const nextFrame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

let stack = [];   // pushed pages; stack[0] is the root
let sheets = [];
let busy = false;

/* ---------------- Page building ---------------- */
function resolve(name, params) {
  const fn = screens[name];
  if (!fn) throw new Error(`Unknown screen: ${name}`);
  return { name, params, ...fn(params) };
}

export function pageMarkup(def, { back } = {}) {
  if (def.bare) return def.html;
  const large = def.large !== false;
  const left = back
    ? `<button class="nav-back" data-back aria-label="Back to ${back}">${icon('chevL')}<span>${back}</span></button>`
    : (def.left || '');
  return `
    <header class="navbar ${large ? '' : 'is-static'}">
      <div class="navbar__left">${left}</div>
      <div class="navbar__title">${def.left && def.left.includes('app-logo') ? '' : def.navTitle ?? def.title ?? ''}</div>
      <div class="navbar__right">${def.right || ''}</div>
    </header>
    <div class="scroller"><div class="content">
      ${large && def.title ? `<h1 class="large-title">${def.eyebrow ? `<small>${def.eyebrow}</small>` : ''}${def.title}</h1>` : ''}
      <div class="reveal" data-root>${def.html}</div>
    </div></div>
    ${def.cta ? `<div class="cta-bar">${def.cta}</div>` : ''}`;
}

/** Stagger index for the entrance choreography, then title-collapse wiring. */
export function hydrate(el, def) {
  el._def = def;
  [...el.querySelectorAll('.reveal')].forEach(r => [...r.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 10))));
  el.querySelectorAll('.scroller').forEach(sc => wireTitle(el, sc));
  def.mount?.(el, def.params);
}

function wireTitle(page, sc) {
  const nav = page.querySelector('.navbar');
  const title = sc.querySelector('.large-title');
  if (!nav || nav.classList.contains('is-static')) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = sc.scrollTop;
    const th = title ? title.offsetTop + title.offsetHeight - 92 : 0;
    nav.style.setProperty('--nav-glass', Math.max(0, Math.min(1, y / 12)));
    nav.style.setProperty('--nav-title', title ? Math.max(0, Math.min(1, (y - th + 18) / 18)) : 1);
  };
  sc.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  sc.addEventListener('overscroll', e => title && title.style.setProperty('--title-stretch', 1 + Math.max(0, e.detail) / 900));
  update();
}

function createPage(def, cls, back) {
  const el = document.createElement('section');
  el.className = `page ${cls} ${def.cta ? 'has-cta' : ''} ${def.pageClass || ''}`;
  el.innerHTML = pageMarkup(def, { back });
  return el;
}

const setStatus = def => statusbar.classList.toggle('is-light', !!def?.statusLight && !sheets.length);

/* ---------------- Stack operations ---------------- */
export async function push(name, params) {
  if (busy) return; busy = true;
  const def = resolve(name, params);
  const prev = stack[stack.length - 1];
  const el = createPage(def, 'page--pushed is-entering', def.backLabel || prev.def.backAs || prev.def.navTitle || prev.def.title || 'Back');
  stackEl.appendChild(el);
  hydrate(el, def);
  await nextFrame();
  el.classList.remove('is-entering');
  prev.el.classList.add('is-covered');
  stack.push({ el, def });
  setStatus(def);
  await wait(DUR());
  busy = false;
}

export async function pop() {
  if (busy || stack.length < 2) return; busy = true;
  const top = stack.pop(), below = stack[stack.length - 1];
  top.el.classList.add('is-leaving');
  below.el.classList.remove('is-covered');
  below.def.onReturn?.(below.el);
  setStatus(below.def);
  await wait(DUR());
  top.el.remove();
  busy = false;
}

export async function popToRoot() { while (stack.length > 1) { busy = false; await pop(); } }

/** Replace the whole stack (used between onboarding → login → app). */
export async function root(name, params) {
  const def = resolve(name, params);
  const el = createPage(def, 'page--root fade-enter');
  stackEl.appendChild(el);
  const old = stack;
  stack = [{ el, def }];
  hydrate(el, def);
  setStatus(def);
  await nextFrame();
  el.classList.remove('fade-enter');
  old.forEach(p => p.el.classList.add('fade-leave'));
  await wait(DUR());
  old.forEach(p => p.el.remove());
}

/** Re-render the current top page's content in place (after data changes). */
export function refresh(el = stack[stack.length - 1]?.el) {
  const def = el?._def; if (!def) return;
  const fresh = { ...def, ...screens[def.name](def.params) };
  const root = el.querySelector('[data-root]');
  root.innerHTML = fresh.html;
  root.classList.remove('reveal');
  el._def = fresh;
  fresh.mount?.(el, fresh.params);
}

/* ---------------- Edge swipe back ---------------- */
function enableSwipeBack() {
  let s = null;
  app.addEventListener('pointerdown', e => {
    if (stack.length < 2 || sheets.length || busy) return;
    const r = app.getBoundingClientRect();
    if (e.clientX - r.left > 26) return;
    const top = stack[stack.length - 1], below = stack[stack.length - 2];
    s = { x: e.clientX, w: r.width, top, below, t: performance.now(), last: e.clientX, v: 0, id: e.pointerId };
    top.el.classList.add('is-dragging'); below.el.classList.add('is-dragging');
    app.setPointerCapture(e.pointerId);
    e.stopPropagation();
  }, true);
  app.addEventListener('pointermove', e => {
    if (!s || e.pointerId !== s.id) return;
    const dx = Math.max(0, e.clientX - s.x), p = dx / s.w;
    const now = performance.now();
    s.v = (e.clientX - s.last) / Math.max(1, now - s.t); s.last = e.clientX; s.t = now;
    s.top.el.style.transform = `translate3d(${dx}px,0,0)`;
    s.below.el.style.transform = `translate3d(${-28 * (1 - p)}%,0,0)`;
    s.below.el.style.setProperty('--dim', .12 * (1 - p));
  });
  const end = async e => {
    if (!s || e.pointerId !== s.id) return;
    const { top, below } = s, dx = e.clientX - s.x;
    const done = dx > s.w * 0.4 || s.v > 0.45;
    s = null;
    [top.el, below.el].forEach(el => { el.classList.remove('is-dragging'); el.style.transform = ''; });
    if (done) { busy = false; await pop(); }
  };
  app.addEventListener('pointerup', end);
  app.addEventListener('pointercancel', end);
}

/* ---------------- Sheets ---------------- */
export function sheet(name, params) {
  const def = resolve(name, params);
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="backdrop"></div>
    <div class="sheet ${def.full ? 'sheet--full' : ''}" role="dialog" aria-modal="true" aria-label="${def.title || ''}">
      <div class="sheet__grab"></div>
      ${def.title !== undefined ? `<div class="sheet__head"><div>${def.left || ''}</div><h2>${def.title}</h2><div style="justify-self:end">${def.right ?? `<button class="link" data-close>Done</button>`}</div></div>` : ''}
      <div class="sheet__body"><div class="sheet__inner reveal">${def.html}</div></div>
    </div>`;
  const backdrop = wrap.children[0], el = wrap.children[1];
  sheetLayer.append(backdrop, el);
  const prev = sheets[sheets.length - 1];
  const entry = { el, backdrop, def };
  sheets.push(entry);
  hydrate(el, def);
  app.classList.add('has-sheet');
  statusbar.classList.add('is-light');
  if (prev) prev.el.style.transform = 'translate3d(0,-10px,0) scale(.95)';
  requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('is-shown'); backdrop.classList.add('is-shown'); }));
  backdrop.addEventListener('click', () => closeSheet());
  dragToDismiss(entry);
  return entry;
}

export async function closeSheet(all = false) {
  const entry = sheets.pop(); if (!entry) return;
  entry.el.style.transform = '';
  entry.el.classList.remove('is-shown'); entry.backdrop.classList.remove('is-shown');
  const prev = sheets[sheets.length - 1];
  if (prev) prev.el.style.transform = '';
  else { app.classList.remove('has-sheet'); setStatus(stack[stack.length - 1]?.def); }
  entry.def.onClose?.();
  setTimeout(() => { entry.el.remove(); entry.backdrop.remove(); }, DUR());
  if (all && sheets.length) return closeSheet(true);
}

/** Swap the content of the top sheet in place, with a horizontal slide (wizard steps). */
export function sheetStep(name, params, dir = 1) {
  const entry = sheets[sheets.length - 1]; if (!entry) return sheet(name, params);
  const def = resolve(name, params);
  const body = entry.el.querySelector('.sheet__body');
  const head = entry.el.querySelector('.sheet__head');
  const old = body.firstElementChild;
  const next = document.createElement('div');
  next.className = 'sheet__inner';
  next.innerHTML = def.html;
  if (head) head.innerHTML = `<div>${def.left || ''}</div><h2>${def.title ?? ''}</h2><div style="justify-self:end">${def.right ?? `<button class="link" data-close>Done</button>`}</div>`;
  const h0 = body.offsetHeight;
  Object.assign(old.style, { position: 'absolute', inset: '0 var(--gutter) auto', transition: `transform 480ms var(--ease-ios), opacity 300ms` });
  Object.assign(next.style, { transform: `translateX(${dir * 40}%)`, opacity: 0, transition: `transform 480ms var(--ease-ios), opacity 360ms var(--ease-out)` });
  body.style.position = 'relative';
  body.appendChild(next);
  const h1 = body.offsetHeight;
  body.style.height = h0 + 'px';
  body.scrollTop = 0;
  requestAnimationFrame(() => {
    body.style.transition = 'height 480ms var(--ease-ios)';
    body.style.height = h1 + 'px';
    old.style.transform = `translateX(${-dir * 30}%)`; old.style.opacity = 0;
    next.style.transform = ''; next.style.opacity = 1;
  });
  setTimeout(() => { old.remove(); body.style.height = ''; body.style.transition = ''; next.style.cssText = ''; }, 500);
  entry.def = def;
  entry.el._def = def;
  def.mount?.(entry.el, params);
}

function dragToDismiss(entry) {
  const { el, backdrop } = entry;
  const handles = el.querySelectorAll('.sheet__grab, .sheet__head');
  let s = null;
  handles.forEach(h => h.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    s = { y: e.clientY, t: performance.now(), v: 0, last: e.clientY, h: el.offsetHeight };
    el.classList.add('is-dragging');
    h.setPointerCapture(e.pointerId);
  }));
  const move = e => {
    if (!s) return;
    const dy = e.clientY - s.y;
    const now = performance.now();
    s.v = (e.clientY - s.last) / Math.max(1, now - s.t); s.last = e.clientY; s.t = now;
    const y = dy > 0 ? dy : -Math.sqrt(-dy) * 2; // resist upward
    el.style.transform = `translate3d(0,${y}px,0)`;
    backdrop.style.opacity = 1 - Math.max(0, dy) / s.h;
  };
  const up = e => {
    if (!s) return;
    const dy = e.clientY - s.y, close = dy > s.h * 0.3 || s.v > 0.5;
    el.classList.remove('is-dragging');
    backdrop.style.opacity = '';
    el.style.transform = '';
    s = null;
    if (close) closeSheet();
  };
  handles.forEach(h => { h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); });
}

/* ---------------- Tabs ---------------- */
export const tabs = { active: null, el: null, defs: {} };

export function selectTab(name) {
  const shell = tabs.el; if (!shell) return;
  const panel = shell.querySelector(`[data-panel="${name}"]`);
  if (tabs.active === name) { // tap active tab: pop to root, then scroll to top
    if (stack.length > 1) return popToRoot();
    return scrollToTop(panel.querySelector('.scroller'));
  }
  if (!panel.dataset.ready) {
    const def = resolve(name);
    panel.innerHTML = pageMarkup(def);
    hydrate(panel, def);
    tabs.defs[name] = def;
    panel.dataset.ready = '1';
  }
  shell.querySelectorAll('.tabpanel').forEach(p => (p.hidden = p !== panel));
  shell.querySelectorAll('.tabbar__item').forEach(b => {
    const on = b.dataset.tab === name;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', on);
  });
  tabs.active = name;
  if (stack[0]) stack[0].def.backAs = tabs.defs[name].backAs || tabs.defs[name].title;
}

export function refreshTab(name) {
  const panel = tabs.el?.querySelector(`[data-panel="${name}"]`);
  if (panel?.dataset.ready) return refresh(panel);
  stack.filter(p => p.def.name === name).forEach(p => refresh(p.el));
}

/* ---------------- Banner & toast ---------------- */
export function banner({ title, body, go }) {
  const b = document.createElement('div');
  b.className = 'banner';
  b.setAttribute('role', 'status');
  b.innerHTML = `<img src="assets/emblem.png" alt=""><div><b>${title}</b><p>${body}</p></div><time>now</time>`;
  app.appendChild(b);
  requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('is-shown')));
  const hide = () => { b.classList.remove('is-shown'); setTimeout(() => b.remove(), 700); };
  const timer = setTimeout(hide, 5200);
  b.addEventListener('click', () => { clearTimeout(timer); hide(); if (go) push(...go); });
}

let toastEl, toastTimer;
export function toast(text, ic = 'check') {
  toastEl ??= Object.assign(document.createElement('div'), { className: 'toast' });
  app.appendChild(toastEl);
  toastEl.innerHTML = `${icon(ic)}<span>${text}</span>`;
  toastEl.setAttribute('role', 'status');
  requestAnimationFrame(() => toastEl.classList.add('is-shown'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), 2200);
}

/* ---------------- Event delegation ---------------- */
const parse = v => { if (v == null || v === '') return undefined; try { return JSON.parse(v); } catch { return v; } };

app.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-back],[data-tab],[data-sheet],[data-step],[data-close],[data-action]');
  if (!t || t.closest('[disabled]')) return;
  const d = t.dataset;
  if ('close' in d) return closeSheet();
  if ('back' in d) return pop();
  if (d.tab) return selectTab(d.tab);
  if (d.go) { if (d.closeAll != null) closeSheet(true); return push(d.go, parse(d.p)); }
  if (d.sheet) return sheet(d.sheet, parse(d.p));
  if (d.step) return sheetStep(d.step, parse(d.p), d.dir === 'back' ? -1 : 1);
  if (d.action) {
    const host = t.closest('.page, .tabpanel, .sheet');
    const fn = host?._def?.on?.[d.action];
    if (fn) fn(t, e, host);
  }
});

app.addEventListener('change', e => {
  const t = e.target.closest('[data-change]'); if (!t) return;
  const host = t.closest('.page, .tabpanel, .sheet');
  host?._def?.on?.[t.dataset.change]?.(t, e, host);
});

app.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (sheets.length) closeSheet(); else pop(); }
});

enablePhysicalScroll(app);
enableSwipeBack();

export const nav = { push, pop, root, sheet, sheetStep, closeSheet, selectTab, refresh, refreshTab, banner, toast, popToRoot, tween, easeIOS, get depth() { return stack.length; } };

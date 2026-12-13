// Markup helpers shared by every screen. Each returns an HTML string.
import { icon } from './icons.js';

const attrs = o => Object.entries(o).filter(([, v]) => v != null && v !== false)
  .map(([k, v]) => v === true ? k : `${k}='${typeof v === 'string' ? v : JSON.stringify(v)}'`).join(' ');

/** Navigation attributes: go to a screen, open a sheet, step a sheet, or fire a screen action. */
export const link = ({ go, sheet, step, action, p, back, closeAll, dir } = {}) =>
  attrs({ 'data-go': go, 'data-sheet': sheet, 'data-step': step, 'data-action': action, 'data-p': p, 'data-back': back, 'data-close-all': closeAll, 'data-dir': dir });

export const section = (title, more) => `<div class="h-section"><h2>${title}</h2>${more || ''}</div>`;
export const moreLink = (label, nav) => `<button class="link" ${link(nav)}>${label}</button>`;

export function row({ title, sub, value, ic, tile = '', chevron = true, nav, el, danger, trailing, cls = '' }) {
  const tag = el || (nav ? 'button' : 'div');
  return `<${tag} class="row ${danger ? 'row--danger' : ''} ${cls}" ${nav ? link(nav) : ''}>
    ${ic ? `<span class="tile ${tile}">${icon(ic)}</span>` : ''}
    <span class="row__body"><span class="row__title">${title}</span>${sub ? `<span class="row__sub" style="display:block">${sub}</span>` : ''}</span>
    ${value != null ? `<span class="row__value">${value}</span>` : ''}
    ${trailing || ''}
    ${chevron && (nav || el === 'summary') ? icon('chevR', 'row__chev') : ''}
  </${tag}>`;
}

export const group = (rows, { label, foot, plain } = {}) =>
  `${label ? `<div class="group__label">${label}</div>` : ''}<div class="group ${plain ? 'group--plain' : ''}">${rows.join('')}</div>${foot ? `<div class="group__foot">${foot}</div>` : ''}`;

const STATUS = { ready: 'Ready', review: 'Under review', normal: 'Normal', borderline: 'Slightly high', low: 'Slightly low', high: 'High', confirmed: 'Confirmed', pending: 'Awaiting confirmation', upcoming: 'Upcoming', done: 'Completed', cancelled: 'Cancelled', paid: 'Paid' };
export const badge = (status, text) => `<span class="badge badge--${status}">${text || STATUS[status] || status}</span>`;

export const avatar = (initials, cls = '') => `<span class="avatar ${cls}" aria-hidden="true">${initials}</span>`;

export const toggle = (id, on, change = 'toggle', label = '') =>
  `<label class="switch"><input type="checkbox" role="switch" ${on ? 'checked' : ''} data-change="${change}" data-id="${id}" aria-label="${label}"><span></span></label>`;

export function segmented(options, active, action = 'segment') {
  const i = Math.max(0, options.indexOf(active));
  return `<div class="segmented" role="tablist" style="--n:${options.length}">
    <span class="segmented__thumb" style="width:calc((100% - 4px) / ${options.length}); transform: translateX(${i * 100}%)"></span>
    ${options.map(o => `<button role="tab" class="${o === active ? 'is-active' : ''}" aria-selected="${o === active}" data-action="${action}" data-value="${o}">${o}</button>`).join('')}
  </div>`;
}

/** Slide the segmented thumb and mark the active option; returns the chosen value. */
export function moveSegment(btn) {
  const seg = btn.closest('.segmented');
  const items = [...seg.querySelectorAll('button')];
  const i = items.indexOf(btn);
  seg.querySelector('.segmented__thumb').style.transform = `translateX(${i * 100}%)`;
  items.forEach(b => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-selected', b === btn); });
  return btn.dataset.value;
}

export const chips = (options, active, action = 'chip', counts = {}) =>
  `<div class="chips" role="tablist">${options.map(o => `<button class="chip ${o === active ? 'is-active' : ''}" data-action="${action}" data-value="${o}" role="tab" aria-selected="${o === active}">${o}${counts[o] != null ? `<span class="count">${counts[o]}</span>` : ''}</button>`).join('')}</div>`;

export const footnote = text => `<p class="footnote">${icon('info')}<span>${text}</span></p>`;

export const button = (label, { kind = '', ic, nav, cls = '', disabled, type = 'button' } = {}) =>
  `<button type="${type}" class="btn ${kind ? 'btn--' + kind : ''} ${cls}" ${nav ? link(nav) : ''} ${disabled ? 'disabled' : ''}>${ic ? icon(ic) : ''}<span>${label}</span></button>`;

export const navIcon = (ic, nav, label, dot) => `<button class="nav-icon" ${link(nav)} aria-label="${label}">${icon(ic)}${dot ? '<span class="dot"></span>' : ''}</button>`;

/** Brief loading state on a button, then resolve. */
export const working = (btn, ms = 1100) => new Promise(r => { btn.classList.add('is-loading'); btn.querySelector('span').hidden = true; setTimeout(() => { btn.classList.remove('is-loading'); btn.querySelector('span').hidden = false; r(); }, ms); });

/** Shri Health logo for the left of root app bars. */
export const appLogo = () => `<span class="app-logo"><img src="assets/emblem.png" alt=""><b>Shri Health</b></span>`;

// Shared demo chrome for every page: product switcher + Customize drawer (font, colour, hospital).
import { icon } from './icons.js';
import { fontPicker, wireFontButtons } from './fonts.js';
import { hospitals, prefs } from './data.js';

export const ACCENTS = [
  { id: 'peacock', name: 'Peacock', hex: '#0F4C49' },
  { id: 'navy', name: 'Navy', hex: '#17375E' },
  { id: 'aubergine', name: 'Aubergine', hex: '#4C2556' },
  { id: 'forest', name: 'Forest', hex: '#1C4A2E' },
  { id: 'charcoal', name: 'Charcoal', hex: '#2A2926' },
];

const PAGES = [
  { href: 'index.html', id: 'app', label: 'Patient app', short: 'App' },
  { href: 'website.html', id: 'web', label: 'Website', short: 'Website' },
  { href: 'admin.html', id: 'admin', label: 'Admin panel', short: 'Admin' },
  { href: 'nurse.html', id: 'nurse', label: 'Nurse portal', short: 'Nurse' },
  { href: 'brand.html', id: 'brand', label: 'Brand', short: 'Brand' },
];

const emit = () => document.dispatchEvent(new CustomEvent('prefschange'));

export function applyAccent(id) {
  document.documentElement.dataset.accent = id;
  try { localStorage.setItem('shri-accent', id); } catch {}
  document.querySelectorAll('[data-accent-opt]').forEach(b => b.setAttribute('aria-checked', b.dataset.accentOpt === id));
  emit();
}

export function mountDemoBar(current) {
  const bar = document.createElement('header');
  bar.className = 'demobar';
  bar.innerHTML = `
    <a class="demobar__brand" href="index.html" aria-label="Shri Health demo home"><img src="assets/emblem.png" alt=""><span>Shri Health</span><em>Demo</em></a>
    <nav class="demobar__nav" aria-label="Switch product">${PAGES.map(p => `<a href="${p.href}" class="${p.id === current ? 'is-active' : ''}" ${p.id === current ? 'aria-current="page"' : ''}><span class="long">${p.label}</span><span class="short">${p.short}</span></a>`).join('')}</nav>
    <button class="demobar__custom" type="button" data-open-custom aria-haspopup="dialog">${icon('gear')}<span>Customize</span></button>`;
  document.body.prepend(bar);

  const drawer = document.createElement('div');
  drawer.className = 'custom';
  drawer.hidden = true;
  drawer.innerHTML = `
    <div class="custom__scrim" data-close-custom></div>
    <aside class="custom__panel" role="dialog" aria-modal="true" aria-labelledby="custom-title">
      <div class="custom__head"><h2 id="custom-title">Customize the demo</h2><button type="button" class="custom__x" data-close-custom aria-label="Close">${icon('close')}</button></div>
      <p class="custom__lead">Changes apply to the app, website, admin panel and nurse portal together, and are saved in this browser.</p>
      <h3>Font</h3>
      ${fontPicker()}
      <h3>Brand colour</h3>
      <div class="swatches-row" role="radiogroup" aria-label="Brand colour">${ACCENTS.map(a => `<button type="button" class="swatch-btn" data-accent-opt="${a.id}" role="radio" aria-checked="${a.id === document.documentElement.dataset.accent}"><i style="background:${a.hex}"></i><span>${a.name}</span></button>`).join('')}</div>
      <h3>Member's hospital</h3>
      <div class="hosp-list" role="radiogroup" aria-label="Hospital">${hospitals.map(h => `<button type="button" class="hosp-opt" data-hosp-opt="${h.id}" role="radio" aria-checked="${h.id === prefs.hospital}"><b>${h.name}</b><small>${h.area}</small></button>`).join('')}</div>
      <div class="custom__foot">
        <a class="custom__link" href="index.html#splash">${icon('sync')}Restart the app from sign-up</a>
      </div>
    </aside>`;
  document.body.append(drawer);
  wireFontButtons(drawer);

  const open = () => {
    drawer.querySelectorAll('[data-hosp-opt]').forEach(b => b.setAttribute('aria-checked', b.dataset.hospOpt === prefs.hospital));
    drawer.hidden = false; requestAnimationFrame(() => drawer.classList.add('is-open')); drawer.querySelector('.custom__x').focus(); };
  const close = () => { drawer.classList.remove('is-open'); setTimeout(() => (drawer.hidden = true), 380); };
  bar.querySelector('[data-open-custom]').addEventListener('click', open);
  drawer.addEventListener('click', e => {
    if (e.target.closest('[data-close-custom]')) return close();
    const a = e.target.closest('[data-accent-opt]');
    if (a) return applyAccent(a.dataset.accentOpt);
    const h = e.target.closest('[data-hosp-opt]');
    if (h) {
      prefs.hospital = h.dataset.hospOpt;
      drawer.querySelectorAll('[data-hosp-opt]').forEach(b => b.setAttribute('aria-checked', b === h));
      emit();
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) close(); });
  document.addEventListener('fontchange', emit);
  return { open, close };
}

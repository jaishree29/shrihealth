// Font pairings for side-by-side review. The choice is stored per browser and shared with brand.html.
export const FONTS = [
  { id: 'ny', name: 'New York + SF Pro', sub: 'Apple native. Serif titles, like Apple News' },
  { id: 'sf', name: 'SF Pro', sub: 'Apple native. Like the Health app' },
  { id: 'logo', name: 'Logo match', sub: 'Gilda Display titles, closest to the wordmark' },
  { id: 'fraunces', name: 'Fraunces + Manrope', sub: 'Modern luxury editorial' },
  { id: 'cormorant', name: 'Cormorant + Jakarta', sub: 'Classic luxury, fashion-house feel' },
];

export const currentFont = () => document.documentElement.dataset.font || 'ny';

export function applyFont(id) {
  document.documentElement.dataset.font = id;
  try { localStorage.setItem('shri-font', id); } catch {}
  document.dispatchEvent(new CustomEvent('fontchange', { detail: id }));
  document.querySelectorAll('[data-font-opt]').forEach(b => {
    const on = b.dataset.fontOpt === id;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-checked', on);
  });
}

/** Wire any [data-font-opt] buttons on the page (side panel, brand brief). */
export function wireFontButtons(root = document) {
  root.querySelectorAll('[data-font-opt]').forEach(b => b.addEventListener('click', () => applyFont(b.dataset.fontOpt)));
  applyFont(currentFont());
}

/** Markup for a font picker; previews render in each option's own face. */
export const fontPicker = () => `<div class="font-picker" role="radiogroup" aria-label="Font">${FONTS.map(f => `
  <button class="font-opt" data-font-opt="${f.id}" role="radio" aria-checked="${f.id === currentFont()}">
    <span class="font-opt__aa" data-font-preview="${f.id}">Aa</span>
    <span class="font-opt__text"><b>${f.name}</b><small>${f.sub}</small></span>
    <span class="radio" aria-hidden="true"></span>
  </button>`).join('')}</div>`;

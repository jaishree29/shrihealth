// Runs before first paint on every demo page: applies the viewer's saved font and colour.
(() => {
  const ok = { font: ['ny', 'sf', 'logo', 'fraunces', 'cormorant'], accent: ['peacock', 'navy', 'aubergine', 'forest', 'charcoal'] };
  const get = (k, d, list) => { try { const v = localStorage.getItem(k); return list.includes(v) ? v : d; } catch { return d; } };
  const r = document.documentElement;
  r.dataset.font = get('shri-font', 'ny', ok.font);
  r.dataset.accent = get('shri-accent', 'peacock', ok.accent);
})();

// Lightweight SVG charts. Every chart animates in once and supports scrubbing where useful.
const W = 320;

export function ring({ value, goal, size = 120, stroke = 12, color = 'var(--gold-500)', track = 'var(--gold-100)', label = '' }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = Math.min(1, value / goal);
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c}" transform="rotate(-90 ${size / 2} ${size / 2})"
      style="--to:${c * (1 - p)}; animation: ring-in 1.4s var(--ease-out) .2s forwards"/>
  </svg>`;
}

/** Concentric activity rings (steps, active minutes, calories). */
export function rings(items, size = 132) {
  const stroke = 13, gap = 3;
  return `<div class="rings" style="width:${size}px;height:${size}px">${items.map((it, i) =>
    `<div style="position:absolute;inset:${i * (stroke + gap)}px">${ring({ ...it, size: size - i * 2 * (stroke + gap), stroke })}</div>`).join('')}</div>`;
}

export function bars({ data, labels, color = 'var(--peacock-700)', highlight = data.length - 1, goal, h = 150, unit = '', fmt = v => v }) {
  const max = Math.max(...data, goal || 0) * 1.12;
  const bw = W / data.length;
  const gy = goal ? h - (goal / max) * h : null;
  return `<div class="chart" data-unit="${unit}">
    <svg viewBox="0 0 ${W} ${h + 22}" preserveAspectRatio="none" class="chart__svg" role="img" aria-label="Bar chart">
      ${goal ? `<line x1="0" x2="${W}" y1="${gy}" y2="${gy}" stroke="var(--gold-500)" stroke-dasharray="3 4" stroke-width="1.2"/>` : ''}
      ${data.map((v, i) => {
        const bh = Math.max(3, (v / max) * h), x = i * bw + bw * 0.22, w = bw * 0.56;
        return `<rect class="bar-g" x="${x}" y="${h - bh}" width="${w}" height="${bh}" rx="${Math.min(7, w / 2)}"
          fill="${i === highlight ? color : 'var(--stone-2)'}" style="animation-delay:${120 + i * 55}ms"><title>${labels[i]}: ${fmt(v)} ${unit}</title></rect>`;
      }).join('')}
      ${labels.map((l, i) => `<text x="${i * bw + bw / 2}" y="${h + 17}" text-anchor="middle" class="chart__lbl">${l}</text>`).join('')}
    </svg>
    ${goal ? `<span class="chart__goal" style="top:${(gy / (h + 22)) * 100}%">Goal</span>` : ''}
  </div>`;
}

/** Smooth line/area chart with optional reference band and scrub-to-read. */
export function line({ data, labels = [], color = 'var(--pulse)', h = 160, band, unit = '', min, max }) {
  const lo = min ?? Math.min(...data) * 0.92, hi = max ?? Math.max(...data) * 1.06;
  const X = i => (i / (data.length - 1)) * W, Y = v => h - ((v - lo) / (hi - lo)) * h;
  const pts = data.map((v, i) => [X(i), Y(v)]);
  const d = pts.reduce((acc, [x, y], i) => {
    if (!i) return `M${x},${y}`;
    const [px, py] = pts[i - 1], cx = (px + x) / 2;
    return `${acc} C${cx},${py} ${cx},${y} ${x},${y}`;
  }, '');
  const id = 'g' + Math.random().toString(36).slice(2, 7);
  return `<div class="chart chart-scrub" data-points='${JSON.stringify(data)}' data-labels='${JSON.stringify(labels)}' data-unit="${unit}" data-lo="${lo}" data-hi="${hi}" data-h="${h}">
    <svg viewBox="0 0 ${W} ${h + 22}" preserveAspectRatio="none" class="chart__svg" role="img" aria-label="Line chart">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      ${band ? `<rect x="0" width="${W}" y="${Y(band[1])}" height="${Y(band[0]) - Y(band[1])}" fill="var(--leaf-bg)"/>` : ''}
      <path d="${d} L${W},${h} L0,${h} Z" fill="url(#${id})" class="area-in"/>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" pathLength="1" class="line-in"/>
      ${labels.map((l, i) => l ? `<text x="${Math.min(W - 12, Math.max(12, X(i)))}" y="${h + 17}" text-anchor="middle" class="chart__lbl">${l}</text>` : '').join('')}
    </svg>
    <div class="scrub" hidden><i></i><span></span></div>
  </div>`;
}

export function spark(data, color = 'currentColor') {
  const w = 100, h = 30, lo = Math.min(...data), hi = Math.max(...data) || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - 3 - ((v - lo) / (hi - lo || 1)) * (h - 6)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" class="line-in"/></svg>`;
}

/** Stacked horizontal sleep stage bar. */
export function stages(s) {
  const total = Object.values(s).reduce((a, b) => a + b, 0);
  const tone = { deep: 'var(--peacock-900)', core: 'var(--peacock-500)', rem: 'var(--peacock-300)', awake: 'var(--gold-300)' };
  const name = { deep: 'Deep', core: 'Core', rem: 'REM', awake: 'Awake' };
  const hm = h => `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`;
  return `<div class="stages"><div class="stages__bar">${Object.entries(s).map(([k, v]) => `<i style="flex:${v};background:${tone[k]}"></i>`).join('')}</div>
    <div class="stages__legend">${Object.entries(s).map(([k, v]) => `<div><span style="background:${tone[k]}"></span>${name[k]}<b class="num">${hm(v)}</b></div>`).join('')}</div></div>`;
}

/** Scrub interaction: pointer over a line chart shows the reading at that point. */
export function wireScrub(root) {
  root.querySelectorAll('.chart-scrub').forEach(ch => {
    const pts = JSON.parse(ch.dataset.points), lbls = JSON.parse(ch.dataset.labels);
    const lo = +ch.dataset.lo, hi = +ch.dataset.hi, h = +ch.dataset.h;
    const tip = ch.querySelector('.scrub'), txt = tip.querySelector('span');
    const show = e => {
      const r = ch.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const i = Math.round(t * (pts.length - 1));
      const x = (i / (pts.length - 1)) * r.width;
      const y = ((h - ((pts[i] - lo) / (hi - lo)) * h) / (h + 22)) * r.height;
      tip.hidden = false;
      tip.style.transform = `translateX(${x}px)`;
      tip.style.setProperty('--y', y + 'px');
      txt.textContent = `${pts[i]} ${ch.dataset.unit}${lbls[i] ? ' · ' + lbls[i] : ''}`;
      txt.style.transform = `translateX(${x < 60 ? 0 : x > r.width - 60 ? -100 : -50}%)`;
    };
    ch.addEventListener('pointerdown', e => { ch.setPointerCapture(e.pointerId); show(e); });
    ch.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) show(e); });
    const hide = () => (tip.hidden = true);
    ch.addEventListener('pointerleave', hide);
    ch.addEventListener('pointerup', e => e.pointerType !== 'mouse' && hide());
  });
}

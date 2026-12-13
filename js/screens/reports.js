// Reports tab: search + category filter, report detail with reference ranges, document viewer.
import { register, nav } from '../nav.js';
import { icon } from '../icons.js';
import { chips, badge, link, footnote, button, group, row, working, appLogo } from '../ui.js';
import { reports, reportCats, user, fmt } from '../data.js';

const state = { cat: 'All', q: '' };
const CAT_ICON = { 'Blood tests': 'drop', Cardiac: 'heart', Imaging: 'wave', Checkups: 'shield' };

const bucket = d => {
  const days = (Date.now() - d) / 864e5;
  return days < 7 ? 'This week' : days < 31 ? 'This month' : 'Earlier';
};

function listMarkup() {
  const q = state.q.trim().toLowerCase();
  const items = reports.filter(r => (state.cat === 'All' || r.cat === state.cat) && (!q || `${r.name} ${r.lab} ${r.cat}`.toLowerCase().includes(q)));
  if (!items.length) return `<div class="empty"><span class="tile tile--lg tile--soft">${icon('search')}</span><b>No reports match "${state.q || state.cat}"</b>Try a test name such as "lipid" or a lab name.</div>`;
  const groups = {};
  items.forEach(r => (groups[bucket(r.date)] ??= []).push(r));
  return Object.entries(groups).map(([g, rs]) => `<div class="group__label">${g}</div><div class="stack-3">${rs.map(reportCard).join('')}</div>`).join('');
}

const reportCard = r => `<button class="card report-card press" ${link({ go: 'report', p: r.id })}>
  <span class="tile tile--lg ${r.status === 'review' ? 'tile--soft' : 'tile--soft-peacock'}">${icon(CAT_ICON[r.cat] || 'reports')}</span>
  <span class="report-card__body"><b>${r.name}</b><span class="card__meta">${r.lab}</span>
    <span class="report-card__foot">${badge(r.status)}<span class="cap">${fmt.short(r.date)}</span></span></span>
  ${r.new ? '<span class="new-dot" aria-label="New"></span>' : ''}
</button>`;

function rangeBar([name, value, unit, range, status]) {
  // Position marker along a simple low–normal–high track parsed from the reference text.
  const nums = String(range).match(/[\d.]+/g)?.map(Number) || [];
  let pos = 50;
  if (typeof value === 'number' && nums.length) {
    if (range.startsWith('<')) pos = Math.min(96, (value / nums[0]) * 66);
    else if (range.startsWith('>')) pos = Math.min(96, 33 + ((value - nums[0]) / nums[0]) * 66 + 10);
    else if (nums.length === 2) pos = Math.max(4, Math.min(96, 33 + ((value - nums[0]) / (nums[1] - nums[0])) * 34));
  }
  return `<div class="param">
    <div class="param__top"><span>${name}</span><b class="num ${status === 'normal' ? '' : 'c-saffron'}">${value} <small>${unit}</small></b></div>
    <div class="param__track ${range.startsWith('<') ? 'is-upper' : range.startsWith('>') ? 'is-lower' : ''}"><i style="left:${pos}%" class="${status}"></i></div>
    <div class="param__foot"><span>Reference ${range} ${unit}</span>${badge(status)}</div>
  </div>`;
}

register({
  reports: () => ({
    title: 'Reports', backAs: 'Reports', left: appLogo(),
    html: `
      <label class="search">${icon('search')}<input type="search" placeholder="Search tests, labs or doctors" data-q aria-label="Search reports"></label>
      <div style="margin-top:12px">${chips(reportCats, state.cat, 'cat', Object.fromEntries(reportCats.map(c => [c, c === 'All' ? reports.length : reports.filter(r => r.cat === c).length])))}</div>
      <div data-list>${listMarkup()}</div>
      ${footnote('Partner labs upload reports here directly. You and your Health Manager are notified as soon as a report arrives.')}
    `,
    mount(el) {
      const input = el.querySelector('[data-q]');
      input.addEventListener('input', () => { state.q = input.value; swap(el); });
    },
    on: {
      cat(btn, _, el) {
        state.cat = btn.dataset.value;
        btn.parentElement.querySelectorAll('.chip').forEach(c => { c.classList.toggle('is-active', c === btn); c.setAttribute('aria-selected', c === btn); });
        swap(el);
      },
    },
  }),

  report: id => {
    const r = reports.find(x => x.id === id);
    r.new = false;
    const flagged = r.params.filter(p => p[4] !== 'normal').length;
    return {
      title: r.name, eyebrow: `${fmt.date(r.date)}`,
      right: `<button class="nav-icon" data-action="share" aria-label="Share report">${icon('share')}</button>`,
      html: `
        ${r.status === 'review'
          ? `<div class="card status-card status-card--review"><span class="tile tile--saffron">${icon('clock')}</span><div><b>Being verified</b><p>Meera is checking this report with the lab. You can read it now; a note will be added once verified.</p></div></div>`
          : `<div class="card status-card"><span class="tile ${flagged ? 'tile--saffron' : 'tile--leaf'}">${icon(flagged ? 'info' : 'check')}</span><div><b>${flagged ? `${flagged} value${flagged > 1 ? 's' : ''} outside the reference range` : 'All values within range'}</b><p>${flagged ? 'This is common and often manageable with small changes. Your doctor will go through it with you.' : 'Verified by your Health Manager.'}</p></div></div>`}

        <div class="card card--flush params">${r.params.map(rangeBar).join('')}</div>

        ${r.id === 'lipid' ? `<div class="card note-card"><div class="card__row">${'<span class="avatar avatar--sm avatar--peacock">KM</span>'}<div><b>Note from Dr. Kavya Menon</b><span class="card__meta">Cardiologist</span></div></div>
          <p>LDL is a little above target. Let's review this with your ECG at your consultation this week. No change to medication for now.</p></div>` : ''}

        ${group([
          row({ title: 'Lab', value: r.lab.split(',')[0], chevron: false }),
          row({ title: 'Sample collected', value: fmt.date(r.date), chevron: false }),
          row({ title: 'Category', value: r.cat, chevron: false }),
          row({ title: 'Patient', value: user.name, chevron: false }),
        ], { label: 'Details', plain: true })}

        <div class="btn-row" style="margin-top:20px">
          <button class="btn btn--plain" data-action="download">${icon('download')}<span>Download</span></button>
          <button class="btn btn--plain" data-action="share">${icon('share')}<span>Share</span></button>
        </div>
        ${footnote('Reference ranges vary between labs. Discuss your results with your doctor before making changes to treatment.')}
      `,
      cta: `<button class="btn btn--block" ${link({ go: 'pdf', p: r.id })}>${icon('doc')}<span>View full report</span></button>`,
      on: {
        async download(btn) { if (btn.classList.contains('btn')) await working(btn, 800); nav.toast('Saved to Files'); },
        share: () => nav.sheet('shareReport', r.id),
      },
    };
  },

  pdf: id => {
    const r = reports.find(x => x.id === id);
    return {
      title: `${r.name}.pdf`, large: false, pageClass: 'page--viewer',
      right: `<button class="nav-icon" data-action="dl" aria-label="Download">${icon('download')}</button>`,
      html: `<article class="paper">
        <header class="paper__head"><div><b>${r.lab.split(',')[0]}</b><small>${r.lab.split(',')[1] || ''}, Gurugram</small></div><img src="assets/emblem.png" alt=""></header>
        <dl class="paper__meta">
          <div><dt>Patient</dt><dd>${user.name}</dd></div><div><dt>Age / Sex</dt><dd>${user.age} / ${user.sex}</dd></div>
          <div><dt>Collected</dt><dd>${fmt.date(r.date)}</dd></div><div><dt>Member ID</dt><dd>SH-GGN-20417</dd></div>
        </dl>
        <h3>${r.name}</h3>
        <table><thead><tr><th>Test</th><th>Result</th><th>Unit</th><th>Reference</th></tr></thead>
        <tbody>${r.params.map(([n, v, u, rg, s]) => `<tr><td>${n}</td><td class="${s !== 'normal' ? 'flag' : ''}">${v}${s === 'low' ? ' L' : s !== 'normal' ? ' H' : ''}</td><td>${u}</td><td>${rg}</td></tr>`).join('')}</tbody></table>
        <p class="paper__end">End of report. Electronically verified.</p>
        <div class="paper__sign"><span>Dr. S. Arora, MD Pathology</span><span>Page 1 of 1</span></div>
      </article>`,
      on: { dl: () => nav.toast('Saved to Files') },
    };
  },

  shareReport: id => ({
    title: 'Share report',
    html: `<p class="lead" style="margin-top:4px">Choose who receives ${reports.find(r => r.id === id).name}. Links expire after 7 days.</p>
      ${group([
        row({ ic: 'profile', tile: 'tile--soft-peacock', title: 'Meera Iyer', sub: 'Health Manager', nav: { action: 'send' } }),
        row({ ic: 'steth', tile: 'tile--soft-peacock', title: 'Dr. Kavya Menon', sub: 'Cardiologist', nav: { action: 'send' } }),
        row({ ic: 'contact', tile: 'tile--soft', title: 'Nisha Khanna', sub: 'Emergency contact', nav: { action: 'send' } }),
        row({ ic: 'share', tile: 'tile--ink', title: 'Other apps', sub: 'WhatsApp, Mail and more', nav: { action: 'send' } }),
      ])}`,
    on: { send() { nav.closeSheet(); nav.toast('Report shared'); } },
  }),
});

function swap(el) {
  const list = el.querySelector('[data-list]');
  list.innerHTML = listMarkup();
  list.querySelectorAll('.card, .empty').forEach((c, i) => c.animate(
    [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
    { duration: 380, delay: i * 30, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
}

// Health tab (dashboard) and metric detail with Day / Week charts.
import { register, nav } from '../nav.js';
import { icon } from '../icons.js';
import { section, segmented, moveSegment, footnote, navIcon, link, badge, row, group, appLogo } from '../ui.js';
import { bars, line, stages, wireScrub } from '../charts.js';
import { vitals, alerts, devices, fmt } from '../data.js';

const weekLabels = () => Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString('en-IN', { weekday: 'narrow' }));
const hourLabels = vitals.heart.day.map((_, i) => (i % 6 === 0 ? `${i === 0 ? 12 : i > 12 ? i - 12 : i}${i < 12 ? 'a' : 'p'}` : ''));
const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
const hm = h => `${Math.floor(h)} hr ${Math.round((h % 1) * 60)} min`;

const METRICS = {
  steps: {
    title: 'Steps', ic: 'steps', tone: 'c-gold', unit: 'steps',
    day: () => ({ value: fmt.n(vitals.steps.now), sub: `${Math.round(vitals.steps.now / vitals.steps.goal * 100)}% of your ${fmt.n(vitals.steps.goal)} goal`, chart: bars({ data: [0, 0, 120, 640, 1280, 410, 880, 1120, 620, 740, 1310, 722], labels: ['6a', '', '8a', '', '10a', '', '12p', '', '2p', '', '4p', 'Now'], color: 'var(--gold-500)', unit: 'steps' }) }),
    week: () => ({ value: fmt.n(avg(vitals.steps.week)), sub: 'Daily average this week', chart: bars({ data: vitals.steps.week, labels: weekLabels(), goal: vitals.steps.goal, color: 'var(--gold-500)', unit: 'steps', fmt: fmt.n }) }),
    about: 'Walking 7,000 to 10,000 steps a day is linked with better heart health. Your goal was set with your Health Manager.',
  },
  heart: {
    title: 'Heart rate', ic: 'heart', tone: 'c-pulse', unit: 'bpm',
    day: () => ({ value: `${vitals.heart.min}–${vitals.heart.max}`, sub: `Range today. Resting ${vitals.heart.resting} bpm.`, chart: line({ data: vitals.heart.day, labels: hourLabels, band: [60, 100], unit: 'bpm', min: 45, max: 110 }) }),
    week: () => ({ value: avg(vitals.heart.week), sub: 'Average resting heart rate', chart: line({ data: vitals.heart.week, labels: weekLabels(), band: [60, 100], unit: 'bpm', min: 50, max: 90 }) }),
    about: 'A resting heart rate between 60 and 100 bpm is typical for adults. The green band marks this range. Shri alerts your Health Manager if your resting rate stays outside the limits set for you.',
    alert: true,
  },
  sleep: {
    title: 'Sleep', ic: 'sleep', tone: 'c-violet', unit: 'hr',
    day: () => ({ value: vitals.sleep.label, sub: 'Time asleep last night', chart: stages(vitals.sleep.stages) }),
    week: () => ({ value: hm(avg(vitals.sleep.week.map(h => h * 60)) / 60), sub: 'Average time asleep', chart: bars({ data: vitals.sleep.week, labels: weekLabels(), goal: 7, color: 'var(--violet)', unit: 'hr' }) }),
    about: 'Most adults need 7 to 9 hours of sleep. Deep sleep helps the body recover; REM sleep supports memory and mood.',
  },
  spo2: {
    title: 'Blood oxygen', ic: 'spo2', tone: 'c-sky', unit: '%',
    day: () => ({ value: `${vitals.spo2.now}%`, sub: 'Latest reading, 9:42 AM', chart: line({ data: [97, 98, 97, 98, 99, 98, 97, 98, 98], labels: ['12a', '', '', '6a', '', '', '12p', '', 'Now'], color: 'var(--sky)', band: [95, 100], unit: '%', min: 90, max: 100 }) }),
    week: () => ({ value: `${avg(vitals.spo2.week)}%`, sub: 'Daily average', chart: line({ data: vitals.spo2.week, labels: weekLabels(), color: 'var(--sky)', band: [95, 100], unit: '%', min: 90, max: 100 }) }),
    about: 'Blood oxygen of 95% or above is normal at rest. Readings from a watch can be affected by fit and movement.',
  },
  bp: {
    title: 'Blood pressure', ic: 'bp', tone: 'c-peacock', unit: 'mmHg', manual: true,
    day: () => ({ value: `${vitals.bp.sys}/${vitals.bp.dia}`, sub: `${vitals.bp.source}, ${fmt.date(vitals.bp.when)}`, chart: line({ data: [134, 131, 129, 126, 130, 128], labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], color: 'var(--peacock-500)', band: [90, 130], unit: 'mmHg', min: 80, max: 150 }) }),
    about: 'Blood pressure is measured during home visits and check-ups. Readings below 130/85 mmHg are within the target set by your doctor.',
  },
  active: {
    title: 'Active minutes', ic: 'flame', tone: 'c-saffron', unit: 'min',
    week: () => ({ value: `${avg(vitals.active.week)} min`, sub: 'Daily average', chart: bars({ data: vitals.active.week, labels: weekLabels(), goal: vitals.active.goal, color: 'var(--saffron)', unit: 'min' }) }),
    about: 'Aim for at least 150 minutes of moderate activity a week.',
  },
};

const card = key => {
  const m = METRICS[key], d = (m.day || m.week)();
  return `<button class="card metric-card press" ${link({ go: 'metric', p: key })}>
    <span class="metric__head ${m.tone}">${icon(m.ic)}${m.title}<span class="cap" style="margin-left:auto;font-weight:400">${m.manual ? 'From visits' : 'Today'}</span>${icon('chevR', 'row__chev')}</span>
    <span class="metric__value num" style="margin-top:6px">${d.value}<small>${key === 'heart' ? 'bpm' : ''}</small></span>
    <span class="metric__foot">${d.sub}</span>
    <div class="metric-card__chart" aria-hidden="true">${d.chart}</div>
  </button>`;
};

register({
  health: () => ({
    title: 'Health', backAs: 'Health', left: appLogo(),
    right: navIcon('sync', { go: 'devices' }, 'Connected devices'),
    html: `
      <button class="source-pill press" ${link({ go: 'devices' })}>${icon('watch')}<span>${devices.watches[0].name}</span><em>${vitals.synced}</em></button>
      ${alerts.length ? `<button class="card alert-card press" ${link({ go: 'metric', p: 'heart' })}><span class="tile tile--pulse">${icon('heart')}</span><div><b>${alerts[0].title}</b><p>Meera has been informed and will check in today.</p></div></button>` : ''}
      ${section('Activity')}
      ${card('steps')}
      ${card('active')}
      ${section('Heart')}
      ${card('heart')}
      ${card('bp')}
      ${section('Sleep and breathing')}
      ${card('sleep')}
      ${card('spo2')}
      ${footnote('Readings come from your watch through Apple Health. They are for information only and are not a diagnosis.')}
    `,
  }),

  metric: key => {
    const m = METRICS[key];
    const modes = [m.day && 'Day', m.week && 'Week'].filter(Boolean);
    const body = mode => { const d = (mode === 'Day' ? m.day : m.week)(); return `<div class="metric-hero"><div class="metric-hero__value num">${d.value}<small>${['bpm', 'mmHg'].includes(m.unit) ? m.unit : ''}</small></div><div class="cap">${d.sub}</div></div><div class="metric-hero__chart">${d.chart}</div>`; };
    return {
      title: m.title,
      right: `<button class="nav-icon" data-action="share" aria-label="Share">${icon('share')}</button>`,
      html: `
        ${modes.length > 1 ? segmented(modes, modes[0], 'mode') : ''}
        <div class="card metric-detail" data-body>${body(modes[0])}</div>
        ${m.alert ? `<div class="card alert-card alert-card--static"><span class="tile tile--pulse">${icon('alert')}</span><div><b>${alerts[0].title}</b><p>${alerts[0].body}</p><small>${alerts[0].when}</small></div></div>` : ''}
        ${section('About ' + m.title.toLowerCase())}
        <div class="card"><p class="prose">${m.about}</p></div>
        ${m.alert ? `${group([
          row({ title: 'Alert limits', value: 'Below 50 or above 100 bpm', chevron: false }),
          row({ title: 'Set by', value: 'Dr. Kavya Menon', chevron: false }),
        ], { label: 'Alerts', foot: 'Only your doctor or Health Manager can change these limits.' })}` : ''}
        ${group([
          row({ ic: m.manual ? 'steth' : 'watch', tile: 'tile--ink', title: m.manual ? 'Recorded by your care team' : devices.watches[0].name, sub: m.manual ? 'Updated after each visit' : `Through ${devices.source}`, chevron: !m.manual, nav: m.manual ? null : { go: 'devices' } }),
        ], { label: 'Source' })}
      `,
      mount: wireScrub,
      on: {
        mode(btn, _, el) {
          const v = moveSegment(btn), box = el.querySelector('[data-body]');
          box.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(4px)' }], { duration: 140, fill: 'forwards' }).onfinish = () => {
            box.innerHTML = body(v); wireScrub(box);
            box.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
          };
        },
        share: () => nav.sheet('shareData', key),
      },
    };
  },

  shareData: key => ({
    title: 'Share ' + METRICS[key].title.toLowerCase(),
    html: `<p class="lead" style="margin-top:4px">Send a summary of the last 7 days. The person you choose receives a PDF.</p>
      ${group([
        row({ ic: 'profile', tile: 'tile--soft-peacock', title: 'Meera Iyer', sub: 'Health Manager', nav: { action: 'send' } }),
        row({ ic: 'steth', tile: 'tile--soft-peacock', title: 'Dr. Kavya Menon', sub: 'Cardiologist, visit on ' + new Date(Date.now() + 4 * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), nav: { action: 'send' } }),
        row({ ic: 'share', tile: 'tile--ink', title: 'Other apps', sub: 'WhatsApp, Mail and more', nav: { action: 'send' } }),
      ])}`,
    on: { send() { nav.closeSheet(); nav.toast('Summary shared'); } },
  }),
});

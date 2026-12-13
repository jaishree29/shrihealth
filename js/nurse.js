// Nurse portal demo: today's home-visit route, visit workflow, vitals with limit checks, sample collection.
import { mountDemoBar } from './demobar.js';
import { icon } from './icons.js';
import { manager } from './data.js';

mountDemoBar('nurse');

/* ---------------- Sample data ---------------- */
const LIMITS = { sys: [90, 140], dia: [60, 90], pulse: [50, 100], spo2: [94, 100], temp: [35.5, 37.8], glu: [70, 180] };
const V = (o) => ({ status: 'scheduled', tasks: [], samples: [], allergies: [], vitals: null, ...o, done: new Set() });
const visits = [
  V({ id: 'v1', day: 0, time: '08:00', mins: 40, name: 'Kamala Raghavan', age: 71, sex: 'F', phone: '+91 98100 22841', address: 'B-1204, Sun City Towers, Sector 54, Gurugram', km: 2.1,
    type: 'Nurse home visit', reason: 'Blood pressure check after medicine change', note: 'Lives with her son. Ring the bell twice; she is hard of hearing.',
    conditions: ['Hypertension', 'Type 2 diabetes'], meds: ['Amlodipine 5 mg, morning', 'Metformin 500 mg, twice daily'], allergies: ['Sulfa drugs'],
    tasks: ['Check blood pressure, sitting and standing', 'Check blood sugar', 'Review medicine box and pill count'], status: 'done',
    vitals: { sys: 152, dia: 94, pulse: 76, spo2: 97, temp: 36.7, glu: 168 }, completed: '8:42 AM', last: 'BP 138/86, 2 weeks ago' }),
  V({ id: 'v2', day: 0, time: '10:30', mins: 45, name: 'Harpreet Gill', age: 58, sex: 'M', phone: '+91 98731 66420', address: 'House 27, DLF Phase 2, Gurugram', km: 4.6,
    type: 'Nurse home visit', reason: 'Low heart rate alert from his watch last night (47 bpm)', note: 'Dr. Kavya Menon asked for a 12-lead ECG if the pulse is under 55.',
    conditions: ['Coronary artery disease, stent in 2023'], meds: ['Metoprolol 25 mg, twice daily', 'Aspirin 75 mg, daily', 'Atorvastatin 40 mg, night'], allergies: ['Penicillin'],
    tasks: ['Check pulse manually for one full minute', 'Check blood pressure', 'Ask about dizziness or fainting', 'ECG if pulse is under 55'], last: 'Pulse 70, BP 124/82, 9 days ago' }),
  V({ id: 'v3', day: 0, time: '14:30', mins: 20, name: 'Fatima Sheikh', age: 52, sex: 'F', phone: '+91 99580 31177', address: 'Flat 6B, Orchid Petals, Sector 49, Gurugram', km: 3.8,
    type: 'Home sample collection', reason: 'Quarterly diabetes panel', note: 'Not fasting for this test.',
    conditions: ['Type 2 diabetes'], meds: ['Metformin 1000 mg, twice daily'],
    tasks: ['Confirm patient identity and date of birth', 'Collect samples', 'Label and pack in the cold box'], samples: ['HbA1c (purple tube)', 'Kidney function (yellow tube)'], last: 'HbA1c 7.2%, 3 months ago' }),
  V({ id: 'v4', day: 0, time: '17:00', mins: 30, name: 'Rohan Mehta', age: 38, sex: 'M', phone: '+91 98186 40912', address: 'Tower 2, Ireo Victory Valley, Sector 67, Gurugram', km: 6.4,
    type: 'Annual check-up, home part', reason: 'Vitals and samples before his clinic check-up on Friday', note: 'Prefers the visit in the lobby lounge.',
    conditions: ['None recorded'], meds: ['None'],
    tasks: ['Record height and weight', 'Check vitals', 'Collect samples'], samples: ['Complete blood count (purple tube)', 'Lipid profile (yellow tube)'], last: 'No previous visits' }),
  V({ id: 'v5', day: 1, time: '07:30', mins: 20, name: 'Arjun Khanna', age: 46, sex: 'M', phone: '+91 98110 42736', address: 'Tower 4, Park Place, Sector 54, Gurugram', km: 2.3,
    type: 'Home sample collection', reason: 'Vitamin B12 and iron studies', note: 'Fasting from 9:30 PM. A reminder was set in his app.',
    conditions: ['Hypertension'], meds: ['Telmisartan 40 mg, morning', 'Vitamin D3 60,000 IU, weekly'], allergies: ['Penicillin'],
    tasks: ['Confirm 10 to 12 hours of fasting', 'Collect samples', 'Label and pack in the cold box'], samples: ['Vitamin B12 (yellow tube)', 'Iron studies (yellow tube)'], last: 'BP 128/84, 9 days ago' }),
  V({ id: 'v6', day: 1, time: '11:00', mins: 40, name: 'Kamala Raghavan', age: 71, sex: 'F', phone: '+91 98100 22841', address: 'B-1204, Sun City Towers, Sector 54, Gurugram', km: 2.1,
    type: 'Nurse home visit', reason: 'Follow-up on yesterday\'s high blood pressure', note: 'Dr. Rohit Bansal may adjust her dose after this reading.',
    conditions: ['Hypertension', 'Type 2 diabetes'], meds: ['Amlodipine 5 mg, morning', 'Metformin 500 mg, twice daily'], allergies: ['Sulfa drugs'],
    tasks: ['Check blood pressure, sitting and standing', 'Ask about headaches or dizziness'], last: 'BP 152/94, yesterday' }),
];

// What to carry for each visit (shown before the visit starts)
const KIT = {
  v1: ['BP monitor', 'Glucometer and strips'], v2: ['BP monitor', 'Pulse oximeter', 'Portable 12-lead ECG'],
  v3: ['Purple and yellow tubes', 'Cold box', 'Sharps container'], v4: ['Weighing scale', 'BP monitor', 'Purple and yellow tubes', 'Cold box'],
  v5: ['Yellow tubes', 'Cold box', 'Sharps container'], v6: ['BP monitor'],
};
visits.forEach(v => (v.kit = KIT[v.id] || []));

const FIELDS = [
  ['sys', 'Systolic', 'mmHg', 1], ['dia', 'Diastolic', 'mmHg', 1], ['pulse', 'Pulse', 'bpm', 1],
  ['spo2', 'SpO₂', '%', 1], ['temp', 'Temperature', '°C', 0.1], ['glu', 'Blood sugar', 'mg/dL', 1],
];

/* ---------------- Helpers ---------------- */
const state = { day: 0, open: null };
const $ = s => document.querySelector(s);
const byId = id => visits.find(v => v.id === id);
const first = n => n.split(' ')[0];
const initials = n => n.split(' ').map(w => w[0]).join('').slice(0, 2);
const hm = t => { const [h, m] = t.split(':').map(Number); return { t: `${h % 12 || 12}:${String(m).padStart(2, '0')}`, ap: h < 12 ? 'AM' : 'PM' }; };
const time12 = t => { const x = hm(t); return `${x.t} ${x.ap}`; };
const leaveBy = (t, km) => { const [h, m] = t.split(':').map(Number); const d = new Date(); d.setHours(h, m - Math.round(8 + km * 3.5)); return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase(); };
const flag = (k, v) => v === '' || v == null || isNaN(v) ? null : v < LIMITS[k][0] ? 'low' : v > LIMITS[k][1] ? 'high' : 'ok';
const STATUS = { scheduled: ['muted', 'Scheduled'], active: ['live', 'In progress'], done: ['ok', 'Completed'] };
const pill = s => `<span class="nr-pill nr-pill--${STATUS[s][0]}">${STATUS[s][1]}</span>`;
const STEPS = ['On the way', 'With patient', 'Readings', 'Completed'];
const stepOf = v => v.status === 'done' ? 3 : v.status === 'scheduled' ? 0 : (v.draft?.sys && v.draft?.dia && v.draft?.pulse ? 2 : 1);
let toastT;
const toast = t => { const el = $('[data-toast]'); el.textContent = t; el.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('is-on'), 2600); };

/* ---------------- Route list ---------------- */
function renderList() {
  const list = visits.filter(v => v.day === state.day);
  const done = list.filter(v => v.status === 'done').length;
  const next = list.find(v => v.status !== 'done');
  $('[data-date]').textContent = state.day ? 'Tomorrow' : 'Today';
  $('[data-sub]').textContent = new Date(Date.now() + state.day * 864e5).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  $('[data-stats]').innerHTML = `
    <div class="nr-meter"><i style="width:${list.length ? (done / list.length) * 100 : 0}%"></i></div>
    <p><b class="num">${done} of ${list.length}</b> visits done, <b class="num">${list.reduce((s, v) => s + v.km, 0).toFixed(1)} km</b> route</p>`;
  $('[data-route]').innerHTML = list.map(v => {
    const x = hm(v.time), isNext = v === next;
    return `<li class="nr-stop nr-stop--${v.status} ${isNext ? 'is-next' : ''} ${state.open === v.id ? 'is-open' : ''}">
      <button class="nr-stop__btn" data-open="${v.id}">
        <span class="nr-stop__time num"><b>${x.t}</b><small>${x.ap}</small></span>
        <span class="nr-stop__body">
          <span class="nr-stop__name">${v.name}${v.status === 'done' ? icon('check') : ''}</span>
          <span class="nr-stop__type">${v.type}</span>
          <span class="nr-stop__meta"><span>${v.address.split(',').slice(-2, -1)[0].trim()}</span><span>${v.km} km</span>${v.allergies.length ? `<span class="nr-stop__allergy">Allergy</span>` : ''}</span>
          ${isNext && v.status === 'scheduled' && !state.day ? `<span class="nr-stop__leave">${icon('clock')}Leave by ${leaveBy(v.time, v.km)}</span>` : ''}
          ${v.status === 'active' ? `<span class="nr-stop__leave nr-stop__leave--live">${icon('pulse')}Visit in progress</span>` : ''}
        </span>
      </button>
    </li>`;
  }).join('');
}

/* ---------------- Visit detail ---------------- */
function renderDetail() {
  const v = byId(state.open), box = $('[data-detail]');
  if (!v) return;
  const x = hm(v.time), step = stepOf(v);
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.address)}`;
  box.innerHTML = `
    <article class="nv">
      <header class="nv-hero">
        <div class="nv-hero__bar"><button class="nr-back" data-back>${icon('chevL')}<span>Route</span></button>${pill(v.status)}</div>
        <div class="nv-hero__main">
          <div class="nv-when num"><b>${x.t}</b><span>${x.ap}, ${v.mins} min</span></div>
          <div class="nv-who">
            <h2>${v.name}</h2>
            <p>${v.age}, ${v.sex === 'F' ? 'female' : 'male'} <i></i> ${v.type} <i></i> ${v.km} km</p>
          </div>
          <div class="nv-quick">
            <button class="nv-round" data-act="call" aria-label="Call ${v.name}">${icon('phone')}<span>Call</span></button>
            <a class="nv-round" href="${maps}" target="_blank" rel="noopener" aria-label="Directions">${icon('pin')}<span>Directions</span></a>
            <button class="nv-round" data-act="manager" aria-label="Message ${manager.name}">${icon('message')}<span>Message</span></button>
          </div>
        </div>
        <p class="nv-reason">${v.reason}</p>
        <div class="nv-flags">
          ${v.allergies.length ? `<span class="nv-flag nv-flag--red">${icon('alert')}Allergic to ${v.allergies.join(', ')}</span>` : ''}
          ${v.note ? `<span class="nv-flag">${icon('info')}${v.note}</span>` : ''}
        </div>
        <ol class="nv-steps" data-steps aria-label="Visit progress">${STEPS.map((s, i) => `<li class="${i < step ? 'is-done' : i === step ? 'is-now' : ''}"><i></i><span>${s}</span></li>`).join('')}</ol>
      </header>

      <div class="nv-grid">
        <div class="nv-flow">
          ${v.status === 'scheduled' ? scheduledMarkup(v) : v.status === 'active' ? activeMarkup(v) : doneMarkup(v)}
        </div>
        <aside class="nv-side" aria-label="Patient details">
          <section class="nv-box">
            <h3>Patient</h3>
            <dl class="nv-dl">
              <div><dt>Address</dt><dd>${v.address}</dd></div>
              <div><dt>Phone</dt><dd class="num">${v.phone}</dd></div>
              <div><dt>Last reading</dt><dd>${v.last}</dd></div>
            </dl>
          </section>
          <section class="nv-box">
            <h3>Conditions</h3>
            <ul class="nv-tags">${v.conditions.map(c => `<li>${c}</li>`).join('')}</ul>
            <h3>Medicines</h3>
            <ul class="nv-meds">${v.meds.map(c => { const [n, ...r] = c.split(','); return `<li><b>${n}</b>${r.length ? `<span>${r.join(',').trim()}</span>` : ''}</li>`; }).join('')}</ul>
          </section>
        </aside>
      </div>

      ${v.status !== 'done' ? `<footer class="nv-bar">
        <p data-missing>${v.status === 'scheduled' ? (state.day ? 'You can start this visit on the day.' : `Leave by ${leaveBy(v.time, v.km)} to arrive on time.`) : ''}</p>
        ${v.status === 'scheduled'
          ? `<button class="nr-btn" data-act="start" ${state.day ? 'disabled' : ''}>Start visit</button>`
          : `<button class="nr-btn" data-act="complete">Complete visit</button>`}
      </footer>` : ''}
    </article>`;
  if (v.status === 'active') wireVitals(v);
}

function scheduledMarkup(v) {
  return `<section class="nv-box">
      <h3>Bring with you</h3>
      <ul class="nv-kit">${v.kit.map(k => `<li>${icon('check')}${k}</li>`).join('')}</ul>
    </section>
    <section class="nv-box">
      <h3>At the visit</h3>
      <ol class="nv-plan">${v.tasks.map(t => `<li>${t}</li>`).join('')}</ol>
      ${v.samples.length ? `<p class="nv-muted">Samples: ${v.samples.join(', ')}.</p>` : ''}
    </section>
    ${state.day ? '' : `<div class="nv-late"><span>Running late?</span><button data-act="late" data-m="15">15 min</button><button data-act="late" data-m="30">30 min</button></div>`}`;
}

function activeMarkup(v) {
  const n = v.done.size;
  return `
    <section class="nv-box">
      <div class="nv-head"><h3>Checklist</h3><span class="num" data-count>${n} of ${v.tasks.length}</span></div>
      <ul class="nv-tasks">${v.tasks.map((t, i) => `<li><label for="t-${v.id}-${i}"><input id="t-${v.id}-${i}" type="checkbox" data-task="${i}" ${v.done.has(i) ? 'checked' : ''}><span class="nr-check">${icon('check')}</span><span>${t}</span></label></li>`).join('')}</ul>
    </section>

    <section class="nv-box">
      <div class="nv-head"><h3>Readings</h3><span class="nv-muted">Checked against limits set by the doctor</span></div>
      <div class="nv-vitals">${FIELDS.map(([k, label, unit, step]) => `
        <label class="nv-vital" for="vt-${k}" data-vital="${k}">
          <span class="nv-vital__label">${label}</span>
          <span class="nv-vital__in"><input id="vt-${k}" type="number" inputmode="decimal" step="${step}" placeholder="–" data-v="${k}" value="${v.draft?.[k] ?? ''}"><em>${unit}</em></span>
          <small data-flag>${LIMITS[k][0]} to ${LIMITS[k][1]}</small>
        </label>`).join('')}</div>
      <div class="nv-escalate" data-escalate hidden>${icon('alert')}<div><b>Outside ${first(v.name)}'s limits</b><span>${manager.name} is alerted with these readings when you complete the visit.</span></div></div>
    </section>

    ${v.samples.length ? `<section class="nv-box">
      <h3>Samples</h3>
      <ul class="nv-samples">${v.samples.map((s, i) => `<li><span>${s}</span>${v.scanned?.[i] ? `<b class="num">${icon('check')}${v.scanned[i]}</b>` : `<button class="nr-btn nr-btn--soft nr-btn--sm" data-act="scan" data-i="${i}">Scan label</button>`}</li>`).join('')}</ul>
    </section>` : ''}

    <section class="nv-box">
      <label class="nv-field" for="note-${v.id}"><span>Note for ${first(manager.name)} (optional)</span><textarea id="note-${v.id}" rows="2" data-note placeholder="For example: mild dizziness in the mornings">${v.noteDraft || ''}</textarea></label>
      <label class="nv-consent" for="c-${v.id}"><input id="c-${v.id}" type="checkbox" data-consent ${v.consent ? 'checked' : ''}><span class="nr-check">${icon('check')}</span><span>${first(v.name)} agreed to share these readings with the doctor</span></label>
    </section>`;
}

function doneMarkup(v) {
  const rows = FIELDS.filter(([k]) => v.vitals?.[k] != null && v.vitals[k] !== '');
  const anyFlag = rows.some(([k]) => flag(k, v.vitals[k]) !== 'ok');
  return `<section class="nv-box nv-box--done">
    <div class="nv-done-head"><span class="nv-done-tick">${icon('check')}</span><div><h3>Completed at ${v.completed}</h3><p>Saved to ${first(v.name)}'s record and shared with ${manager.name}${anyFlag ? ', who was alerted about readings outside limits' : ''}.</p></div></div>
    ${rows.length ? `<div class="nv-results">${rows.map(([k, label, unit]) => { const f = flag(k, v.vitals[k]); return `<div class="nv-result ${f === 'ok' ? '' : 'is-flag'}"><span>${label}</span><b class="num">${v.vitals[k]}<small>${unit}</small></b><em>${f === 'ok' ? 'Normal' : f === 'high' ? 'High' : 'Low'}</em></div>`; }).join('')}</div>` : ''}
    ${v.scanned ? `<p class="nv-muted">Samples ${Object.values(v.scanned).join(', ')} handed to Shri Partner Lab.</p>` : ''}
  </section>`;
}

function wireVitals(v) {
  const box = $('[data-detail]');
  const update = () => {
    v.draft = {};
    let abnormal = false;
    box.querySelectorAll('[data-v]').forEach(inp => {
      const k = inp.dataset.v, val = inp.value === '' ? '' : Number(inp.value);
      v.draft[k] = inp.value;
      const f = flag(k, val), wrap = inp.closest('[data-vital]'), small = wrap.querySelector('[data-flag]');
      wrap.dataset.state = f || '';
      small.textContent = f === 'high' ? 'Above limit' : f === 'low' ? 'Below limit' : f === 'ok' ? 'Within limits' : `${LIMITS[k][0]} to ${LIMITS[k][1]}`;
      if (f === 'high' || f === 'low') abnormal = true;
    });
    box.querySelector('[data-escalate]').hidden = !abnormal;
    missing(v);
  };
  box.querySelectorAll('[data-v]').forEach(i => i.addEventListener('input', update));
  box.querySelector('[data-note]').addEventListener('input', e => (v.noteDraft = e.target.value));
  update();
}

function missing(v) {
  const need = [];
  const left = v.tasks.length - v.done.size;
  if (left) need.push(`${left} checklist ${left === 1 ? 'item' : 'items'}`);
  if (!v.draft?.sys || !v.draft?.dia || !v.draft?.pulse) need.push('BP and pulse');
  const unscanned = v.samples.length - Object.keys(v.scanned || {}).length;
  if (unscanned) need.push(`${unscanned} sample ${unscanned === 1 ? 'label' : 'labels'}`);
  if (!v.consent) need.push('consent');
  const btn = $('[data-act="complete"]'), msg = $('[data-missing]');
  if (btn) btn.disabled = need.length > 0;
  if (msg) msg.innerHTML = need.length ? `Still needed: ${need.join(', ')}` : `<b>Ready to complete</b>`;
  // keep the progress steps in sync with what has been entered
  const step = stepOf(v);
  document.querySelectorAll('[data-steps] li').forEach((li, i) => { li.classList.toggle('is-done', i < step); li.classList.toggle('is-now', i === step); });
}

/* ---------------- Events ---------------- */
function open(id) {
  state.open = id;
  renderList(); renderDetail();
  $('[data-shell]').classList.add('show-detail');
  if (matchMedia('(max-width: 900px)').matches) scrollTo({ top: 0 });
}

document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]');
  if (o) return open(o.dataset.open);
  if (e.target.closest('[data-back]')) { $('[data-shell]').classList.remove('show-detail'); return; }
  const dayBtn = e.target.closest('[data-day]');
  if (dayBtn) {
    state.day = +dayBtn.dataset.day;
    document.querySelectorAll('[data-day]').forEach(b => { b.classList.toggle('is-on', b === dayBtn); b.setAttribute('aria-selected', b === dayBtn); });
    renderList();
    const firstOpen = visits.find(v => v.day === state.day && v.status !== 'done');
    if (firstOpen && matchMedia('(min-width: 901px)').matches) open(firstOpen.id);
    return;
  }
  const a = e.target.closest('[data-act]');
  if (!a) return;
  const v = byId(state.open);
  switch (a.dataset.act) {
    case 'call': return toast(`Calling ${v.name} on ${v.phone}`);
    case 'manager': return toast(`Message sent to ${manager.name}`);
    case 'late': return toast(`${first(v.name)} has been told you will arrive ${a.dataset.m} minutes late`);
    case 'start':
      visits.forEach(x => { if (x.status === 'active' && x !== v) x.status = 'scheduled'; });
      v.status = 'active'; renderList(); renderDetail();
      return toast(`Visit started. ${first(v.name)} can see you have arrived.`);
    case 'scan':
      (v.scanned ||= {})[a.dataset.i] = 'SH-' + (24800 + Math.floor(Math.random() * 199));
      renderDetail();
      return toast('Label scanned');
    case 'complete': {
      const vals = Object.fromEntries(FIELDS.map(([k]) => [k, v.draft?.[k] === '' ? '' : Number(v.draft?.[k])]));
      const flagged = FIELDS.some(([k]) => ['high', 'low'].includes(flag(k, vals[k])));
      v.vitals = vals; v.status = 'done';
      v.completed = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase();
      renderList(); renderDetail();
      return toast(flagged ? `Visit completed. ${manager.name} has been alerted.` : 'Visit completed and saved to the record');
    }
  }
});

document.addEventListener('change', e => {
  const v = byId(state.open);
  if (e.target.matches('[data-task]')) {
    const i = +e.target.dataset.task;
    e.target.checked ? v.done.add(i) : v.done.delete(i);
    $('[data-count]').textContent = `${v.done.size} of ${v.tasks.length}`;
    missing(v);
  }
  if (e.target.matches('[data-consent]')) { v.consent = e.target.checked; missing(v); }
  if (e.target.matches('[data-duty]')) {
    $('[data-duty-label]').textContent = e.target.checked ? 'On duty' : 'Off duty';
    toast(e.target.checked ? 'You are on duty. New visits can be assigned to you.' : 'You are off duty. No new visits will be assigned.');
  }
});

renderList();
// On wider screens open the next visit straight away so the detail pane is never empty
if (matchMedia('(min-width: 901px)').matches) open('v2');

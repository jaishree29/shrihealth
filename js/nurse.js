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
const time12 = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const flag = (k, v) => v === '' || v == null || isNaN(v) ? null : v < LIMITS[k][0] ? 'low' : v > LIMITS[k][1] ? 'high' : 'ok';
const STATUS = { scheduled: ['muted', 'Scheduled'], active: ['live', 'In progress'], done: ['ok', 'Completed'] };
const pill = s => `<span class="nr-pill nr-pill--${STATUS[s][0]}">${STATUS[s][1]}</span>`;
let toastT;
const toast = t => { const el = $('[data-toast]'); el.textContent = t; el.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('is-on'), 2600); };

/* ---------------- Route list ---------------- */
function renderList() {
  const list = visits.filter(v => v.day === state.day);
  const done = list.filter(v => v.status === 'done').length;
  const next = list.find(v => v.status !== 'done');
  $('[data-date]').textContent = new Date(Date.now() + state.day * 864e5).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  $('[data-stats]').innerHTML = `
    <div><b class="num">${list.length}</b><span>visits</span></div>
    <div><b class="num">${done}</b><span>completed</span></div>
    <div><b class="num">${list.reduce((s, v) => s + v.km, 0).toFixed(1)}</b><span>km route</span></div>`;
  $('[data-route]').innerHTML = list.map(v => `
    <li class="nr-stop nr-stop--${v.status} ${v === next ? 'is-next' : ''} ${state.open === v.id ? 'is-open' : ''}">
      <span class="nr-stop__time num">${time12(v.time)}</span>
      <span class="nr-stop__rail" aria-hidden="true"><i>${v.status === 'done' ? icon('check') : ''}</i></span>
      <button class="nr-stop__card" data-open="${v.id}">
        <span class="nr-stop__top">${v === next && v.status === 'scheduled' ? '<span class="nr-pill nr-pill--next">Next</span>' : pill(v.status)}<span class="nr-stop__km num">${v.km} km</span></span>
        <b>${v.name}</b>
        <span class="nr-stop__type">${v.type}</span>
        <span class="nr-stop__addr">${icon('pin')}${v.address.split(',').slice(-2).join(',').trim()}</span>
        ${v.allergies.length ? `<span class="nr-stop__allergy">${icon('alert')}Allergy: ${v.allergies.join(', ')}</span>` : ''}
      </button>
    </li>`).join('');
}

/* ---------------- Visit detail ---------------- */
function renderDetail() {
  const v = byId(state.open), box = $('[data-detail]');
  if (!v) return;
  const tasksDone = v.tasks.filter((_, i) => v.done.has(i)).length;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.address)}`;
  box.innerHTML = `
    <header class="nr-dhead">
      <button class="nr-back" data-back>${icon('chevL')}<span>Route</span></button>
      <span class="nr-dhead__time num">${time12(v.time)}, ${v.mins} min</span>
    </header>
    <div class="nr-dbody">
      <section class="nr-patient">
        <span class="nr-avatar nr-avatar--lg">${initials(v.name)}</span>
        <div><h2>${v.name}</h2><p>${v.age} years, ${v.sex === 'F' ? 'female' : 'male'}. ${v.type}.</p></div>
        ${pill(v.status)}
      </section>
      ${v.allergies.length ? `<div class="nr-allergy">${icon('alert')}<div><b>Allergic to ${v.allergies.join(', ')}</b><span>Check before giving or handling any medicine.</span></div></div>` : ''}

      <div class="nr-actions">
        <button class="nr-action" data-act="call">${icon('phone')}<span>Call</span></button>
        <a class="nr-action" href="${maps}" target="_blank" rel="noopener">${icon('pin')}<span>Directions</span></a>
        <button class="nr-action" data-act="manager">${icon('message')}<span>Ask ${first(manager.name)}</span></button>
      </div>

      <section class="nr-card">
        <h3>Why this visit</h3>
        <p class="nr-reason">${v.reason}</p>
        ${v.note ? `<p class="nr-note">${icon('info')}${v.note}</p>` : ''}
        <dl class="nr-dl">
          <div><dt>Address</dt><dd>${v.address}</dd></div>
          <div><dt>Phone</dt><dd class="num">${v.phone}</dd></div>
          <div><dt>Last reading</dt><dd>${v.last}</dd></div>
        </dl>
      </section>

      <section class="nr-card">
        <h3>Health summary</h3>
        <div class="nr-two"><div><h4>Conditions</h4><ul>${v.conditions.map(c => `<li>${c}</li>`).join('')}</ul></div>
        <div><h4>Medicines</h4><ul>${v.meds.map(c => `<li>${c}</li>`).join('')}</ul></div></div>
      </section>

      ${v.status === 'scheduled' ? `
        <div class="nr-start">
          <button class="nr-btn nr-btn--lg" data-act="start" ${state.day ? 'disabled' : ''}>${state.day ? 'Available on the day of the visit' : 'Start visit'}</button>
          ${state.day ? '' : `<div class="nr-late"><span>Running late?</span><button data-act="late" data-m="15">15 min</button><button data-act="late" data-m="30">30 min</button></div>`}
        </div>` : ''}

      ${v.status === 'active' ? activeMarkup(v, tasksDone) : ''}
      ${v.status === 'done' ? doneMarkup(v) : ''}
    </div>`;
  if (v.status === 'active') wireVitals(v);
}

function activeMarkup(v, tasksDone) {
  return `
    <section class="nr-card">
      <div class="nr-card__head"><h3>Checklist</h3><span class="num">${tasksDone} of ${v.tasks.length}</span></div>
      <div class="nr-progress"><i style="width:${(tasksDone / v.tasks.length) * 100}%"></i></div>
      <ul class="nr-tasks">${v.tasks.map((t, i) => `<li><label for="t-${v.id}-${i}"><input id="t-${v.id}-${i}" type="checkbox" data-task="${i}" ${v.done.has(i) ? 'checked' : ''}><span class="nr-check">${icon('check')}</span>${t}</label></li>`).join('')}</ul>
    </section>

    <section class="nr-card">
      <div class="nr-card__head"><h3>Vitals</h3><span class="nr-muted">Limits set by the patient's doctor</span></div>
      <div class="nr-vitals">${FIELDS.map(([k, label, unit, step]) => `
        <label class="nr-vital" for="vt-${k}" data-vital="${k}">
          <span>${label}</span>
          <span class="nr-vital__in"><input id="vt-${k}" type="number" inputmode="decimal" step="${step}" data-v="${k}" value="${v.draft?.[k] ?? ''}"><em>${unit}</em></span>
          <small data-flag>Range ${LIMITS[k][0]} to ${LIMITS[k][1]}</small>
        </label>`).join('')}</div>
      <div class="nr-escalate" data-escalate hidden>${icon('alert')}<div><b>Outside ${first(v.name)}'s limits</b><span>When you complete the visit, ${manager.name} is alerted straight away with these readings.</span></div></div>
    </section>

    ${v.samples.length ? `<section class="nr-card">
      <h3>Samples</h3>
      <ul class="nr-samples">${v.samples.map((s, i) => `<li><span>${s}</span>${v.scanned?.[i] ? `<b class="num">${v.scanned[i]}</b>` : `<button class="nr-btn nr-btn--sm nr-btn--ghost" data-act="scan" data-i="${i}">${icon('sparkle')}Scan label</button>`}</li>`).join('')}</ul>
    </section>` : ''}

    <section class="nr-card">
      <label class="nr-field" for="note-${v.id}"><span>Notes for the Health Manager (optional)</span><textarea id="note-${v.id}" rows="3" data-note placeholder="For example: patient reports mild dizziness in the mornings">${v.noteDraft || ''}</textarea></label>
      <label class="nr-consent" for="c-${v.id}"><input id="c-${v.id}" type="checkbox" data-consent ${v.consent ? 'checked' : ''}><span class="nr-check">${icon('check')}</span>${first(v.name)} agreed to share these readings with their doctor</label>
    </section>

    <div class="nr-complete">
      <button class="nr-btn nr-btn--lg" data-act="complete">Complete visit</button>
      <p class="nr-missing" data-missing></p>
    </div>`;
}

function doneMarkup(v) {
  const rows = FIELDS.filter(([k]) => v.vitals?.[k] != null && v.vitals[k] !== '');
  const anyFlag = rows.some(([k]) => flag(k, v.vitals[k]) !== 'ok');
  return `<section class="nr-card nr-card--done">
    <div class="nr-card__head"><h3>Visit completed at ${v.completed}</h3>${icon('check')}</div>
    ${rows.length ? `<table class="nr-table"><tbody>${rows.map(([k, label, unit]) => { const f = flag(k, v.vitals[k]); return `<tr><th>${label}</th><td class="num">${v.vitals[k]} ${unit}</td><td>${f === 'ok' ? '<span class="nr-pill nr-pill--ok">Normal</span>' : `<span class="nr-pill nr-pill--bad">${f === 'high' ? 'High' : 'Low'}</span>`}</td></tr>`; }).join('')}</tbody></table>` : ''}
    ${v.scanned ? `<p class="nr-muted">Samples ${Object.values(v.scanned).join(', ')} handed to Shri Partner Lab.</p>` : ''}
    <p class="nr-synced">${icon('sync')}Saved to ${first(v.name)}'s record and shared with ${manager.name}${anyFlag ? ', who was alerted about the readings outside limits' : ''}.</p>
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
      small.textContent = f === 'high' ? 'Above limit' : f === 'low' ? 'Below limit' : f === 'ok' ? 'Within limits' : `Range ${LIMITS[k][0]} to ${LIMITS[k][1]}`;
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
  if (v.done.size < v.tasks.length) need.push(`${v.tasks.length - v.done.size} checklist ${v.tasks.length - v.done.size === 1 ? 'item' : 'items'}`);
  if (!v.draft?.sys || !v.draft?.dia || !v.draft?.pulse) need.push('blood pressure and pulse');
  const unscanned = v.samples.length - Object.keys(v.scanned || {}).length;
  if (unscanned) need.push(`${unscanned} sample ${unscanned === 1 ? 'label' : 'labels'}`);
  if (!v.consent) need.push('patient consent');
  const btn = $('[data-act="complete"]'), msg = $('[data-missing]');
  if (btn) btn.disabled = need.length > 0;
  if (msg) msg.textContent = need.length ? `Still needed: ${need.join(', ')}.` : 'Ready to complete.';
}

/* ---------------- Events ---------------- */
function open(id) {
  state.open = id;
  renderList(); renderDetail();
  $('[data-shell]').classList.add('show-detail');
  $('[data-detail]').scrollTop = 0;
  if (matchMedia('(max-width: 860px)').matches) scrollTo({ top: 0 });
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
    const n = v.done.size;
    document.querySelector('.nr-card__head .num').textContent = `${n} of ${v.tasks.length}`;
    document.querySelector('.nr-progress i').style.width = `${(n / v.tasks.length) * 100}%`;
    missing(v);
  }
  if (e.target.matches('[data-consent]')) { v.consent = e.target.checked; missing(v); }
  if (e.target.matches('[data-duty]')) {
    $('[data-duty-label]').textContent = e.target.checked ? 'On duty' : 'Off duty';
    toast(e.target.checked ? 'You are on duty. New visits can be assigned to you.' : 'You are off duty. No new visits will be assigned.');
  }
});

renderList();
// Open the next visit straight away on wider screens so the detail pane is never empty in the demo
if (matchMedia('(min-width: 861px)').matches) open('v2');

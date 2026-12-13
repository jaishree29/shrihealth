// Admin panel demo for Health Managers. Hash routes: #dashboard, #patients, #appointments, #lab-reports, #memberships, #hospitals.
import { mountDemoBar } from './demobar.js';
import { icon } from './icons.js';
import { hospitals, plans, fmt, at } from './data.js';
import { spark } from './charts.js';

mountDemoBar('admin');

/* ---------------- Sample data ---------------- */
const P = (id, name, age, sex, hosp, plan, hr, bp, renew, extra = {}) => ({ id, name, age, sex, hosp, plan, hr, bp, renew: at(renew), ...extra });
const patients = [
  P('p1', 'Arjun Khanna', 46, 'M', 'lotus', 'Signature', [68, 70, 69, 74, 92, 88, 76], '128/84', 214, { alert: 'Resting heart rate 92 bpm for 20 min', change: 'Started Rosuvastatin 10 mg at night' }),
  P('p2', 'Kamala Raghavan', 71, 'F', 'lotus', 'Prestige', [72, 74, 73, 75, 72, 74, 73], '138/86', 12, { alert: 'Blood pressure 152/94 at home visit' }),
  P('p3', 'Rohan Mehta', 38, 'M', 'aarogya', 'Essential', [64, 62, 66, 63, 65, 64, 62], '118/76', 160),
  P('p4', 'Fatima Sheikh', 52, 'F', 'aarogya', 'Signature', [78, 80, 79, 81, 77, 80, 82], '132/84', 21),
  P('p5', 'Vikram Sethi', 63, 'M', 'devika', 'Prestige', [70, 71, 69, 72, 70, 71, 72], '126/80', 290),
  P('p6', 'Ananya Bose', 29, 'F', 'sanjeevani', 'Essential', [66, 68, 67, 69, 66, 68, 70], '112/72', 98),
  P('p7', 'Harpreet Gill', 58, 'M', 'lotus', 'Signature', [74, 76, 75, 49, 47, 52, 70], '124/82', 7, { alert: 'Heart rate dropped to 47 bpm while awake' }),
  P('p8', 'Lakshmi Iyer', 67, 'F', 'navjeevan', 'Signature', [71, 72, 70, 73, 71, 72, 71], '130/82', 180),
  P('p9', 'Sanjay Kapoor', 49, 'M', 'surya', 'Essential', [69, 70, 68, 71, 69, 70, 69], '122/80', 26),
  P('p10', 'Meenakshi Rao', 55, 'F', 'devika', 'Signature', [75, 74, 76, 75, 77, 75, 74], '134/86', 140),
  P('p11', 'Aditya Malhotra', 34, 'M', 'aarogya', 'Prestige', [60, 61, 59, 62, 60, 61, 60], '116/74', 301),
  P('p12', 'Neha Arora', 41, 'F', 'sanjeevani', 'Signature', [70, 72, 71, 70, 73, 71, 72], '120/78', 64),
];
const byId = id => patients.find(p => p.id === id);
const hospName = id => hospitals.find(h => h.id === id)?.short || id;

const doctors = ['Dr. Kavya Menon', 'Dr. Rohit Bansal', 'Dr. Priya Nair', 'Sister Neha Joshi', 'Sister Rekha Das'];
const appts = [
  { id: 'a1', pid: 'p1', time: '07:30', type: 'Home sample collection', where: 'Home', who: 'Shri Partner Lab', status: 'confirmed', day: 1 },
  { id: 'a2', pid: 'p2', time: '09:00', type: 'Nurse home visit', where: 'Home', who: '', status: 'requested', day: 0 },
  { id: 'a3', pid: 'p4', time: '10:30', type: 'Doctor consultation', where: 'Hospital', who: 'Dr. Priya Nair', status: 'confirmed', day: 0 },
  { id: 'a4', pid: 'p7', time: '12:00', type: 'Doctor consultation', where: 'Hospital', who: '', status: 'requested', day: 0 },
  { id: 'a5', pid: 'p5', time: '15:30', type: 'Health checkup', where: 'Hospital', who: 'Dr. Rohit Bansal', status: 'confirmed', day: 0 },
  { id: 'a6', pid: 'p10', time: '17:00', type: 'Lab test', where: 'Home', who: '', status: 'requested', day: 0 },
  { id: 'a7', pid: 'p1', time: '11:00', type: 'Cardiology consultation', where: 'Hospital', who: 'Dr. Kavya Menon', status: 'confirmed', day: 4 },
];
const labReports = [
  { id: 'r1', pid: 'p1', name: 'Vitamin D (25-OH)', lab: 'Lifecare Diagnostics', at: at(-1), status: 'review' },
  { id: 'r2', pid: 'p2', name: 'Kidney function test', lab: 'Shri Partner Lab', at: at(-1), status: 'review' },
  { id: 'r3', pid: 'p6', name: 'Thyroid profile', lab: 'Lifecare Diagnostics', at: at(0), status: 'review' },
  { id: 'r4', pid: 'p1', name: 'Lipid profile', lab: 'Shri Partner Lab', at: at(-2), status: 'verified' },
  { id: 'r5', pid: 'p4', name: 'HbA1c', lab: 'Shri Partner Lab', at: at(-3), status: 'verified' },
];
const payments = [
  { pid: 'p1', plan: 'Signature', amount: 11999, mode: 'Online, UPI', at: at(-151) },
  { pid: 'p5', plan: 'Prestige', amount: 24999, mode: 'Offline, cheque', at: at(-75) },
  { pid: 'p11', plan: 'Prestige', amount: 24999, mode: 'Online, card', at: at(-64) },
  { pid: 'p12', plan: 'Signature', amount: 11999, mode: 'Offline, cash at hospital', at: at(-301) },
];

/* ---------------- State and helpers ---------------- */
const state = { hosp: 'all', q: '' };
const inScope = p => (state.hosp === 'all' || p.hosp === state.hosp) && (!state.q || p.name.toLowerCase().includes(state.q.toLowerCase()));
const scoped = () => patients.filter(inScope);
const pill = (cls, text) => `<span class="a-pill a-pill--${cls}">${text}</span>`;
const STATUS = { confirmed: ['ok', 'Confirmed'], requested: ['warn', 'Needs a doctor'], review: ['warn', 'To verify'], verified: ['ok', 'Verified'], done: ['muted', 'Done'] };
const status = s => pill(...STATUS[s]);
const daysTo = d => Math.round((d - Date.now()) / 864e5);
const initials = n => n.split(' ').map(w => w[0]).join('').slice(0, 2);
const person = p => `<button class="a-person" data-open="${p.id}"><span class="adm-avatar adm-avatar--sm">${initials(p.name)}</span><span><b>${p.name}</b><small>${p.age} ${p.sex}, ${hospName(p.hosp)}</small></span></button>`;

const toastEl = document.querySelector('[data-toast]');
let toastT;
const toast = t => { toastEl.textContent = t; toastEl.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2200); };

/* ---------------- Views ---------------- */
const VIEWS = {
  dashboard: {
    title: 'Dashboard', icon: 'today',
    render() {
      const ps = scoped();
      const alerts = ps.filter(p => p.alert && !p.reviewed);
      const today = appts.filter(a => a.day === 0 && inScope(byId(a.pid))).sort((a, b) => a.time.localeCompare(b.time));
      const verify = labReports.filter(r => r.status === 'review' && inScope(byId(r.pid)));
      const renewals = ps.filter(p => daysTo(p.renew) <= 30).sort((a, b) => a.renew - b.renew);
      const counts = hospitals.map(h => [h, patients.filter(p => p.hosp === h.id).length * 34 + h.members % 30]);
      const max = Math.max(...counts.map(c => c[1]));
      return `
        <section class="kpis">
          ${kpi('Active members', fmt.n(state.hosp === 'all' ? 1290 : hospitals.find(h => h.id === state.hosp).members), '+38 this month')}
          ${kpi('Visits today', today.length, `${today.filter(a => a.status === 'requested').length} need a doctor`)}
          ${kpi('Reports to verify', verify.length, 'Oldest from yesterday')}
          ${kpi('Renewals in 30 days', renewals.length, fmt.inr(renewals.length * 11999) + ' due')}
        </section>
        <div class="adm-grid">
          <section class="panel panel--alerts">
            <header class="panel__head"><h2>Needs attention</h2>${pill('bad', `${alerts.length} open`)}</header>
            ${alerts.length ? `<ul class="alerts">${alerts.map(p => `<li>
                <span class="alerts__dot"></span>
                <div class="alerts__body">${person(p)}<p>${p.alert}</p></div>
                <span class="alerts__spark">${spark(p.hr, 'var(--pulse)')}</span>
                <div class="alerts__act"><button class="a-btn a-btn--ghost" data-act="call" data-id="${p.id}">${icon('phone')}Call</button><button class="a-btn" data-act="reviewed" data-id="${p.id}">Mark reviewed</button></div>
              </li>`).join('')}</ul>` : `<p class="panel__empty">No open alerts. Readings outside each member's limits appear here.</p>`}
          </section>
          <section class="panel">
            <header class="panel__head"><h2>Members by hospital</h2></header>
            <ul class="hbars">${counts.map(([h, n]) => `<li class="${state.hosp !== 'all' && state.hosp !== h.id ? 'is-dim' : ''}"><span>${h.short}</span><i style="--w:${(n / max) * 100}%"></i><b class="num">${n}</b></li>`).join('')}</ul>
          </section>
          <section class="panel panel--wide">
            <header class="panel__head"><h2>Today's visits</h2><a class="a-link" href="#appointments">All visits</a></header>
            ${apptTable(today)}
          </section>
          <section class="panel">
            <header class="panel__head"><h2>Reports to verify</h2><a class="a-link" href="#lab-reports">Open queue</a></header>
            ${verify.length ? `<ul class="list">${verify.map(r => `<li>${person(byId(r.pid))}<div class="list__meta"><b>${r.name}</b><small>${r.lab}</small></div><button class="a-btn a-btn--sm" data-act="verify" data-id="${r.id}">Verify</button></li>`).join('')}</ul>` : `<p class="panel__empty">All reports are verified.</p>`}
          </section>
          <section class="panel">
            <header class="panel__head"><h2>Renewals due</h2><a class="a-link" href="#memberships">Memberships</a></header>
            ${renewals.length ? `<ul class="list">${renewals.map(p => `<li>${person(p)}<div class="list__meta"><b>${p.plan}</b><small>in ${daysTo(p.renew)} days</small></div><button class="a-btn a-btn--ghost a-btn--sm" data-act="remind" data-id="${p.id}">Send reminder</button></li>`).join('')}</ul>` : `<p class="panel__empty">No renewals in the next 30 days.</p>`}
          </section>
        </div>`;
    },
  },
  patients: {
    title: 'Patients', icon: 'profile',
    render() {
      const ps = scoped();
      return `<section class="panel panel--flush">
        <header class="panel__head panel__head--pad"><h2>${ps.length} patients</h2><span class="muted">Select a patient to see vitals, reports and requests</span></header>
        <div class="table-wrap"><table class="a-table">
          <thead><tr><th>Patient</th><th>Plan</th><th>Resting HR (7 days)</th><th>Blood pressure</th><th>Renews</th><th>Status</th></tr></thead>
          <tbody>${ps.map(p => `<tr data-open="${p.id}" tabindex="0">
            <td>${person(p)}</td><td>${p.plan}</td>
            <td><span class="cell-spark ${p.alert && !p.reviewed ? 'c-pulse' : 'c-peacock'}">${spark(p.hr, 'currentColor')}<b class="num">${p.hr[p.hr.length - 1]}</b></span></td>
            <td class="num">${p.bp}</td><td>${fmt.short(p.renew)}</td>
            <td>${p.alert && !p.reviewed ? pill('bad', 'Alert') : p.change && !p.changeDone ? pill('warn', 'Change request') : pill('ok', 'Stable')}</td>
          </tr>`).join('') || `<tr><td colspan="6" class="panel__empty">No patients match. Clear the search or choose All hospitals.</td></tr>`}</tbody>
        </table></div></section>`;
    },
  },
  appointments: {
    title: 'Visits', icon: 'visits',
    render() {
      const list = appts.filter(a => inScope(byId(a.pid))).sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
      return `<section class="panel panel--flush"><header class="panel__head panel__head--pad"><h2>Upcoming visits</h2><span class="muted">Assign a doctor or nurse to confirm a request</span></header>${apptTable(list, true)}</section>`;
    },
  },
  'lab-reports': {
    title: 'Lab reports', icon: 'reports',
    render() {
      const list = labReports.filter(r => inScope(byId(r.pid)));
      return `<div class="adm-bar"><p class="muted">Partner labs upload through the Lab Portal. Verify each report before members see the note from their Health Manager.</p><button class="a-btn" data-act="upload">${icon('download')}Upload a report</button></div>
        <section class="panel panel--flush"><div class="table-wrap"><table class="a-table">
          <thead><tr><th>Patient</th><th>Report</th><th>Lab</th><th>Received</th><th>Status</th><th></th></tr></thead>
          <tbody>${list.map(r => `<tr><td>${person(byId(r.pid))}</td><td><b>${r.name}</b></td><td>${r.lab}</td><td>${fmt.short(r.at)}</td><td>${status(r.status)}</td>
            <td class="t-right">${r.status === 'review' ? `<button class="a-btn a-btn--sm" data-act="verify" data-id="${r.id}">Verify</button>` : `<button class="a-btn a-btn--ghost a-btn--sm" data-act="view">View</button>`}</td></tr>`).join('')}</tbody>
        </table></div></section>`;
    },
  },
  memberships: {
    title: 'Memberships', icon: 'crown',
    render() {
      const ps = scoped();
      const mix = plans.map(pl => [pl.name, ps.filter(p => p.plan === pl.name).length]);
      return `<section class="kpis">${mix.map(([n, c]) => kpi(`${n} members`, c, plans.find(p => p.name === n) ? fmt.inr(plans.find(p => p.name === n).price) + ' a year' : '')).join('')}
          ${kpi('Collected this month', fmt.inr(61997), '4 payments')}</section>
        <div class="adm-bar"><h2 class="adm-bar__title">Recent payments</h2><button class="a-btn" data-act="offline">${icon('plus')}Record offline payment</button></div>
        <section class="panel panel--flush"><div class="table-wrap"><table class="a-table">
          <thead><tr><th>Member</th><th>Plan</th><th>Amount</th><th>Paid by</th><th>Date</th></tr></thead>
          <tbody data-pay>${payments.filter(x => inScope(byId(x.pid))).map(payRow).join('')}</tbody>
        </table></div></section>`;
    },
  },
  hospitals: {
    title: 'Hospitals', icon: 'house',
    render() {
      return `<div class="adm-bar"><p class="muted">Members choose one partner hospital at sign-up. Filter the whole panel by hospital from the top bar.</p><button class="a-btn" data-act="add-hosp">${icon('plus')}Add hospital</button></div>
        <div class="hosp-cards">${hospitals.map(h => `<article class="panel hosp-card-a">
          <header><span class="hosp-card-a__mark">${h.short[0]}</span><div><h3>${h.name}</h3><p>${h.area}</p></div></header>
          <dl><div><dt>Members</dt><dd class="num">${h.members}</dd></div><div><dt>Doctors</dt><dd class="num">${h.doctors}</dd></div><div><dt>Partner since</dt><dd>${h.since}</dd></div></dl>
          <div class="tags">${h.tags.map(t => `<span>${t}</span>`).join('')}</div>
          <button class="a-btn a-btn--ghost a-btn--sm" data-act="filter-hosp" data-id="${h.id}">View this hospital's patients</button>
        </article>`).join('')}</div>`;
    },
  },
};

function kpi(label, value, sub) { return `<div class="kpi"><span>${label}</span><b class="num">${value}</b><small>${sub}</small></div>`; }
function payRow(x) { const p = byId(x.pid); return `<tr><td>${person(p)}</td><td>${x.plan}</td><td class="num"><b>${fmt.inr(x.amount)}</b></td><td>${x.mode}</td><td>${fmt.short(x.at)}</td></tr>`; }
function apptTable(list, showDay) {
  if (!list.length) return `<p class="panel__empty">No visits for this selection.</p>`;
  return `<div class="table-wrap"><table class="a-table">
    <thead><tr><th>Time</th><th>Patient</th><th>Visit</th><th>Assigned to</th><th>Status</th><th></th></tr></thead>
    <tbody>${list.map(a => `<tr>
      <td class="num"><b>${fmtTime(a.time)}</b>${showDay ? `<small class="block">${a.day === 0 ? 'Today' : a.day === 1 ? 'Tomorrow' : fmt.short(at(a.day))}</small>` : ''}</td>
      <td>${person(byId(a.pid))}</td><td>${a.type}<small class="block">${a.where === 'Home' ? 'At home' : hospName(byId(a.pid).hosp)}</small></td>
      <td>${a.who ? a.who : `<select class="a-select" data-assign="${a.id}" aria-label="Assign"><option value="">Choose</option>${doctors.map(d => `<option>${d}</option>`).join('')}</select>`}</td>
      <td>${status(a.status)}</td>
      <td class="t-right">${a.status === 'requested' ? `<button class="a-btn a-btn--sm" data-act="confirm" data-id="${a.id}">Confirm</button>` : ''}</td>
    </tr>`).join('')}</tbody></table></div>`;
}
const fmtTime = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

/* ---------------- Patient drawer ---------------- */
const drawer = document.querySelector('[data-drawer]'), panel = document.querySelector('[data-drawer-panel]');
function openPatient(id) {
  const p = byId(id);
  const reps = labReports.filter(r => r.pid === id);
  const visits = appts.filter(a => a.pid === id);
  panel.innerHTML = `
    <header class="pd-head"><span class="adm-avatar adm-avatar--lg">${initials(p.name)}</span><div><h2>${p.name}</h2><p>${p.age} years, ${p.sex === 'M' ? 'male' : 'female'}. ${p.plan} member at ${hospitals.find(h => h.id === p.hosp).name}.</p></div><button class="pd-x" data-close aria-label="Close">${icon('close')}</button></header>
    ${p.alert && !p.reviewed ? `<div class="pd-alert">${icon('alert')}<div><b>${p.alert}</b><span>Today. Member's limits: 50 to 100 bpm.</span></div><button class="a-btn a-btn--sm" data-act="reviewed" data-id="${p.id}">Mark reviewed</button></div>` : ''}
    <section class="pd-sec"><h3>Vitals</h3><div class="pd-vitals">
      <div><span>Resting heart rate</span><b class="num">${p.hr[p.hr.length - 1]} <small>bpm</small></b><span class="pd-spark">${spark(p.hr, 'var(--pulse)')}</span></div>
      <div><span>Blood pressure</span><b class="num">${p.bp} <small>mmHg</small></b><span class="muted">Last home visit</span></div>
    </div></section>
    ${p.change && !p.changeDone ? `<section class="pd-sec"><h3>Medical history change request</h3><div class="pd-change"><p><b>Current medicines:</b> "${p.change}"</p><div class="pd-change__act"><button class="a-btn a-btn--ghost a-btn--sm" data-act="reject" data-id="${p.id}">Reject</button><button class="a-btn a-btn--sm" data-act="approve" data-id="${p.id}">Approve and add</button></div></div></section>` : ''}
    <section class="pd-sec"><h3>Reports</h3>${reps.length ? `<ul class="pd-list">${reps.map(r => `<li><b>${r.name}</b><span>${r.lab}, ${fmt.short(r.at)}</span>${status(r.status)}</li>`).join('')}</ul>` : '<p class="muted">No reports yet.</p>'}</section>
    <section class="pd-sec"><h3>Visits</h3>${visits.length ? `<ul class="pd-list">${visits.map(a => `<li><b>${a.type}</b><span>${a.day === 0 ? 'Today' : fmt.short(at(a.day))}, ${fmtTime(a.time)}</span>${status(a.status)}</li>`).join('')}</ul>` : '<p class="muted">No visits booked.</p>'}</section>
    <section class="pd-sec"><h3>Membership</h3><dl class="pd-dl"><div><dt>Plan</dt><dd>${p.plan}</dd></div><div><dt>Renews</dt><dd>${fmt.date(p.renew)}</dd></div><div><dt>Hospital</dt><dd>${hospName(p.hosp)}</dd></div></dl></section>`;
  showDrawer();
}
function showDrawer() { drawer.hidden = false; requestAnimationFrame(() => drawer.classList.add('is-open')); }
function closeDrawer() { drawer.classList.remove('is-open'); setTimeout(() => (drawer.hidden = true), 320); }

function formModal(title, body, submitLabel, onSubmit) {
  panel.innerHTML = `<header class="pd-head"><div><h2>${title}</h2></div><button class="pd-x" data-close aria-label="Close">${icon('close')}</button></header>
    <form class="pd-form" data-form>${body}<button class="a-btn a-btn--block" type="submit">${submitLabel}</button></form>`;
  panel.querySelector('[data-form]').addEventListener('submit', e => { e.preventDefault(); onSubmit(new FormData(e.target)); closeDrawer(); });
  showDrawer();
}
const patientOptions = () => scoped().map(p => `<option value="${p.id}">${p.name}, ${hospName(p.hosp)}</option>`).join('');

/* ---------------- Routing and events ---------------- */
const view = document.querySelector('[data-view]'), title = document.querySelector('[data-title]'), navEl = document.querySelector('[data-nav]');
navEl.innerHTML = Object.entries(VIEWS).map(([id, v]) => `<a href="#${id}" data-route="${id}">${icon(v.icon)}<span>${v.title}</span></a>`).join('');
const current = () => (VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard');
function render() {
  const id = current();
  title.textContent = VIEWS[id].title;
  view.innerHTML = VIEWS[id].render();
  navEl.querySelectorAll('a').forEach(a => a.classList.toggle('is-active', a.dataset.route === id));
  view.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' });
}
addEventListener('hashchange', render);

const filter = document.querySelector('[data-hosp-filter]');
filter.innerHTML = `<option value="all">All hospitals</option>` + hospitals.map(h => `<option value="${h.id}">${h.name}</option>`).join('');
filter.addEventListener('change', () => { state.hosp = filter.value; render(); });
document.querySelector('[data-q]').addEventListener('input', e => { state.q = e.target.value; if (current() !== 'patients') location.hash = 'patients'; else render(); });

document.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) return closeDrawer();
  const open = e.target.closest('[data-open]');
  const act = e.target.closest('[data-act]');
  if (act) {
    const id = act.dataset.id;
    const done = (msg) => { toast(msg); render(); if (!drawer.hidden && byId(id)) openPatient(id); };
    switch (act.dataset.act) {
      case 'reviewed': byId(id).reviewed = true; return done('Alert marked as reviewed');
      case 'call': return toast(`Calling ${byId(id).name}`);
      case 'verify': labReports.find(r => r.id === id).status = 'verified'; return done('Report verified. The member has been notified.');
      case 'confirm': { const a = appts.find(x => x.id === id); if (!a.who) return toast('Choose a doctor or nurse first'); a.status = 'confirmed'; return done('Visit confirmed. The member has been notified.'); }
      case 'remind': return toast(`Renewal reminder sent to ${byId(id).name}`);
      case 'approve': byId(id).changeDone = true; return done('Change approved and added to the record');
      case 'reject': byId(id).changeDone = true; return done('Change rejected. The member has been told why.');
      case 'view': return toast('Opens the PDF in the full panel');
      case 'filter-hosp': state.hosp = id; filter.value = id; location.hash = 'patients'; return;
      case 'upload': return formModal('Upload a report', `
          <label class="pd-field" for="u-p"><span>Patient</span><select id="u-p" name="pid">${patientOptions()}</select></label>
          <label class="pd-field" for="u-n"><span>Report name</span><input id="u-n" name="name" required placeholder="For example: Complete blood count"></label>
          <label class="pd-field" for="u-f"><span>PDF file</span><input id="u-f" name="file" type="file" accept="application/pdf"></label>`, 'Upload and verify', fd => {
          labReports.unshift({ id: 'r' + Date.now(), pid: fd.get('pid'), name: fd.get('name'), lab: 'Uploaded by Meera Iyer', at: new Date(), status: 'verified' });
          toast('Report uploaded. The member has been notified.'); render();
        });
      case 'offline': return formModal('Record offline payment', `
          <label class="pd-field" for="o-p"><span>Member</span><select id="o-p" name="pid">${patientOptions()}</select></label>
          <label class="pd-field" for="o-pl"><span>Plan</span><select id="o-pl" name="plan">${plans.map(p => `<option value="${p.name}">${p.name}, ${fmt.inr(p.price)}</option>`).join('')}</select></label>
          <label class="pd-field" for="o-m"><span>Paid by</span><select id="o-m" name="mode"><option>Cash at hospital</option><option>Cheque</option><option>Bank transfer</option></select></label>`, 'Save payment', fd => {
          const plan = plans.find(p => p.name === fd.get('plan'));
          payments.unshift({ pid: fd.get('pid'), plan: plan.name, amount: plan.price, mode: 'Offline, ' + fd.get('mode').toLowerCase(), at: new Date() });
          byId(fd.get('pid')).plan = plan.name;
          toast('Payment recorded. Membership updated.'); render();
        });
      case 'add-hosp': return formModal('Add a partner hospital', `
          <label class="pd-field" for="h-n"><span>Hospital name</span><input id="h-n" name="name" required placeholder="For example: Medicare Hospital"></label>
          <label class="pd-field" for="h-a"><span>Area and city</span><input id="h-a" name="area" required placeholder="For example: Sector 21, Faridabad"></label>
          <label class="pd-field" for="h-t"><span>Specialities</span><input id="h-t" name="tags" placeholder="Cardiology, Orthopaedics"></label>`, 'Add hospital', fd => {
          const name = fd.get('name').trim();
          hospitals.push({ id: 'h' + Date.now(), name, short: name.split(' ')[0], area: fd.get('area'), tags: (fd.get('tags') || 'General medicine').split(',').map(t => t.trim()).filter(Boolean), km: 0, phone: '', members: 0, doctors: 0, since: 'This month' });
          filter.innerHTML = `<option value="all">All hospitals</option>` + hospitals.map(h => `<option value="${h.id}">${h.name}</option>`).join('');
          toast(`${name} added. Members can now choose it at sign-up.`); render();
        });
    }
    return;
  }
  if (open && !e.target.closest('select')) openPatient(open.dataset.open);
});
document.addEventListener('change', e => {
  const sel = e.target.closest('[data-assign]');
  if (sel) { appts.find(a => a.id === sel.dataset.assign).who = sel.value; toast(`${sel.value} assigned. Confirm to notify the member.`); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !drawer.hidden) closeDrawer();
  if (e.key === 'Enter' && e.target.matches('tr[data-open]')) openPatient(e.target.dataset.open);
});
document.addEventListener('prefschange', render);

render();

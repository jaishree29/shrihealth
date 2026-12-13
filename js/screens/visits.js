// Visits tab, appointment detail, and the 3-step booking / reschedule sheet.
import { register, nav, refreshTab } from '../nav.js';
import { icon } from '../icons.js';
import { segmented, moveSegment, badge, group, row, link, footnote, avatar, working, appLogo } from '../ui.js';
import { appointments, services, membership, user, manager, fmt, at, hospital } from '../data.js';
import { visitCard } from './today.js';

const state = { view: 'Upcoming' };
let draft = {};

const upcoming = () => appointments.filter(a => a.status !== 'done' && a.status !== 'cancelled' && a.when > new Date()).sort((a, b) => a.when - b.when);
const past = () => appointments.filter(a => a.status === 'done' || a.status === 'cancelled' || a.when < new Date()).sort((a, b) => b.when - a.when);
const svc = id => services.find(s => s.id === id);
const isHome = type => type === 'home' || type === 'lab';

function weekStrip() {
  const days = Array.from({ length: 14 }, (_, i) => at(i));
  const busy = new Set(upcoming().map(a => a.when.toDateString()));
  return `<div class="cal-strip" aria-label="Next two weeks">${days.map((d, i) => `
    <div class="cal-strip__day ${i === 0 ? 'is-today' : ''}">
      <small>${d.toLocaleDateString('en-IN', { weekday: 'short' })}</small><b class="num">${d.getDate()}</b>
      ${busy.has(d.toDateString()) ? '<i></i>' : '<i class="none"></i>'}
    </div>`).join('')}</div>`;
}

const listMarkup = () => {
  const items = state.view === 'Upcoming' ? upcoming() : past();
  if (!items.length) return `<div class="empty"><span class="tile tile--lg tile--soft">${icon('visits')}</span><b>No upcoming visits</b>Book a consultation, home visit or lab test below.</div>`;
  return `<div class="stack-3">${items.map(visitCard).join('')}</div>`;
};

const SLOTS = { Morning: ['7:30', '8:00', '9:00', '10:30', '11:00'], Afternoon: ['12:30', '2:00', '3:30'], Evening: ['5:00', '6:00', '7:00'] };
const to24 = (t, part) => { const [h, m] = t.split(':').map(Number); return `${part !== 'Morning' && h < 12 ? h + 12 : h}:${m}`; };
const taken = new Set(['8:00', '2:00', '6:00']);

register({
  visits: () => ({
    title: 'Visits', backAs: 'Visits', left: appLogo(),
    right: `<button class="nav-icon" data-sheet="book" aria-label="Book a visit">${icon('plus')}</button>`,
    html: `
      <div class="card cal-card">
        <div class="cal-card__head"><b class="serif">${new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</b><span class="cap">${upcoming().length} upcoming</span></div>
        ${weekStrip()}
      </div>
      <div style="margin-top:20px">${segmented(['Upcoming', 'Past'], state.view, 'view')}</div>
      <div data-list style="margin-top:14px">${listMarkup()}</div>

      <div class="card book-card">
        <div><b class="serif">Need a visit?</b><p>Pick a service and a time. ${manager.name.split(' ')[0]} confirms the doctor or nurse within 2 hours.</p></div>
        <div class="book-card__grid">${services.map(s => `<button class="press" data-sheet="book" data-p='"${s.id}"'><span class="tile ${s.tile}">${icon(s.icon)}</span>${s.name}</button>`).join('')}</div>
      </div>
    `,
    on: {
      view(btn, _, el) {
        state.view = moveSegment(btn);
        const list = el.querySelector('[data-list]');
        list.innerHTML = listMarkup();
        list.firstElementChild.animate([{ opacity: 0, transform: `translateX(${state.view === 'Past' ? 24 : -24}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.32,.72,0,1)' });
      },
    },
  }),

  appointment: id => {
    const a = appointments.find(x => x.id === id), s = svc(a.type);
    const live = a.status !== 'done' && a.status !== 'cancelled';
    return {
      title: a.title, eyebrow: s.name,
      html: `
        <div class="card appt-hero">
          <div class="appt-hero__when"><span class="tile tile--lg ${s.tile}">${icon(s.icon)}</span>
            <div><b class="num">${fmt.rel(a.when)}, ${fmt.time(a.when)}</b><span class="card__meta">${fmt.day(a.when)}, ${s.mins} min</span></div></div>
          ${badge(a.status)}
          ${a.status === 'pending' ? `<p class="appt-hero__note">${manager.name} is assigning a nurse. You will get a notification once it is confirmed.</p>` : ''}
        </div>

        <div class="card"><div class="card__row">${avatar(a.who.split(' ').filter(w => !/^(Dr\.|Sister)$/.test(w)).map(w => w[0]).join('').slice(0, 2), a.type === 'consult' ? 'avatar--peacock' : '')}
          <div style="flex:1"><div class="card__title">${a.who}</div><div class="card__meta">${a.role || 'Partner lab'}</div></div></div>
          <p class="prose" style="margin:12px 0 0">${a.detail}</p></div>

        <div class="card card--flush map-card">
          <div class="map" aria-hidden="true"><svg viewBox="0 0 350 130" preserveAspectRatio="xMidYMid slice"><rect width="350" height="130" fill="#EEEDE6"/><path d="M-10 90 C80 70 120 110 200 80 S320 40 360 55" stroke="#fff" stroke-width="14" fill="none"/><path d="M90 -10 L130 140M250 -10 L220 140" stroke="#fff" stroke-width="9"/><path d="M0 30 H350" stroke="#fff" stroke-width="5"/><rect x="150" y="10" width="50" height="30" rx="4" fill="#DDE7DA"/><rect x="20" y="96" width="60" height="34" rx="4" fill="#DDE7DA"/></svg>
            <span class="map__pin">${icon('pin')}</span></div>
          <div class="row"><span class="tile tile--soft-peacock">${icon(isHome(a.type) ? 'house' : 'pin')}</span><span class="row__body"><span class="row__title">${a.where}</span><span class="row__sub" style="display:block">${isHome(a.type) ? user.address : hospital().area}</span></span></div>
        </div>

        ${a.prep ? `<div class="card card--mist prep"><span class="tile tile--gold">${icon('info')}</span><div><b>Before your visit</b><p>${a.prep}</p></div></div>` : ''}

        ${live ? group([
          row({ ic: 'calendarPlus', tile: 'tile--sky', title: 'Add to calendar', nav: { action: 'cal' } }),
          row({ ic: 'phone', tile: 'tile--leaf', title: `Call ${manager.name.split(' ')[0]}`, sub: 'For questions about this visit', nav: { action: 'call' } }),
        ], { label: 'Options' }) : ''}
        ${a.status === 'done' ? footnote('Notes and any reports from this visit appear in Reports.') : ''}
      `,
      cta: live ? `<div class="btn-row"><button class="btn btn--plain" data-action="cancel">Cancel visit</button><button class="btn" data-sheet="book" data-p='${JSON.stringify({ reschedule: a.id })}'>Reschedule</button></div>` : '',
      on: {
        cal: () => nav.toast('Added to Calendar', 'visits'),
        call: () => nav.toast(`Calling ${manager.name}`, 'phone'),
        cancel: () => nav.sheet('cancelVisit', a.id),
      },
    };
  },

  cancelVisit: id => {
    const a = appointments.find(x => x.id === id);
    return {
      title: '',
      html: `<div class="confirm">
        <span class="tile tile--lg tile--pulse" style="margin:0 auto">${icon('close')}</span>
        <h3>Cancel ${a.title.toLowerCase()}?</h3>
        <p>${fmt.rel(a.when)}, ${fmt.time(a.when)} with ${a.who}. Cancelling more than 4 hours ahead does not use a visit from your plan.</p>
        <button class="btn btn--block btn--danger" data-action="yes">Cancel visit</button>
        <button class="btn btn--block skip" data-close>Keep visit</button>
      </div>`,
      on: {
        yes() {
          a.status = 'cancelled';
          nav.closeSheet();
          setTimeout(() => { nav.pop(); refreshTab('visits'); refreshTab('today'); nav.toast('Visit cancelled'); }, 250);
        },
      },
    };
  },

  /* ---------- Booking wizard ---------- */
  book: p => {
    const res = p && typeof p === 'object' ? appointments.find(a => a.id === p.reschedule) : null;
    draft = res ? { service: res.type, reschedule: res.id } : { service: typeof p === 'string' ? p : null };
    if (draft.service) return screensWhen();
    return {
      title: 'Book a visit',
      left: `<button class="link" data-close>Cancel</button>`, right: '',
      html: `<p class="lead" style="margin-top:4px">What do you need?</p>
        <div class="stack-3">${services.map(s => `<button class="card service-pick press" data-action="pick" data-value="${s.id}">
          <span class="tile tile--lg ${s.tile}">${icon(s.icon)}</span><span><b>${s.name}</b><small>${s.sub}, about ${s.mins >= 60 ? s.mins / 60 + ' hr' : s.mins + ' min'}</small></span>${icon('chevR', 'row__chev')}</button>`).join('')}</div>`,
      on: { pick(btn) { draft.service = btn.dataset.value; nav.sheetStep('bookWhen'); } },
    };
  },

  bookWhen: () => screensWhen(),

  bookReview: () => {
    const s = svc(draft.service), when = draft.date;
    const [h, m] = draft.slot.split(':').map(Number);
    when.setHours(h, m);
    const left = membership.used.find(u => u.label.startsWith(s.id === 'consult' ? 'Doctor' : s.id === 'home' ? 'Home' : 'Lab'));
    return {
      title: 'Review', left: `<button class="link" data-step="bookWhen" data-dir="back">Back</button>`, right: '',
      html: `<div class="card review-card">
          <div class="card__row"><span class="tile tile--lg ${s.tile}">${icon(s.icon)}</span><div><b>${s.name}</b><span class="card__meta" style="display:block">${s.sub}</span></div></div>
          <hr class="hr"><dl class="kv">
            <dt>Date</dt><dd>${fmt.day(when)}</dd><dt>Time</dt><dd>${fmt.time(when)}</dd>
            <dt>Where</dt><dd>${isHome(s.id) ? 'Home, Sector 54' : hospital().name}</dd>
            <dt>Patient</dt><dd>${user.name}</dd></dl>
        </div>
        <div class="card card--mist covered"><img src="assets/emblem.png" alt=""><div><b>Covered by your ${membership.plan} plan</b><p>${left ? `${left.of - left.used} of ${left.of} ${left.label.toLowerCase()} left this year.` : 'Included in your plan.'}</p></div></div>
        <label class="field" style="margin-top:16px"><span class="field__label">Notes for your care team (optional)</span>
          <textarea class="input" placeholder="For example: symptoms, or a gate code for the nurse"></textarea></label>
        <button class="btn btn--block" style="margin-top:20px" data-action="confirm"><span>${draft.reschedule ? 'Confirm new time' : 'Request visit'}</span></button>
        <p class="group__foot" style="text-align:center">${manager.name} confirms within 2 hours. Free cancellation up to 4 hours before.</p>`,
      on: {
        async confirm(btn) {
          await working(btn, 1200);
          if (draft.reschedule) {
            const a = appointments.find(x => x.id === draft.reschedule);
            a.when = new Date(when); a.status = 'pending';
          } else {
            appointments.push({ id: 'n' + Date.now(), type: s.id, title: s.name, who: s.id === 'lab' ? 'Shri Partner Lab' : 'Care team', role: `${manager.name.split(' ')[0]} will assign a ${s.id === 'home' ? 'nurse' : 'doctor'}`, detail: 'Requested from the app', when: new Date(when), where: isHome(s.id) ? 'Home, Sector 54' : hospital().name, status: 'pending' });
          }
          nav.sheetStep('bookDone');
        },
      },
    };
  },

  bookDone: () => ({
    title: '', left: '', right: '',
    html: `<div class="done">
      <div class="success-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></div>
      <h3 class="serif">${draft.reschedule ? 'New time requested' : 'Visit requested'}</h3>
      <p>${fmt.day(draft.date)}, ${fmt.time(draft.date)}. ${manager.name} will confirm shortly and you will get a notification.</p>
      <button class="btn btn--block" data-action="finish">Done</button>
    </div>`,
    on: {
      finish() {
        nav.closeSheet(true);
        refreshTab('visits'); refreshTab('today');
        if (draft.reschedule && nav.depth > 1) { nav.pop(); }
        setTimeout(() => nav.banner({ title: 'Visit confirmed', body: `${svc(draft.service).name} on ${fmt.day(draft.date)} is confirmed.` }), 3500);
      },
    },
  }),
});

function screensWhen() {
  const s = svc(draft.service);
  draft.date ??= at(1); draft.slot = null;
  const days = Array.from({ length: 14 }, (_, i) => at(i + 1));
  return {
    title: draft.reschedule ? 'Reschedule' : s.name,
    left: draft.reschedule ? `<button class="link" data-close>Cancel</button>` : `<button class="link" data-step="book" data-dir="back">Back</button>`, right: '',
    html: `<div class="group__label" style="margin-top:6px">Choose a day</div>
      <div class="cal-strip cal-strip--pick" role="listbox">${days.map((d, i) => `<button class="cal-strip__day ${i === 0 ? 'is-selected' : ''}" data-action="day" data-i="${i}" role="option"><small>${d.toLocaleDateString('en-IN', { weekday: 'short' })}</small><b class="num">${d.getDate()}</b><em>${d.toLocaleDateString('en-IN', { month: 'short' })}</em></button>`).join('')}</div>
      ${Object.entries(SLOTS).map(([part, times]) => `<div class="group__label">${part}</div>
        <div class="slots">${times.map(t => `<button class="slot" data-action="slot" data-value="${to24(t, part)}" ${taken.has(t) ? 'disabled aria-label="' + t + ' unavailable"' : ''}>${t} ${part === 'Morning' ? 'AM' : 'PM'}</button>`).join('')}</div>`).join('')}
      <button class="btn btn--block" style="margin-top:24px" data-action="next" disabled><span>Continue</span></button>`,
    on: {
      day(btn, _, el) {
        el.querySelectorAll('.cal-strip__day').forEach(b => b.classList.toggle('is-selected', b === btn));
        draft.date = days[+btn.dataset.i];
        btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      },
      slot(btn, _, el) {
        el.querySelectorAll('.slot').forEach(b => b.classList.toggle('is-selected', b === btn));
        draft.slot = btn.dataset.value;
        el.querySelector('[data-action="next"]').disabled = false;
      },
      next: () => nav.sheetStep('bookReview'),
    },
  };
}

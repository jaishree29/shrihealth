// App shell (tab bar) and the Today tab.
import { register, nav, tabs, selectTab } from '../nav.js';
import { icon } from '../icons.js';
import { section, moreLink, badge, avatar, footnote, navIcon, link, appLogo } from '../ui.js';
import { ring, spark } from '../charts.js';
import { user, vitals, alerts, appointments, reports, manager, membership, fmt, services, hospital } from '../data.js';

const TABS = [['today', 'Today'], ['health', 'Health'], ['reports', 'Reports'], ['visits', 'Visits']];

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

const todayKey = () => 'shri-checkin-' + new Date().toDateString();
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};

/** Time-aware "For you" cards: the first card changes with the time of day. */
function forYou(next) {
  const hr = new Date().getHours();
  const left = Math.max(0, vitals.steps.goal - vitals.steps.now);
  const pct = Math.round((vitals.steps.now / vitals.steps.goal) * 100);
  const cards = {
    fast: next?.prep && `<article class="fy fy--dark">
        <span class="fy__kicker">${icon('sleep')}${fmt.rel(next.when)}, ${fmt.time(next.when)}</span>
        <h3>Start fasting at 9:30 PM</h3>
        <p>For your home blood test. Water is fine.</p>
        <button class="fy__btn" data-action="remind">${icon('bell')}<span>Remind me</span></button>
      </article>`,
    heart: `<article class="fy fy--light">
        <span class="fy__kicker c-pulse">${icon('heart')}Heart</span>
        <h3>Resting heart rate is higher</h3>
        <p>About 92 bpm for 20 minutes this afternoon. ${manager.name.split(' ')[0]} will call you today.</p>
        <button class="fy__btn fy__btn--soft" ${link({ go: 'metric', p: 'heart' })}><span>See trend</span>${icon('chevR')}</button>
      </article>`,
    steps: `<article class="fy fy--gold">
        <span class="fy__kicker">${icon('steps')}Activity</span>
        <div class="fy__split"><div><h3>${fmt.n(left)} steps to go</h3><p>A 20-minute walk after dinner will get you there.</p></div>
          <div class="fy__ring">${ring({ value: vitals.steps.now, goal: vitals.steps.goal, size: 64, stroke: 7, color: 'var(--gold-700)', track: 'rgba(138,100,36,.15)' })}<b class="num">${pct}%</b></div></div>
        <button class="fy__btn fy__btn--soft" data-action="walk"><span>Start a walk</span>${icon('chevR')}</button>
      </article>`,
    sleep: `<article class="fy fy--violet">
        <span class="fy__kicker">${icon('sleep')}Last night</span>
        <h3>You slept ${vitals.sleep.label.replace(' min', 'm').replace(' hr', 'h')}</h3>
        <p>1h 18m of deep sleep, a little more than your weekly average.</p>
        <button class="fy__btn fy__btn--soft" ${link({ go: 'metric', p: 'sleep' })}><span>See sleep</span>${icon('chevR')}</button>
      </article>`,
  };
  const order = hr < 12 ? ['sleep', 'heart', 'steps'] : hr < 17 ? ['steps', 'heart', 'fast'] : ['fast', 'heart', 'steps'];
  const list = order.map(k => cards[k]).filter(Boolean);
  return `<div class="fy-rail hscroll" data-fy aria-label="For you today">${list.join('')}</div>
    <div class="dots fy-dots" aria-hidden="true">${list.map((_, i) => `<i class="${i ? '' : 'is-on'}"></i>`).join('')}</div>`;
}

const MOODS = [['good', 'Good', 'faceGood'], ['okay', 'Okay', 'faceOk'], ['low', 'Not well', 'faceLow']];
function checkin() {
  const done = store.get(todayKey());
  if (done) return checkinReply(done);
  return `<div class="checkin" data-checkin>
    <b>How are you feeling today?</b>
    <div class="checkin__opts" role="group" aria-label="How are you feeling">${MOODS.map(([id, label, ic]) => `<button class="checkin__opt press" data-action="mood" data-value="${id}">${icon(ic)}<span>${label}</span></button>`).join('')}</div>
  </div>`;
}
function checkinReply(mood) {
  const first = manager.name.split(' ')[0];
  const copy = {
    good: ['Glad to hear it', 'Logged for today. Your Health Manager sees your check-ins.'],
    okay: ['Thanks for telling us', `Logged for today. If anything changes, ${first} is a tap away.`],
    low: ['Sorry you are not feeling well', `${first} can call you to talk it through.`],
  }[mood];
  return `<div class="checkin checkin--done" data-checkin>
    <span class="checkin__icon checkin__icon--${mood}">${icon(MOODS.find(m => m[0] === mood)[2])}</span>
    <div class="checkin__text"><b>${copy[0]}</b><span>${copy[1]}</span></div>
    ${mood === 'low' ? `<button class="btn btn--sm" data-sheet="callback"><span>Request a call</span></button>` : ''}
  </div>`;
}

function summary() {
  const t = (go, tone, ic, label, value, unit, visual) => `<button class="sum press" ${link({ go: 'metric', p: go })}>
    <span class="sum__label ${tone}">${icon(ic)}${label}</span>
    <span class="sum__row"><span class="sum__value num">${value}<small>${unit}</small></span>${visual}</span>
  </button>`;
  return `<div class="sum-grid">
    ${t('steps', 'c-gold', 'steps', 'Steps', fmt.n(vitals.steps.now), '', `<span class="sum__ring">${ring({ value: vitals.steps.now, goal: vitals.steps.goal, size: 34, stroke: 5, color: 'var(--gold-500)', track: 'var(--gold-100)' })}</span>`)}
    ${t('heart', 'c-pulse', 'heart', 'Heart rate', vitals.heart.now, 'bpm', `<span class="sum__spark c-pulse">${spark(vitals.heart.day.slice(6, 18), 'var(--pulse)')}</span>`)}
    ${t('sleep', 'c-violet', 'sleep', 'Sleep', '7<small>h</small> 12', 'm', `<span class="sum__bars">${vitals.sleep.week.map(v => `<i style="--h:${(v / 9) * 100}%"></i>`).join('')}</span>`)}
    ${t('spo2', 'c-sky', 'spo2', 'Blood oxygen', vitals.spo2.now, '%', `<span class="sum__note">Normal</span>`)}
  </div>`;
}

const until = d => {
  const mins = Math.round((d - Date.now()) / 6e4);
  if (mins < 60) return `in ${mins} min`;
  const h = Math.round(mins / 60);
  return h < 24 ? `in ${h} hr` : `in ${Math.round(h / 24)} days`;
};

register({
  tabs: () => ({
    bare: true,
    html: `<div class="tabs">
      ${TABS.map(([id]) => `<div class="tabpanel" data-panel="${id}" hidden></div>`).join('')}
      <nav class="tabbar" role="tablist">${TABS.map(([id, label]) => `<button class="tabbar__item" role="tab" data-tab="${id}">${icon(id)}<span>${label}</span></button>`).join('')}</nav>
    </div>`,
    mount(el) {
      tabs.el = el; tabs.active = null;
      selectTab('today');
      setTimeout(() => nav.banner({ title: 'Lipid profile is ready', body: 'Your report from the lab is in. Tap to view.', go: ['report', 'lipid'] }), 6000);
    },
  }),

  today: () => {
    const next = appointments.filter(a => a.when > new Date() && a.status !== 'cancelled' && a.status !== 'done').sort((a, b) => a.when - b.when)[0];
    const latest = reports.find(r => r.new);
    const alert = alerts[0];
    const h = hospital();
    return {
      title: '', navTitle: 'Today', backAs: 'Today', pageClass: 'page--today',
      left: appLogo(),
      right: `${navIcon('bell', { go: 'notifications' }, 'Notifications', true)}<button class="nav-avatar" data-go="profile" aria-label="Profile">${avatar(user.initials, 'avatar--sm')}</button>`,
      html: `
        <header class="today-head">
          <p class="today-head__date">${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 class="today-head__hello">${greeting()}, ${user.first}</h1>
          <button class="today-head__hosp" data-sheet="hospitalInfo">${icon('pin')}<span>${h.name}</span>${icon('chevD')}</button>
        </header>

        ${forYou(next)}

        ${checkin()}

        ${section('Summary', `<span class="sync-note"><i></i>${vitals.synced}</span>`)}
        ${summary()}

        ${section('Up next', moreLink('All visits', {}).replace('<button', '<button data-tab="visits"'))}
        ${next ? `<div class="card upnext">
          <button class="upnext__main" ${link({ go: 'appointment', p: next.id })}>
            <span class="upnext__when"><b class="num">${fmt.time(next.when)}</b><small>${fmt.rel(next.when)}</small></span>
            <span class="upnext__body"><b>${next.title}</b><span>${next.who}. ${next.where}.</span></span>
            <span class="upnext__count">${until(next.when)}</span>
          </button>
          ${next.prep ? `<p class="upnext__prep">${icon('info')}${next.prep}</p>` : ''}
        </div>` : `<div class="card empty">No visits planned.</div>`}

        <div class="actions" role="group" aria-label="Quick actions">
          <button class="action press" data-sheet="book">${icon('calendarPlus')}<span>Book a visit</span></button>
          <button class="action press" data-tab="reports">${icon('reports')}<span>Reports</span></button>
          <button class="action press" data-sheet="callback">${icon('phone')}<span>Call ${manager.name.split(' ')[0]}</span></button>
        </div>

        ${latest ? `${section('New report')}
        <button class="card report-card press" ${link({ go: 'report', p: latest.id })}>
          <span class="tile tile--lg tile--soft-peacock">${icon('reports')}</span>
          <span class="report-card__body"><b>${latest.name}</b><span class="card__meta">${latest.lab}</span><span class="report-card__sum c-saffron">${latest.summary}</span></span>
          ${badge('ready', 'New')}
        </button>` : ''}

        ${section('Your care team')}
        <div class="card manager">
          <div class="card__row">${avatar(manager.initials, 'avatar--peacock avatar--online')}
            <div style="flex:1;min-width:0"><div class="card__title">${manager.name}</div><div class="card__meta">Health Manager at ${h.short}. Available now.</div></div>
          </div>
          <div class="btn-row" style="margin-top:14px">
            <button class="btn btn--tonal btn--sm" data-action="call">${icon('phone')}<span>Call</span></button>
            <button class="btn btn--tonal btn--sm" data-sheet="callback">${icon('message')}<span>Request a call</span></button>
          </div>
        </div>

        <button class="member-strip press" ${link({ go: 'membership' })}>
          <img src="assets/emblem.png" alt="">
          <div><b>Shri ${membership.plan} member</b><span>Renews ${fmt.date(membership.renews)}</span></div>
          ${icon('chevR', 'row__chev')}
        </button>

        ${footnote('Watch readings are for information only. They do not replace a medical examination or emergency care. In an emergency, call 112.')}
      `,
      mount(el) {
        const rail = el.querySelector('[data-fy]'), dots = el.querySelectorAll('.fy-dots i');
        rail?.addEventListener('scroll', () => {
          const i = Math.round(rail.scrollLeft / (rail.firstElementChild.offsetWidth + 12));
          dots.forEach((d, j) => d.classList.toggle('is-on', i === j));
        }, { passive: true });
      },
      on: {
        call: () => nav.toast(`Calling ${manager.name}`, 'phone'),
        remind(btn) { btn.classList.add('is-set'); btn.querySelector('span').textContent = 'Reminder set for 9:15 PM'; btn.querySelector('svg').outerHTML = icon('check'); nav.toast('We will remind you at 9:15 PM', 'bell'); },
        walk: () => nav.toast('Walk started. Your watch is tracking it.', 'steps'),
        mood(btn, _, el) {
          store.set(todayKey(), btn.dataset.value);
          const box = el.querySelector('[data-checkin]');
          box.outerHTML = checkinReply(btn.dataset.value);
          el.querySelector('[data-checkin]').animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.34,1.36,.64,1)' });
        },
      },
    };
  },

  hospitalInfo: () => {
    const h = hospital();
    return {
      title: 'Your hospital',
      html: `<div class="hosp-hero">
          <span class="hosp-hero__mark">${icon('house')}</span>
          <h3 class="serif">${h.name}</h3>
          <p>${h.area}</p>
          <div class="hosp-tags">${h.tags.map(t => `<span>${t}</span>`).join('')}</div>
        </div>
        <div class="group group--plain">
          <div class="row"><span class="row__body"><span class="row__title">Reception</span></span><span class="row__value num">${h.phone}</span></div>
          <div class="row"><span class="row__body"><span class="row__title">Doctors on Shri</span></span><span class="row__value num">${h.doctors}</span></div>
          <div class="row"><span class="row__body"><span class="row__title">Partner since</span></span><span class="row__value">${h.since}</span></div>
        </div>
        <p class="group__foot">Consultations, check-ups and lab tests are booked at this hospital. To change your hospital, ask ${manager.name.split(' ')[0]}; your records move with you.</p>
        <button class="btn btn--block btn--tonal" style="margin-top:18px" data-action="change">Request a change of hospital</button>`,
      on: { change() { nav.closeSheet(); nav.toast('Request sent to your Health Manager'); } },
    };
  },

  callback: () => ({
    title: 'Request a call',
    html: `<p class="lead" style="margin-top:4px">${manager.name} will call you at ${user.phone}.</p>
      <div class="group__label">What is it about?</div>
      <div class="chips chips--wrap">${['A new symptom', 'My report', 'Book a visit', 'Medication', 'Membership', 'Something else'].map((t, i) => `<button class="chip ${i === 1 ? 'is-active' : ''}" data-action="pick">${t}</button>`).join('')}</div>
      <div class="group__label">When should ${manager.name.split(' ')[0]} call?</div>
      <div class="chips chips--wrap">${['Within 30 min', 'This evening', 'Tomorrow morning'].map((t, i) => `<button class="chip ${i === 0 ? 'is-active' : ''}" data-action="pick">${t}</button>`).join('')}</div>
      <div style="margin-top:24px"><button class="btn btn--block" data-action="send"><span>Request call</span></button></div>`,
    on: {
      pick(btn) { btn.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('is-active', c === btn)); },
      send() { nav.closeSheet(); nav.toast('Call requested'); },
    },
  }),
});

export function visitCard(a) {
  const s = services.find(x => x.id === a.type);
  return `<button class="card visit-card press" ${link({ go: 'appointment', p: a.id })}>
    <div class="visit-card__date"><small>${a.when.toLocaleDateString('en-IN', { month: 'short' })}</small><b class="num">${a.when.getDate()}</b></div>
    <div class="visit-card__body">
      <div class="visit-card__top">${badge(a.status)}</div>
      <b>${a.title}</b>
      <span class="card__meta">${a.who}${a.role ? ', ' + a.role : ''}</span>
      <span class="visit-card__meta">${icon('clock')}${fmt.rel(a.when)}, ${fmt.time(a.when)} <span class="sep"></span> ${icon(s?.icon || 'pin')}${a.type === 'consult' || a.type === 'checkup' ? hospital().short : 'At home'}</span>
    </div>
  </button>`;
}

// First-run flow: splash → welcome → phone sign-in → OTP → connect watch → app.
import { register, nav } from '../nav.js';
import { icon } from '../icons.js';
import { button, toggle, working } from '../ui.js';
import { user, vitals, hospitals, prefs } from '../data.js';

let phone = '';

register({
  splash: () => ({
    bare: true, statusLight: true,
    html: `<div class="splash">
      <div class="splash__glow"></div>
      <img class="splash__mark" src="assets/emblem.png" alt="">
      <div class="splash__name serif">Shri Healthcare</div>
      <div class="splash__tag">Your Health, Our Priority.</div>
    </div>`,
    mount: () => setTimeout(() => nav.root('welcome'), 2600),
  }),

  welcome: () => ({
    bare: true,
    html: `<div class="welcome">
      <div class="welcome__slides hscroll" data-slides>
        ${[
          ['emblem', 'Care that knows you', 'One membership for your check-ups, reports and a Health Manager who looks after the details.'],
          ['rings', 'Your watch, read with care', 'Steps, heart rate and sleep from your smartwatch, with alerts reviewed by your Health Manager.'],
          ['visit', 'Visits that come to you', 'Book a doctor, a nurse at home or a lab test, and see every report the moment it is ready.'],
        ].map(([art, h, p]) => `<section class="slide">
            <div class="slide__art slide__art--${art}">${art === 'emblem' ? '<img src="assets/emblem.png" alt="">' : art === 'rings' ? ringsArt() : visitArt()}</div>
            <h1 class="serif">${h}</h1><p>${p}</p>
          </section>`).join('')}
      </div>
      <div class="dots" aria-hidden="true"><i class="is-on"></i><i></i><i></i></div>
      <div class="welcome__cta">
        ${button('Continue with mobile number', { cls: 'btn--block', nav: { go: 'login' } })}
        <p class="legal">By continuing you agree to the <u>Terms</u> and <u>Privacy Policy</u>.</p>
      </div>
    </div>`,
    mount(el) {
      const sc = el.querySelector('[data-slides]'), dots = el.querySelectorAll('.dots i');
      sc.addEventListener('scroll', () => {
        const i = Math.round(sc.scrollLeft / sc.clientWidth);
        dots.forEach((d, j) => d.classList.toggle('is-on', i === j));
      }, { passive: true });
    },
  }),

  login: () => ({
    title: 'Sign in', navTitle: 'Sign in',
    html: `<p class="lead">Enter the mobile number linked to your Shri membership. We will send a 6-digit code.</p>
      <label class="field"><span class="field__label">Mobile number</span>
        <div class="phone-input"><span class="phone-input__cc">🇮🇳 +91</span>
        <input inputmode="numeric" autocomplete="tel-national" maxlength="11" placeholder="98110 42736" data-phone aria-label="Mobile number"></div>
      </label>
      <p class="hint">Not a member yet? Your Health Manager can register you, or you can choose a plan after signing in.</p>`,
    cta: button('Send code', { cls: 'btn--block', disabled: true }).replace('<button', '<button data-action="send"'),
    mount(el) {
      const input = el.querySelector('[data-phone]'), btn = el.querySelector('[data-action="send"]');
      input.addEventListener('input', () => {
        const d = input.value.replace(/\D/g, '').slice(0, 10);
        input.value = d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d;
        btn.disabled = d.length !== 10;
        phone = d;
      });
      input.addEventListener('keydown', e => e.key === 'Enter' && !btn.disabled && btn.click());
      setTimeout(() => input.focus({ preventScroll: true }), 600);
    },
    on: { async send(btn) { await working(btn, 900); nav.push('otp'); } },
  }),

  otp: () => ({
    title: 'Enter code', backLabel: 'Sign in',
    html: `<p class="lead">Sent to +91 ${phone.slice(0, 5) || '98110'} ${phone.slice(5) || '42736'}. It may take a few seconds.</p>
      <div class="otp" role="group" aria-label="6-digit code">${Array.from({ length: 6 }, (_, i) => `<input inputmode="numeric" maxlength="1" aria-label="Digit ${i + 1}" ${i === 0 ? 'autocomplete="one-time-code"' : ''}>`).join('')}</div>
      <p class="hint" data-timer>Resend code in 0:30</p>
      <div class="demo-hint">${icon('sparkle')}<span>Demo: type any 6 digits, or <button class="link" data-action="autofill">fill the code</button></span></div>`,
    mount(el) {
      const boxes = [...el.querySelectorAll('.otp input')];
      const check = () => {
        const code = boxes.map(b => b.value).join('');
        boxes.forEach(b => b.classList.toggle('is-filled', !!b.value));
        if (code.length === 6) verify(el);
      };
      boxes.forEach((b, i) => {
        b.addEventListener('input', () => { b.value = b.value.replace(/\D/g, '').slice(-1); if (b.value && boxes[i + 1]) boxes[i + 1].focus(); check(); });
        b.addEventListener('keydown', e => { if (e.key === 'Backspace' && !b.value && boxes[i - 1]) boxes[i - 1].focus(); });
        b.addEventListener('paste', e => { e.preventDefault(); const d = (e.clipboardData.getData('text').match(/\d/g) || []).slice(0, 6); d.forEach((v, j) => boxes[j] && (boxes[j].value = v)); check(); });
      });
      setTimeout(() => boxes[0].focus({ preventScroll: true }), 600);
      let s = 30; const t = el.querySelector('[data-timer]');
      const iv = setInterval(() => { s--; if (!t.isConnected) return clearInterval(iv); t.innerHTML = s > 0 ? `Resend code in 0:${String(s).padStart(2, '0')}` : `<button class="link" data-action="resend">Resend code</button>`; if (s <= 0) clearInterval(iv); }, 1000);
    },
    on: {
      autofill(_, __, el) {
        const boxes = [...el.querySelectorAll('.otp input')];
        '482916'.split('').forEach((d, i) => setTimeout(() => { boxes[i].value = d; boxes[i].classList.add('is-filled'); boxes[i].focus({ preventScroll: true }); if (i === 5) verify(el); }, i * 90));
      },
      resend: () => nav.toast('New code sent'),
    },
  }),

  chooseHospital: () => ({
    title: 'Choose your hospital', eyebrow: 'Step 1 of 2',
    html: `<p class="lead">Your consultations, check-ups and tests will be arranged here. You can change it later through your Health Manager.</p>
      <label class="search">${icon('search')}<input type="search" placeholder="Search hospital, area or speciality" data-hq aria-label="Search hospitals"></label>
      <div class="hosp-pick" role="radiogroup" aria-label="Partner hospitals" data-hlist>${hospitalCards('')}</div>`,
    cta: `<button class="btn btn--block" data-action="next"><span>Continue with <span data-hname>${hospitals.find(h => h.id === prefs.hospital)?.short || 'Lotus Heart'}</span></span></button>`,
    mount(el) {
      const q = el.querySelector('[data-hq]'), list = el.querySelector('[data-hlist]');
      q.addEventListener('input', () => { list.innerHTML = hospitalCards(q.value); });
    },
    on: {
      pick(btn, _, el) {
        prefs.hospital = btn.dataset.value;
        el.querySelectorAll('.hosp-card').forEach(c => c.setAttribute('aria-checked', c === btn));
        el.querySelector('[data-hname]').textContent = hospitals.find(h => h.id === btn.dataset.value).short;
      },
      next: () => nav.root('connect'),
    },
  }),

  connect: () => ({
    title: 'Connect your watch', eyebrow: 'Step 2 of 2',
    html: `<div class="connect-art">${ringsArt()}<div class="connect-art__watch">${icon('watch')}</div></div>
      <p class="lead">Shri reads your watch data through Apple Health. It works with Apple Watch, Fitbit, Samsung, Noise, boAt and other watches that sync with it.</p>
      <div class="group__label">Data Shri will read</div>
      <div class="group">
        ${[['steps', 'Steps', 'tile--gold'], ['heart', 'Heart rate', 'tile--pulse'], ['sleep', 'Sleep', 'tile--violet'], ['flame', 'Active minutes', 'tile--saffron']]
          .map(([ic, t, tile]) => `<div class="row"><span class="tile ${tile}">${icon(ic)}</span><span class="row__body"><span class="row__title">${t}</span></span>${toggle(ic, true, 'noop', t)}</div>`).join('')}
      </div>
      <p class="group__foot">You can change this any time in Profile, under Privacy and consent. Shri never writes data to your watch.</p>`,
    cta: `${button('Connect Apple Health', { cls: 'btn--block', ic: 'heart' }).replace('<button', '<button data-action="allow"')}
      <button class="btn btn--block skip" data-action="skip">Not now</button>`,
    on: {
      async allow(btn) {
        nav.sheet('healthPermission');
      },
      skip: () => enterApp(false),
    },
  }),

  healthPermission: () => ({
    title: 'Health Access', left: `<button class="link" data-close>Cancel</button>`, right: `<button class="link" data-action="ok"><b>Allow</b></button>`,
    html: `<div class="perm">
      <div class="perm__icons"><span class="perm__app"><img src="assets/emblem.png" alt=""></span><span class="perm__plus">${icon('sync')}</span><span class="perm__health">${icon('heart')}</span></div>
      <h3>"Shri Health" would like to read your health data</h3>
      <p>Your data is used to show your dashboard and to alert your Health Manager when a reading needs attention.</p>
    </div>
    <div class="group">
      <div class="row"><span class="row__body"><span class="row__title">Turn on all</span></span>${toggle('all', true, 'noop', 'Turn on all')}</div>
    </div>
    <div class="group__label">Allow "Shri Health" to read</div>
    <div class="group group--plain">
      ${['Active energy', 'Heart rate', 'Resting heart rate', 'Blood oxygen', 'Sleep', 'Steps'].map(t => `<div class="row"><span class="row__body"><span class="row__title">${t}</span></span>${toggle(t, true, 'noop', t)}</div>`).join('')}
    </div>`,
    on: {
      async ok() {
        await nav.closeSheet();
        const cta = document.querySelector('.page:last-child [data-action="allow"]');
        if (cta) await working(cta, 1400);
        enterApp(true);
      },
    },
  }),
});

async function verify(el) {
  const boxes = [...el.querySelectorAll('.otp input')];
  boxes.forEach(b => (b.disabled = true));
  el.querySelector('.otp').classList.add('is-verifying');
  await new Promise(r => setTimeout(r, 900));
  nav.root('chooseHospital');
}

function enterApp(connected) {
  nav.root('tabs');
  if (connected) setTimeout(() => nav.toast(`Apple Health connected. ${vitals.synced}.`, 'sync'), 700);
}

function ringsArt() {
  return `<svg viewBox="0 0 160 160" class="art-rings" aria-hidden="true">
    ${[[70, 'var(--gold-500)', .78], [54, 'var(--peacock-500)', .84], [38, 'var(--saffron)', .62]].map(([r, c, p]) => {
      const len = 2 * Math.PI * r;
      return `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${c}" stroke-opacity=".14" stroke-width="13"/>
        <circle cx="80" cy="80" r="${r}" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${len}" transform="rotate(-90 80 80)" style="--to:${len * (1 - p)};animation:ring-in 1.6s var(--ease-out) .3s forwards"/>`;
    }).join('')}
  </svg>`;
}

function visitArt() {
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return `<div class="art-cal">
    <div class="art-cal__head"><b class="serif">December</b>${icon('visits')}</div>
    <div class="art-cal__grid">${days.map(d => `<span class="d">${d}</span>`).join('')}${Array.from({ length: 21 }, (_, i) => `<span class="${i === 9 ? 'on' : i === 13 || i === 4 ? 'dot' : ''}">${i + 7}</span>`).join('')}</div>
    <div class="art-cal__card"><span class="tile tile--soft">${icon('house')}</span><div><b>Nurse home visit</b><small>Tomorrow, 6:00 PM</small></div></div>
  </div>`;
}

function hospitalCards(query) {
  const q = query.trim().toLowerCase();
  const list = hospitals.filter(h => !q || `${h.name} ${h.area} ${h.tags.join(' ')}`.toLowerCase().includes(q));
  if (!list.length) return `<div class="empty"><b>No partner hospital matches "${query}"</b>Try an area such as Gurugram or a speciality such as cardiology.</div>`;
  return list.map(h => `<button class="hosp-card press" role="radio" aria-checked="${h.id === prefs.hospital}" data-action="pick" data-value="${h.id}">
    <span class="hosp-card__mark">${h.short.slice(0, 1)}</span>
    <span class="hosp-card__body"><b>${h.name}</b><small>${h.area}, ${h.km} km away</small>
      <span class="hosp-tags">${h.tags.map(t => `<span>${t}</span>`).join('')}</span></span>
    <span class="radio" aria-hidden="true"></span>
  </button>`).join('');
}

// Profile tab and everything under it: personal details, medical history, devices,
// emergency contact, notifications, privacy & consent, membership, plans and checkout.
import { register, nav, refresh, refreshTab } from '../nav.js';
import { icon } from '../icons.js';
import { group, row, avatar, badge, toggle, footnote, link, working, section } from '../ui.js';
import { fontPicker, wireFontButtons, FONTS, currentFont } from '../fonts.js';
import { hospital } from '../data.js';
import { user, manager, membership, plans, history, consents, notifications, devices, vitals, fmt } from '../data.js';

const pendingChanges = [];
let selectedPlan = null;

const memberCard = () => `<div class="member-card" role="img" aria-label="Shri ${membership.plan} membership card">
  <img class="member-card__mark" src="assets/emblem.png" alt="">
  <div class="member-card__top"><span class="serif">Shri Healthcare</span><span class="member-card__tier">${membership.plan}</span></div>
  <div class="member-card__name">${user.name}</div>
  <div class="member-card__foot"><div><small>Member ID</small><b class="num">${membership.id}</b></div><div><small>Valid till</small><b class="num">${fmt.date(membership.renews)}</b></div></div>
</div>`;

register({
  profile: () => ({
    title: 'Profile', backAs: 'Profile',
    html: `
      <button class="card profile-head press" ${link({ go: 'personal' })}>
        ${avatar(user.initials, 'avatar--lg')}
        <div><b class="serif">${user.name}</b><span class="card__meta">${user.age} years, blood group ${user.blood}</span></div>
        ${icon('chevR', 'row__chev')}
      </button>
      <button class="press member-wrap" ${link({ go: 'membership' })}>${memberCard()}</button>

      ${group([
        row({ ic: 'history', tile: 'tile--pulse', title: 'Medical history', sub: pendingChanges.length ? `${pendingChanges.length} change awaiting review` : 'Conditions, medicines, allergies', nav: { go: 'history' } }),
        row({ ic: 'house', tile: 'tile--sky', title: 'Partner hospital', sub: hospital().name, nav: { sheet: 'hospitalInfo' } }),
        row({ ic: 'watch', tile: 'tile--ink', title: 'Connected devices', value: devices.source, nav: { go: 'devices' } }),
        row({ ic: 'contact', tile: 'tile--saffron', title: 'Emergency contact', value: user.emergency.name.split(' ')[0], nav: { go: 'emergency' } }),
      ], { label: 'Health' })}

      ${group([
        row({ ic: 'profile', tile: '', title: 'Personal details', nav: { go: 'personal' } }),
        row({ ic: 'bell', tile: 'tile--pulse', title: 'Notifications', nav: { go: 'notifications' } }),
        row({ ic: 'shield', tile: 'tile--leaf', title: 'Privacy and consent', nav: { go: 'privacy' } }),
        row({ ic: 'crown', tile: 'tile--gold', title: 'Membership', value: membership.plan, nav: { go: 'membership' } }),
        row({ ic: 'sparkle', tile: 'tile--violet', title: 'Appearance', value: FONTS.find(f => f.id === currentFont()).name.split(' +')[0], nav: { sheet: 'appearance' } }),
      ], { label: 'Account' })}

      ${group([
        row({ ic: 'phone', tile: 'tile--leaf', title: `Call ${manager.name}`, sub: manager.hours, nav: { action: 'call' } }),
        row({ ic: 'help', tile: 'tile--sky', title: 'Help and FAQs', nav: { go: 'help' } }),
      ], { label: 'Support' })}

      <div class="group" style="margin-top:24px">${row({ title: 'Sign out', danger: true, nav: { action: 'signout' }, chevron: false })}</div>
      <p class="version">Shri Health 1.0 (prototype)</p>
    `,
    on: {
      call: () => nav.toast(`Calling ${manager.name}`, 'phone'),
      signout: () => nav.sheet('signout'),
    },
  }),

  appearance: () => ({
    title: 'Appearance',
    html: `<div class="group__label" style="margin-top:4px">Font</div>
      ${fontPicker()}
      <div class="font-sample">
        <h1 class="large-title">Good evening, ${user.first}</h1>
        <p>Your lipid profile is ready. 1 value is slightly high; Dr. Menon will go through it with you.</p>
        <div class="metric__value num">7,842<small>steps</small></div>
      </div>
      <p class="group__foot">The whole app updates as you choose. This setting is for the demo only.</p>`,
    mount: el => wireFontButtons(el),
    onClose: () => refreshTab('profile'),
  }),

  signout: () => ({
    title: '',
    html: `<div class="confirm"><h3>Sign out of Shri Health?</h3><p>Your data stays safe. You will need a code sent to ${user.phone} to sign in again.</p>
      <button class="btn btn--block btn--danger" data-action="yes">Sign out</button><button class="btn btn--block skip" data-close>Cancel</button></div>`,
    on: { yes() { nav.closeSheet(); setTimeout(() => nav.root('welcome'), 300); } },
  }),

  personal: () => ({
    title: 'Personal details', backLabel: 'Profile',
    right: `<button class="link" data-sheet="editPersonal">Edit</button>`,
    html: `
      <div class="center-head">${avatar(user.initials, 'avatar--lg')}<b class="serif">${user.name}</b><span class="cap">Member since ${fmt.date(membership.since)}</span></div>
      ${group([
        row({ title: 'Date of birth', value: user.dob }), row({ title: 'Sex', value: user.sex }),
        row({ title: 'Blood group', value: user.blood }), row({ title: 'Height', value: user.height }), row({ title: 'Weight', value: user.weight }),
      ], { label: 'About you', plain: true })}
      ${group([
        row({ title: 'Mobile', value: user.phone }), row({ title: 'Email', value: user.email }),
        row({ title: 'Address', sub: user.address }),
      ], { label: 'Contact', plain: true, foot: 'Your mobile number is used to sign in. To change it, contact your Health Manager.' })}
    `,
  }),

  editPersonal: () => ({
    title: 'Edit details', left: `<button class="link" data-close>Cancel</button>`, right: `<button class="link" data-action="save"><b>Save</b></button>`,
    html: `<div class="form">
      ${[['Email', user.email, 'email'], ['Weight', user.weight, 'text'], ['Address', user.address, 'text']].map(([l, v, t]) => `<label class="field"><span class="field__label">${l}</span><input class="input input--sm" type="${t}" value="${v}" data-f="${l}"></label>`).join('')}
    </div>`,
    on: {
      save(_, __, el) {
        el.querySelectorAll('[data-f]').forEach(i => { const k = i.dataset.f.toLowerCase(); if (i.value.trim()) user[k] = i.value.trim(); });
        nav.closeSheet(); refresh(); nav.toast('Details saved');
      },
    },
  }),

  history: () => ({
    title: 'Medical history', backLabel: 'Profile',
    html: `
      ${pendingChanges.map(c => `<div class="card card--mist prep"><span class="tile tile--gold">${icon('clock')}</span><div><b>Change awaiting review</b><p>${c.cat}: "${c.text}". ${manager.name.split(' ')[0]} will confirm it with your doctor before it is added.</p></div></div>`).join('')}
      ${[['Conditions', 'conditions', 'heart', 'tile--pulse'], ['Allergies', 'allergies', 'alert', 'tile--saffron'], ['Current medicines', 'medications', 'drop', 'tile--sky'], ['Past surgeries', 'surgeries', 'steth', 'tile--violet'], ['Family history', 'family', 'contact', 'tile--leaf']]
        .map(([label, key, ic, tile]) => group(history[key].map(([t, s]) => row({ ic, tile, title: t, sub: s })), { label })).join('')}
      ${footnote('Your record is maintained by your care team. Changes you request are reviewed before they appear here.')}
    `,
    cta: `<button class="btn btn--block btn--tonal" data-sheet="historyRequest">${icon('edit')}<span>Request a change</span></button>`,
  }),

  historyRequest: () => ({
    title: 'Request a change', left: `<button class="link" data-close>Cancel</button>`, right: '',
    html: `<div class="form">
      <div class="field"><span class="field__label">What would you like to update?</span>
        <div class="chips chips--wrap">${['Current medicines', 'Conditions', 'Allergies', 'Past surgeries', 'Family history'].map((c, i) => `<button class="chip ${i === 0 ? 'is-active' : ''}" data-action="cat">${c}</button>`).join('')}</div></div>
      <label class="field"><span class="field__label">Describe the change</span>
        <textarea class="input" data-text placeholder="For example: Dr. Menon started Rosuvastatin 10 mg at night from 10 Dec."></textarea></label>
      <p class="group__foot" style="margin:0 4px">Attach a prescription later from the full app. Your Health Manager may call to confirm.</p>
      <button class="btn btn--block" data-action="submit" disabled><span>Send for review</span></button>
    </div>`,
    mount(el) { const t = el.querySelector('[data-text]'), b = el.querySelector('[data-action="submit"]'); t.addEventListener('input', () => (b.disabled = t.value.trim().length < 4)); },
    on: {
      cat(btn) { btn.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('is-active', c === btn)); },
      async submit(btn, _, el) {
        await working(btn, 900);
        pendingChanges.push({ cat: el.querySelector('.chip.is-active').textContent, text: el.querySelector('[data-text]').value.trim() });
        nav.closeSheet(); refresh(); refreshTab('profile'); nav.toast('Sent for review');
      },
    },
  }),

  devices: () => ({
    title: 'Connected devices',
    html: `
      <div class="card device-card">
        <div class="device-card__watch">${icon('watch')}</div>
        <div style="flex:1"><b>${devices.watches[0].name}</b><span class="card__meta" style="display:block">Through ${devices.source}</span>
          <span class="device-card__status"><i></i>Connected <span class="cap">Battery ${devices.watches[0].battery}%</span></span></div>
      </div>
      <button class="btn btn--block btn--plain" style="margin-top:12px" data-action="sync">${icon('sync', 'sync-ic')}<span data-sync-label>${vitals.synced}. Sync now</span></button>
      ${group(
        [['steps', 'Steps', 'tile--gold'], ['heart', 'Heart rate', 'tile--pulse'], ['sleep', 'Sleep', 'tile--violet'], ['flame', 'Active minutes', 'tile--saffron'], ['spo2', 'Blood oxygen', 'tile--sky']]
          .map(([ic, t, tile]) => row({ ic, tile, title: t, trailing: toggle(ic, true, 'noop', t) })),
        { label: 'Data shared with Shri', foot: 'Turning off a data type stops new readings. Readings already shared stay in your record.' })}
      <div class="group__label">Works with</div>
      <div class="brands">${devices.supported.map(b => `<span>${b}</span>`).join('')}</div>
      <p class="group__foot">Any watch that syncs with Apple Health on iPhone or Health Connect on Android.</p>
    `,
    on: {
      async sync(btn) {
        const ic = btn.querySelector('.sync-ic'), lbl = btn.querySelector('[data-sync-label]');
        ic.style.animation = 'spin .9s linear infinite'; lbl.textContent = 'Syncing';
        await new Promise(r => setTimeout(r, 1500));
        ic.style.animation = ''; lbl.textContent = 'Synced just now';
        nav.toast('Watch data is up to date', 'sync');
      },
    },
  }),

  emergency: () => ({
    title: 'Emergency contact', backLabel: 'Profile',
    html: `<div class="card center-head">${avatar('NK', 'avatar--lg avatar--peacock')}<b class="serif">${user.emergency.name}</b><span class="cap">${user.emergency.relation}, ${user.emergency.phone}</span>
        <div class="btn-row" style="width:100%;margin-top:16px"><button class="btn btn--tonal btn--sm" data-action="call">${icon('phone')}<span>Call</span></button><button class="btn btn--plain btn--sm" data-action="edit">${icon('edit')}<span>Change</span></button></div></div>
      ${footnote('Your Health Manager contacts this person if you cannot be reached during an urgent alert.')}`,
    on: { call: () => nav.toast(`Calling ${user.emergency.name}`, 'phone'), edit: () => nav.toast('Editing opens in the full app', 'info') },
  }),

  notifications: () => ({
    title: 'Notifications',
    right: `<button class="link" data-action="read">Mark all read</button>`,
    html: `
      <div class="stack-3">${notifications.map(n => `<button class="card notif press ${n.unread ? 'is-unread' : ''}" ${link({ go: n.go[0], p: n.go[1] })}>
        <span class="tile ${n.tile}">${icon(n.icon)}</span><span class="notif__body"><b>${n.title}</b><span>${n.body}</span><small>${n.when}</small></span></button>`).join('')}</div>
      ${group([
        row({ title: 'Appointments', sub: 'Confirmations and reminders', trailing: toggle('n1', true, 'noop', 'Appointments') }),
        row({ title: 'Reports', sub: 'When a new report is uploaded', trailing: toggle('n2', true, 'noop', 'Reports') }),
        row({ title: 'Health alerts', sub: 'Readings outside your limits', trailing: toggle('n3', true, 'noop', 'Health alerts') }),
        row({ title: 'Membership', sub: 'Renewals and payments', trailing: toggle('n4', true, 'noop', 'Membership') }),
      ], { label: 'Notify me about', plain: true })}
    `,
    on: { read(_, __, el) { notifications.forEach(n => (n.unread = false)); el.querySelectorAll('.is-unread').forEach(n => n.classList.remove('is-unread')); document.querySelectorAll('.nav-icon .dot').forEach(d => d.remove()); } },
  }),

  privacy: () => ({
    title: 'Privacy and consent', backLabel: 'Profile',
    html: `
      <div class="card card--mist prep"><span class="tile tile--leaf">${icon('lock')}</span><div><b>Your data is encrypted</b><p>Only you, your Health Manager and the doctors you see can open your records. You decide what else is shared.</p></div></div>
      ${group(consents.map(c => row({ title: c.title, sub: c.sub, trailing: toggle(c.id, c.on, 'consent', c.title) })), { label: 'Sharing', plain: true, foot: 'Managed under India\'s Digital Personal Data Protection Act, 2023. Changes apply immediately.' })}
      ${group([
        row({ ic: 'download', tile: 'tile--sky', title: 'Download my data', sub: 'A copy of your records as PDF', nav: { action: 'export' } }),
        row({ ic: 'history', tile: 'tile--ink', title: 'Access history', sub: 'Who viewed your records', nav: { action: 'log' } }),
      ], { label: 'Your data' })}
      <div class="group" style="margin-top:24px">${row({ title: 'Delete my account', danger: true, chevron: false, nav: { action: 'del' } })}</div>
    `,
    on: {
      consent(input) { const c = consents.find(x => x.id === input.dataset.id); c.on = input.checked; nav.toast(input.checked ? 'Sharing turned on' : 'Sharing turned off', 'shield'); },
      export: () => nav.toast('We will email your data within 24 hours', 'download'),
      log: () => nav.toast('Viewed by Meera Iyer, today 3:34 PM', 'history'),
      del: () => nav.toast('Your Health Manager will call to confirm', 'info'),
    },
  }),

  membership: () => ({
    title: 'Membership',
    html: `
      ${memberCard()}
      <div class="card" style="margin-top:16px">
        <div class="card__row" style="justify-content:space-between"><div><div class="card__title">Shri ${membership.plan}</div><div class="card__meta">${fmt.inr(membership.price)} a year</div></div>${badge('ready', 'Active')}</div>
        <hr class="hr">
        <div class="stack-3">${membership.used.map(u => `<div class="usage"><div class="usage__top"><span>${u.label}</span><span class="cap num">${u.used} of ${u.of} used</span></div><div class="bar"><i style="width:${(u.used / u.of) * 100}%; background:${'var(--gold-500)'}"></i></div></div>`).join('')}</div>
      </div>
      ${group([
        row({ title: 'Renews on', value: fmt.date(membership.renews) }),
        row({ title: 'Auto-renew', trailing: toggle('auto', true, 'noop', 'Auto-renew') }),
        row({ title: 'Payment method', value: 'UPI, arjun@okbank' }),
      ], { label: 'Renewal', plain: true })}
      ${group([
        row({ ic: 'card', tile: 'tile--leaf', title: `${fmt.inr(membership.price)}, ${membership.plan}`, sub: `Paid online, ${fmt.date(membership.since)}`, trailing: badge('paid') }),
      ], { label: 'Payments' })}
    `,
    cta: `<div class="btn-row"><button class="btn btn--plain" data-action="renew">Renew early</button><button class="btn btn--gold" ${link({ go: 'plans' })}>${icon('crown')}<span>Change plan</span></button></div>`,
    on: { renew() { selectedPlan = plans.find(p => p.name === membership.plan); nav.sheet('checkout'); } },
  }),

  plans: () => {
    selectedPlan = plans.find(p => p.name !== membership.plan && p.price > membership.price) || plans[0];
    const cta = p => p.name === membership.plan ? 'This is your current plan' : `Switch to ${p.name}, ${fmt.inr(p.price)} a year`;
    return {
      title: 'Choose a plan',
      html: `<p class="lead">All plans include secure records, lab reports and smartwatch tracking. Prices include GST.</p>
        <div class="stack-3" role="radiogroup">${plans.map(p => `<button class="plan plan--${p.tone} press ${p === selectedPlan ? 'is-selected' : ''}" data-action="pick" data-value="${p.id}" role="radio" aria-checked="${p === selectedPlan}">
          <div class="plan__head"><b class="serif">${p.name}</b>${p.name === membership.plan ? badge('gold', 'Current') : p.popular ? badge('gold', 'Most chosen') : ''}<span class="plan__radio"></span></div>
          <div class="plan__price"><b class="num">${fmt.inr(p.price)}</b><span>per year</span></div>
          <p>${p.blurb}</p>
          <ul>${p.perks.map(k => `<li>${icon('check')}${k}</li>`).join('')}</ul>
        </button>`).join('')}</div>`,
      cta: `<button class="btn btn--block btn--gold" data-action="buy" ${selectedPlan.name === membership.plan ? 'disabled' : ''}><span>${cta(selectedPlan)}</span></button>`,
      on: {
        pick(btn, _, el) {
          selectedPlan = plans.find(p => p.id === btn.dataset.value);
          el.querySelectorAll('.plan').forEach(b => { b.classList.toggle('is-selected', b === btn); b.setAttribute('aria-checked', b === btn); });
          const buy = el.querySelector('[data-action="buy"]');
          buy.querySelector('span').textContent = cta(selectedPlan);
          buy.disabled = selectedPlan.name === membership.plan;
        },
        buy: () => nav.sheet('checkout'),
      },
    };
  },

  checkout: () => {
    const p = selectedPlan;
    return {
      title: 'Payment', left: `<button class="link" data-close>Cancel</button>`, right: '',
      html: `
        <div class="card review-card">
          <div class="card__row"><img src="assets/emblem.png" alt="" style="width:40px"><div style="flex:1"><b>Shri ${p.name}</b><span class="card__meta" style="display:block">12 months, from ${fmt.date(new Date())}</span></div><b class="num">${fmt.inr(p.price)}</b></div>
          <hr class="hr"><dl class="kv"><dt>Plan price</dt><dd class="num">${fmt.inr(Math.round(p.price / 1.18))}</dd><dt>GST (18%)</dt><dd class="num">${fmt.inr(p.price - Math.round(p.price / 1.18))}</dd><dt><b style="color:var(--ink)">Total</b></dt><dd class="num"><b>${fmt.inr(p.price)}</b></dd></dl>
        </div>
        <div class="group__label">Pay with</div>
        <div class="group pay-methods" role="radiogroup">
          ${[['upi', 'UPI', 'arjun@okbank', 'upi'], ['card', 'Card', 'Visa ending 4821', 'card'], ['nb', 'Net banking', 'All major banks', 'bank']].map(([id, t, s, ic], i) =>
            `<button class="row pay ${i === 0 ? 'is-selected' : ''}" data-action="method" role="radio" aria-checked="${i === 0}"><span class="tile tile--soft-peacock">${icon(ic)}</span><span class="row__body"><span class="row__title">${t}</span><span class="row__sub" style="display:block">${s}</span></span><span class="radio"></span></button>`).join('')}
        </div>
        <p class="secure">${icon('lock')}Secure payment through Razorpay. Shri never stores your card details.</p>
        <button class="btn btn--block btn--gold" data-action="pay"><span>Pay ${fmt.inr(p.price)}</span></button>`,
      on: {
        method(btn) { btn.parentElement.querySelectorAll('.pay').forEach(b => { b.classList.toggle('is-selected', b === btn); b.setAttribute('aria-checked', b === btn); }); },
        pay: () => nav.sheetStep('paying'),
      },
    };
  },

  paying: () => ({
    title: '', left: '', right: '',
    html: `<div class="done"><div class="spinner" aria-label="Processing"></div><h3>Waiting for your bank</h3><p>Approve the request in your UPI app. Please keep this screen open.</p></div>`,
    mount() { setTimeout(() => nav.sheetStep('paid'), 2200); },
  }),

  paid: () => {
    const p = selectedPlan;
    membership.plan = p.name; membership.price = p.price;
    return {
      title: '', left: '', right: '',
      html: `<div class="done">
        <div class="success-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></div>
        <h3 class="serif">Welcome to ${p.name}</h3>
        <p>${fmt.inr(p.price)} paid. A receipt has been sent to ${user.email}. Your benefits are active now.</p>
        <button class="btn btn--block" data-action="finish">Done</button></div>`,
      on: {
        finish() {
          nav.closeSheet(true);
          refreshTab('profile'); refreshTab('today');
          setTimeout(() => nav.popToRoot(), 350);
        },
      },
    };
  },

  help: () => ({
    title: 'Help and FAQs', backLabel: 'Profile',
    html: [
      ['How does my Health Manager use my watch data?', 'Meera sees your trends and gets an alert only when a reading stays outside the limits your doctor set. She then calls you or arranges a visit.'],
      ['Which watches work with Shri?', 'Any watch that syncs with Apple Health or Health Connect, including Apple Watch, Fitbit, Samsung, Noise and boAt.'],
      ['How do lab reports reach the app?', 'Partner labs upload reports directly to your record. You and your Health Manager are notified at the same time.'],
      ['Can I pay for my plan offline?', 'Yes. Pay at any Shri clinic and your Health Manager will update your membership.'],
      ['What if I have an emergency?', 'Call 112 straight away. Shri is not an emergency service.'],
    ].map(([q, a]) => `<details class="disclose card faq"><summary class="faq__q"><b>${q}</b>${icon('chevR', 'row__chev')}</summary><p>${a}</p></details>`).join(''),
  }),
});

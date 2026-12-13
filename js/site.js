// Marketing website demo: fills plans and hospitals from the shared data, handles the enquiry form.
import { mountDemoBar } from './demobar.js';
import { plans, hospitals, fmt } from './data.js';
import { icon } from './icons.js';

mountDemoBar('web');

document.querySelector('[data-hv-bars]').innerHTML = [10, 20, 45, 80, 55, 70, 95, 60, 72, 100, 58, 30, 8, 8, 8, 8]
  .map((h, i) => `<i style="--h:${h}%;--d:${i * 40}ms" class="${h > 8 ? 'on' : ''}"></i>`).join('');

document.querySelector('[data-hosp-strip]').innerHTML = hospitals.map(h => `<li>${h.short}</li>`).join('');

document.querySelector('[data-plans]').innerHTML = plans.map(p => `
  <article class="plan-card ${p.popular ? 'plan-card--featured' : ''}">
    <header><h3>${p.name}</h3>${p.popular ? '<span class="pill">Most chosen</span>' : ''}</header>
    <p class="plan-card__price"><b class="num">${fmt.inr(p.price)}</b><span>per year</span></p>
    <p class="plan-card__blurb">${p.blurb}</p>
    <ul>${p.perks.map(k => `<li>${icon('check')}${k}</li>`).join('')}</ul>
    <a class="s-btn ${p.popular ? '' : 's-btn--ghost'} s-btn--block" href="#contact">Choose ${p.name}</a>
  </article>`).join('');

document.querySelector('[data-hosp-grid]').innerHTML = hospitals.map(h => `
  <article class="hosp-tile">
    <span class="hosp-tile__mark">${h.short[0]}</span>
    <div><h3>${h.name}</h3><p>${h.area}</p><div class="tags">${h.tags.map(t => `<span>${t}</span>`).join('')}</div></div>
  </article>`).join('');

document.querySelector('[data-hosp-select]').innerHTML = hospitals.map(h => `<option value="${h.id}">${h.name}, ${h.area.split(',').pop().trim()}</option>`).join('');

const form = document.querySelector('[data-enquiry]');
form.addEventListener('submit', e => {
  e.preventDefault();
  const err = form.querySelector('[data-error]');
  const name = form.name.value.trim(), phone = form.phone.value.replace(/\D/g, '');
  if (!name || phone.length !== 10) {
    err.hidden = false;
    err.textContent = !name ? 'Enter your name so we know who to ask for.' : 'Enter a 10-digit mobile number.';
    (!name ? form.name : form.phone).focus();
    return;
  }
  form.innerHTML = `<div class="f-done"><span class="f-done__tick">${icon('check')}</span><h3>Thanks, ${name.split(' ')[0]}</h3><p>A Health Manager will call ${form.phone?.value || phone} within one working day.</p></div>`;
});

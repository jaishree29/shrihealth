import { nav, tabs, selectTab } from './nav.js';
import { mountDemoBar } from './demobar.js';
import './screens/onboarding.js';
import './screens/today.js';
import './screens/health.js';
import './screens/reports.js';
import './screens/visits.js';
import './screens/profile.js';

mountDemoBar('app');

// Live clock in the status bar
const clock = document.querySelector('[data-clock]');
const tick = () => (clock.textContent = new Date().toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' }).replace(/^0/, ''));
tick(); setInterval(tick, 15e3);

// Scale the phone to fit the available height on shorter laptop screens
const stage = document.querySelector('.stage');
const fit = () => {
  const avail = stage.clientHeight - 40;
  document.documentElement.style.setProperty('--fit', Math.min(1, Math.max(0.6, avail / 852)).toFixed(3));
};
addEventListener('resize', fit); fit();

// Customize drawer changes (hospital, font, colour) re-render the screens that show them
document.addEventListener('prefschange', () => ['today', 'visits', 'profile'].forEach(n => nav.refreshTab(n)));

// Presenter shortcuts and deep links (#today, #report-lipid, ...)
const TAB_NAMES = ['today', 'health', 'reports', 'visits'];
const PUSHED = ['profile', 'history', 'plans', 'privacy'];

async function jump(target) {
  await nav.closeSheet(true);
  if (target === 'splash') return nav.root('splash');
  if (!tabs.el || !tabs.el.isConnected) await nav.root('tabs');
  else await nav.popToRoot();
  const [name, p] = target.split('-');
  if (TAB_NAMES.includes(name)) return selectTab(name);
  if (name === 'metric') { selectTab('health'); return nav.push('metric', p); }
  if (name === 'report') { selectTab('reports'); return nav.push('report', p); }
  if (name === 'book') { selectTab('visits'); return nav.sheet('book', 'home'); }
  if (PUSHED.includes(name)) { selectTab('today'); return nav.push(name); }
}
document.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => jump(b.dataset.jump)));

const start = location.hash.slice(1);
start ? jump(start) : nav.root('splash');

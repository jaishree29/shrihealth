// Mock data for the demo. Dates are relative to "now" so the demo always feels current.
const DAY = 864e5;
export const at = (days, h = 9, m = 0) => { const d = new Date(Date.now() + days * DAY); d.setHours(h, m, 0, 0); return d; };

export const fmt = {
  day: d => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
  date: d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
  short: d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
  time: d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).replace(' ', ' ').toUpperCase(),
  rel(d) {
    const days = Math.round((new Date(d).setHours(0,0,0,0) - new Date().setHours(0,0,0,0)) / DAY);
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    if (days === -1) return 'Yesterday';
    if (days > 1 && days < 7) return d.toLocaleDateString('en-IN', { weekday: 'long' });
    return fmt.short(d);
  },
  inr: n => '₹' + n.toLocaleString('en-IN'),
  n: n => n.toLocaleString('en-IN'),
};

/* ---------- Demo preferences (shared by app, website and admin; stored per browser) ---------- */
const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
export const prefs = {
  get hospital() { return read('shri-hospital', 'lotus'); },
  set hospital(v) { try { localStorage.setItem('shri-hospital', v); } catch {} },
};

export const hospitals = [
  { id: 'lotus', name: 'Lotus Heart Institute', short: 'Lotus Heart', area: 'Golf Course Road, Gurugram', tags: ['Cardiology', 'Diabetes care'], km: 3.2, phone: '+91 124 470 2200', members: 412, doctors: 38, since: 'Mar 2026' },
  { id: 'aarogya', name: 'Aarogya Multispeciality Hospital', short: 'Aarogya', area: 'Sector 44, Gurugram', tags: ['General medicine', 'Orthopaedics'], km: 4.8, phone: '+91 124 455 1800', members: 286, doctors: 52, since: 'May 2026' },
  { id: 'surya', name: 'Surya Eye and ENT Centre', short: 'Surya', area: 'DLF Phase 4, Gurugram', tags: ['Ophthalmology', 'ENT'], km: 5.5, phone: '+91 124 431 9090', members: 94, doctors: 14, since: 'Aug 2026' },
  { id: 'sanjeevani', name: 'Sanjeevani Women and Child Hospital', short: 'Sanjeevani', area: 'Sector 56, Gurugram', tags: ['Gynaecology', 'Paediatrics'], km: 6.1, phone: '+91 124 462 7700', members: 158, doctors: 27, since: 'Jun 2026' },
  { id: 'devika', name: 'Devika Super Speciality', short: 'Devika', area: 'Dwarka, New Delhi', tags: ['Oncology', 'Nephrology'], km: 19, phone: '+91 11 4560 3300', members: 203, doctors: 61, since: 'Apr 2026' },
  { id: 'navjeevan', name: 'Navjeevan Hospital', short: 'Navjeevan', area: 'Sector 18, Noida', tags: ['Neurology', 'Critical care'], km: 31, phone: '+91 120 488 1500', members: 137, doctors: 33, since: 'Sep 2026' },
];
export const hospital = () => hospitals.find(h => h.id === prefs.hospital) || hospitals[0];

export const user = {
  first: 'Arjun', name: 'Arjun Khanna', initials: 'AK',
  age: 46, sex: 'Male', blood: 'B+', height: '176 cm', weight: '78 kg',
  dob: '14 Mar 1980', phone: '+91 98110 42736', email: 'arjun.khanna@example.com',
  address: 'Tower 4, Park Place, Sector 54, Gurugram',
  emergency: { name: 'Nisha Khanna', relation: 'Wife', phone: '+91 98110 55210' },
};

export const manager = { name: 'Meera Iyer', initials: 'MI', role: 'Your Health Manager', phone: '+91 98990 31200', hours: 'Mon to Sat, 8 AM to 8 PM' };

export const membership = {
  plan: 'Signature', id: 'SH-GGN-20417', since: at(-151), renews: at(214), price: 11999,
  used: [{ label: 'Doctor consultations', used: 3, of: 6 }, { label: 'Home visits', used: 2, of: 4 }, { label: 'Lab test panels', used: 5, of: 8 }],
};

export const plans = [
  { id: 'essential', name: 'Essential', price: 4999, tone: 'plain', blurb: 'Tracking and reports for one person.',
    perks: ['Smartwatch health dashboard', 'Lab reports in one place', '2 doctor consultations a year', 'Annual health checkup'] },
  { id: 'signature', name: 'Signature', price: 11999, tone: 'peacock', popular: true, blurb: 'A dedicated Health Manager who coordinates your care.',
    perks: ['Everything in Essential', 'Dedicated Health Manager', '6 consultations and 4 home visits', 'Heart rate alerts reviewed by your manager', '8 lab test panels with home collection'] },
  { id: 'prestige', name: 'Prestige', price: 24999, tone: 'gold', blurb: 'Priority care with no visit limits.',
    perks: ['Everything in Signature', 'Unlimited consultations and home visits', 'Same-day appointment priority', 'Quarterly full-body checkup', 'Specialist second opinions'] },
];

// Vitals
const hrDay = [62,60,59,58,58,57,60,66,78,84,76,72,74,79,73,92,88,76,74,81,77,72,68,64];
export const vitals = {
  steps:  { now: 7842, goal: 10000, week: [6210, 9840, 8120, 11250, 7400, 10320, 7842] },
  active: { now: 38, goal: 45, week: [32, 51, 40, 62, 28, 47, 38] },
  sleep:  { now: 7.2, label: '7 hr 12 min', week: [6.4, 7.1, 6.8, 7.6, 5.9, 8.1, 7.2], stages: { deep: 1.3, core: 4.1, rem: 1.5, awake: .3 } },
  heart:  { now: 74, resting: 68, day: hrDay, week: [66, 67, 69, 68, 70, 67, 68], min: 57, max: 92 },
  spo2:   { now: 98, week: [97, 98, 97, 98, 98, 97, 98] },
  calories: { now: 1840, goal: 2300 },
  bp:     { sys: 128, dia: 84, when: at(-9), source: 'Home visit by Sister Neha' },
  synced: 'Synced 2 min ago',
};

export const alerts = [
  { id: 'hr1', level: 'review', title: 'Higher resting heart rate', body: 'Your heart rate stayed near 92 bpm for 20 minutes at 3:10 PM while you were resting. Meera has been informed and will check in.', when: 'Today, 3:30 PM' },
];

export const reportCats = ['All', 'Blood tests', 'Cardiac', 'Imaging', 'Checkups'];

export const reports = [
  { id: 'lipid', name: 'Lipid profile', cat: 'Blood tests', lab: 'Shri Partner Lab, Sector 44', date: at(-2), status: 'ready', summary: '1 value slightly high', new: true,
    params: [['Total cholesterol', 196, 'mg/dL', '< 200', 'normal'], ['LDL cholesterol', 134, 'mg/dL', '< 130', 'borderline'], ['HDL cholesterol', 46, 'mg/dL', '> 40', 'normal'], ['Triglycerides', 148, 'mg/dL', '< 150', 'normal'], ['VLDL', 29.6, 'mg/dL', '< 30', 'normal']] },
  { id: 'hba1c', name: 'HbA1c', cat: 'Blood tests', lab: 'Shri Partner Lab, Sector 44', date: at(-2), status: 'ready', summary: 'Within target',
    params: [['HbA1c', 5.6, '%', '< 5.7', 'normal'], ['Estimated average glucose', 114, 'mg/dL', '< 117', 'normal']] },
  { id: 'vitd', name: 'Vitamin D (25-OH)', cat: 'Blood tests', lab: 'Lifecare Diagnostics', date: at(-1), status: 'review', summary: 'Your Health Manager is verifying this report',
    params: [['Vitamin D, 25-hydroxy', 24, 'ng/mL', '30 – 100', 'low']] },
  { id: 'ecg', name: 'ECG, 12 lead', cat: 'Cardiac', get lab() { return hospital().name; }, date: at(-9), status: 'ready', summary: 'Normal sinus rhythm',
    params: [['Heart rate', 71, 'bpm', '60 – 100', 'normal'], ['PR interval', 156, 'ms', '120 – 200', 'normal'], ['QTc', 412, 'ms', '< 450', 'normal']] },
  { id: 'cbc', name: 'Complete blood count', cat: 'Blood tests', lab: 'Shri Partner Lab, Sector 44', date: at(-9), status: 'ready', summary: 'All values in range',
    params: [['Haemoglobin', 14.6, 'g/dL', '13 – 17', 'normal'], ['WBC', 6.8, '10³/µL', '4 – 11', 'normal'], ['Platelets', 248, '10³/µL', '150 – 410', 'normal']] },
  { id: 'echo', name: '2D Echocardiogram', cat: 'Imaging', get lab() { return hospital().name; }, date: at(-38), status: 'ready', summary: 'Ejection fraction 62%',
    params: [['Ejection fraction', 62, '%', '55 – 70', 'normal']] },
  { id: 'thyroid', name: 'Thyroid profile', cat: 'Blood tests', lab: 'Lifecare Diagnostics', date: at(-38), status: 'ready', summary: 'All values in range',
    params: [['TSH', 2.4, 'µIU/mL', '0.4 – 4.0', 'normal'], ['Free T4', 1.2, 'ng/dL', '0.8 – 1.8', 'normal']] },
  { id: 'annual', name: 'Annual health checkup', cat: 'Checkups', get lab() { return hospital().name; }, date: at(-151), status: 'ready', summary: 'Summary by Dr. Rohit Bansal',
    params: [['BMI', 25.2, 'kg/m²', '18.5 – 24.9', 'borderline'], ['Blood pressure', '126/82', 'mmHg', '< 130/85', 'normal']] },
];

export const services = [
  { id: 'consult', name: 'Doctor consultation', sub: 'At a Shri clinic', icon: 'steth', tile: 'tile--soft-peacock', mins: 30 },
  { id: 'home', name: 'Home visit', sub: 'A nurse visits you', icon: 'house', tile: 'tile--soft', mins: 45 },
  { id: 'lab', name: 'Lab test', sub: 'Sample collected at home', icon: 'flask', tile: 'tile--soft-peacock', mins: 20 },
  { id: 'checkup', name: 'Health checkup', sub: 'Full body, at the clinic', icon: 'shield', tile: 'tile--soft', mins: 120 },
];

export const appointments = [
  { id: 'a1', type: 'lab', title: 'Home sample collection', who: 'Shri Partner Lab', detail: 'Vitamin B12 and iron studies', when: at(1, 7, 30), where: 'Home, Sector 54', status: 'confirmed', prep: 'Fast for 10 to 12 hours. Water is fine.' },
  { id: 'a2', type: 'consult', title: 'Cardiology consultation', who: 'Dr. Kavya Menon', role: 'Cardiologist', detail: 'Review of lipid profile and ECG', when: at(4, 11, 0), get where() { return hospital().name; }, status: 'confirmed' },
  { id: 'a3', type: 'home', title: 'Nurse home visit', who: 'Sister Neha Joshi', role: 'Registered nurse', detail: 'BP and vitals check', when: at(11, 18, 0), where: 'Home, Sector 54', status: 'pending' },
  { id: 'p1', type: 'home', title: 'Nurse home visit', who: 'Sister Neha Joshi', role: 'Registered nurse', detail: 'BP and vitals check', when: at(-9, 18, 0), where: 'Home, Sector 54', status: 'done' },
  { id: 'p2', type: 'consult', title: 'General consultation', who: 'Dr. Rohit Bansal', role: 'Physician', detail: 'Follow-up on blood pressure', when: at(-38, 10, 30), get where() { return hospital().name; }, status: 'done' },
];

export const history = {
  conditions: [['Hypertension', 'Since 2019, controlled with medication']],
  allergies: [['Penicillin', 'Rash']],
  medications: [['Telmisartan 40 mg', 'Once daily, morning'], ['Vitamin D3 60,000 IU', 'Once a week']],
  surgeries: [['Appendectomy', '2008, City General Hospital']],
  family: [['Father', 'Type 2 diabetes'], ['Mother', 'Hypothyroidism']],
};

export const consents = [
  { id: 'hm', title: 'Share health data with my Health Manager', sub: 'Needed for alerts and care coordination.', on: true },
  { id: 'doc', title: 'Share reports with my doctors', sub: 'Only doctors you have an appointment with.', on: true },
  { id: 'watch', title: 'Sync smartwatch data', sub: 'Steps, heart rate, sleep and activity.', on: true },
  { id: 'research', title: 'Anonymous health research', sub: 'Your name and contact details are never shared.', on: false },
  { id: 'offers', title: 'Plan offers and health tips', sub: 'Occasional messages, never more than one a week.', on: false },
];

export const notifications = [
  { icon: 'reports', tile: 'tile--leaf', title: 'Lipid profile is ready', body: 'Uploaded by Shri Partner Lab. 1 value is slightly high.', when: '2 days ago', go: ['report', 'lipid'], unread: true },
  { icon: 'heart', tile: 'tile--pulse', title: 'Higher resting heart rate', body: 'Meera has been informed and will check in today.', when: 'Today', go: ['metric', 'heart'], unread: true },
  { icon: 'visits', tile: 'tile', title: 'Home collection tomorrow at 7:30 AM', body: 'Fast for 10 to 12 hours before the visit.', when: 'Today', go: ['appointment', 'a1'] },
  { icon: 'crown', tile: 'tile--gold', title: 'Signature plan is active', body: `Renews automatically in 214 days.`, when: '5 months ago', go: ['membership'] },
];

export const devices = {
  source: 'Apple Health',
  watches: [{ name: 'Apple Watch Series 9', status: 'Connected', battery: 72 }],
  supported: ['Apple Watch', 'Fitbit', 'Samsung Galaxy Watch', 'Noise', 'boAt', 'Garmin'],
};

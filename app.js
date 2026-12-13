/* PROJECT PSYCHO — knee rehab discipline system. All data in localStorage. */
'use strict';
const $ = id => document.getElementById(id);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const LS_KEY = 'project_psycho_v1';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const pad2 = n => String(n).padStart(2, '0');
const fmtClock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60; return h > 0 ? `${h}:${pad2(m)}:${pad2(ss)}` : `${pad2(m)}:${pad2(ss)}`; };
const todayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const keyToDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDaysKey = (k, n) => { const d = keyToDate(k); d.setDate(d.getDate() + n); return todayKey(d); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* ---------- Seed: ACL Complete Tear — Initial Phase (from supplied chart) ---------- */
function seedState() {
  const ex = [
    { id: 'ex_heelprops', name: 'Heel Props', emoji: '🦵', category: 'Knee Extension', type: 'timed', sets: 3, reps: 0, holdSec: 0, workSec: 120, restSec: 30, estMin: 0, reminderFreq: '2–3× daily', active: true,
      desc: ['Keep the knee as straight as possible.', 'Let the weight of the leg help with extension.', 'Rest the heel on a support so the knee can hang straight — do not force it down.'],
      notes: 'Prescription from chart: 3 rounds of 2 minutes, 2–3× daily. Adjust per physiotherapist.' },
    { id: 'ex_quadsets', name: 'Quad Sets', emoji: '💪', category: 'Isometric Contraction', type: 'reps', sets: 3, reps: 15, holdSec: 8, workSec: 60, restSec: 30, estMin: 0, reminderFreq: '2–3× daily', active: true,
      desc: ['Tighten the thigh muscle.', 'Push the back of the knee into the floor or a towel.', 'Keep the leg relaxed otherwise. Hold each contraction 5–10 seconds.'],
      notes: 'Prescription from chart: 3 sets of 15, hold 5–10s, 2–3× daily.' },
    { id: 'ex_slr', name: 'Straight Leg Raises (SLR)', emoji: '⬆️', category: 'Strength', type: 'reps', sets: 3, reps: 11, holdSec: 0, workSec: 60, restSec: 45, estMin: 0, reminderFreq: '2–3× daily', active: true,
      desc: ['Keep the knee straight without letting it sag.', 'Lift the leg approximately 30–45 cm, or as tolerated.', 'Lower slowly. Stop if the knee bends to cheat the lift.'],
      notes: 'Prescription from chart: 3 sets of 10–12 repetitions, 2–3× daily.' },
    { id: 'ex_heelslides', name: 'Heel Slides', emoji: '🦿', category: 'Knee Flexion', type: 'reps', sets: 3, reps: 15, holdSec: 0, workSec: 60, restSec: 30, estMin: 0, reminderFreq: '2–3× daily', active: true,
      desc: ['Slide your heel towards your buttocks as far as comfortable.', 'Return slowly.', 'Do not force the movement — pain-free range only.'],
      notes: 'Prescription from chart: 3 sets of 15, 2–3× daily. Flexion within permitted pain-free range.' },
    { id: 'ex_glutebridge', name: 'Glute Bridge', emoji: '🌉', category: 'Posterior Chain Activation', type: 'reps', sets: 3, reps: 12, holdSec: 0, workSec: 60, restSec: 45, estMin: 0, reminderFreq: '2–3× daily', active: true,
      desc: ['Squeeze your glutes at the top.', 'Keep your core tight.', 'Do not overarch your back.'],
      notes: 'Prescription from chart: 3 sets of 12, 2–3× daily.' },
    { id: 'ex_ice', name: 'Ice Therapy', emoji: '🧊', category: 'Recovery / Swelling', type: 'timed', sets: 1, reps: 0, holdSec: 0, workSec: 900, restSec: 0, estMin: 15, reminderFreq: '3–5× daily', active: true,
      desc: ['Use an ice pack or cold compress.', 'Keep a thin cloth between ice and skin.', 'Elevate the leg if possible.'],
      notes: 'Prescription from chart: 15–20 minutes, 3–5× daily, especially after exercises or if swelling/pain occurs.' },
  ];
  const allIds = ex.map(e => e.id);
  const morningIds = ex.slice(0, 5).map(e => e.id);
  return {
    exercises: ex,
    programmes: [{ id: 'prog_acl', name: 'ACL Rehab — Initial Phase', desc: 'Control swelling · restore range of motion · improve extension · improve flexion within pain-free range · activate quads & glutes. Template from supplied chart — adjust to your physiotherapist’s instructions.', exerciseIds: allIds }],
    activeProgrammeId: 'prog_acl',
    schedule: [
      { id: 'slot_morning', label: 'Morning', time: '08:00', enabled: true, exerciseIds: morningIds },
      { id: 'slot_afternoon', label: 'Afternoon', time: '14:00', enabled: true, exerciseIds: ['ex_heelprops', 'ex_quadsets', 'ex_ice'] },
      { id: 'slot_evening', label: 'Evening', time: '19:00', enabled: true, exerciseIds: morningIds.concat(['ex_ice']) },
    ],
    settings: { theme: 'dark', sound: true, vibration: true, reminderIntervalMin: 30, snoozeMin: 15, autoNext: true },
    ui: { alertDismissUntil: 0 },
    tasks: {}, dayTasks: {}, log: [], sessions: [], xp: 0, achievements: {}, health: [], dayNotes: {}, bestStreak: 0,
  };
}

/* ---------- Persistence ---------- */
let state;
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) { state = seedState(); saveState(); return; }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.exercises)) throw new Error('bad shape');
    state = Object.assign(seedState(), parsed);
    state.settings = Object.assign(seedState().settings, parsed.settings || {});
    state.ui = Object.assign({ alertDismissUntil: 0 }, parsed.ui || {});
  } catch (e) { console.error('Load failed, reseeding', e); state = seedState(); }
}
function saveState() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { toast('⚠️ Could not save — browser storage may be full/blocked.', 'bad'); } }
const exById = id => state.exercises.find(e => e.id === id);
const activeProgramme = () => state.programmes.find(p => p.id === state.activeProgrammeId) || state.programmes[0];
function estMinutes(ex) {
  if (ex.estMin > 0) return ex.estMin;
  let perSet = 0;
  if (ex.type === 'reps') perSet = ex.reps * Math.max(ex.holdSec || 0, 3);
  else perSet = ex.workSec || 60;
  return Math.max(1, Math.round((ex.sets * perSet + Math.max(0, ex.sets - 1) * (ex.restSec || 0)) / 60));
}
function prescriptionLine(ex) {
  if (ex.type === 'timed') return `${ex.sets} × ${fmtClock(ex.workSec)} · rest ${ex.restSec}s`;
  if (ex.type === 'mixed') return `${ex.sets} sets × ${ex.reps || '—'} reps @ ${ex.holdSec || 0}s hold · rest ${ex.restSec}s`;
  return `${ex.sets} × ${ex.reps} reps${ex.holdSec ? ` · hold ${ex.holdSec}s` : ''} · rest ${ex.restSec}s`;
}

/* ---------- Today's tasks (snapshot per day so progress history stays honest) ---------- */
function buildTasksFromSchedule(dateKey) {
  const out = [];
  for (const slot of state.schedule) {
    if (!slot.enabled) continue;
    for (const exId of slot.exerciseIds) {
      if (!exById(exId)) continue;
      out.push({ key: `${dateKey}|${slot.id}|${exId}`, slotId: slot.id, slotLabel: slot.label, time: slot.time, exerciseId: exId, date: dateKey });
    }
  }
  out.sort((a, b) => a.time.localeCompare(b.time));
  return out;
}
function tasksForDate(dateKey) {
  if (state.dayTasks[dateKey]) return state.dayTasks[dateKey];
  if (dateKey !== todayKey()) return [];
  const t = buildTasksFromSchedule(dateKey);
  state.dayTasks[dateKey] = t; saveState();
  return t;
}
function refreshTodaySnapshot() { delete state.dayTasks[todayKey()]; }
const taskState = t => state.tasks[t.key] || { status: 'pending' };
function dayStats(dateKey) {
  const tasks = tasksForDate(dateKey);
  let done = 0, skipped = 0;
  for (const t of tasks) { const s = taskState(t).status; if (s === 'done') done++; else if (s === 'skipped') skipped++; }
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  return { tasks, total: tasks.length, done, skipped, pending: tasks.length - done - skipped, pct };
}
function minutesOf(timeStr) { const [h, m] = timeStr.split(':').map(Number); return h * 60 + m; }
function isOverdue(t) {
  if (t.date !== todayKey()) return false;
  const st = taskState(t);
  if (st.status !== 'pending') return false;
  if (st.snoozeUntil && Date.now() < st.snoozeUntil) return false;
  const now = new Date();
  return minutesOf(t.time) <= now.getHours() * 60 + now.getMinutes();
}

/* ---------- Gamification ---------- */
function completionDates() { return [...new Set(state.log.filter(l => l.status === 'done' || l.status === 'partial').map(l => l.date))]; }
function computeStreak() {
  const dates = new Set(completionDates());
  let streak = 0, cursor = todayKey();
  if (!dates.has(cursor)) cursor = addDaysKey(cursor, -1);
  while (dates.has(cursor)) { streak++; cursor = addDaysKey(cursor, -1); }
  return streak;
}
const ACHIEVEMENTS = [
  { id: 'first_blood', icon: '🩸', name: 'FIRST BLOOD', desc: 'Complete your first exercise.' },
  { id: 'three_day', icon: '⚔️', name: 'THREE-DAY WARRIOR', desc: 'Complete exercises on 3 consecutive days.' },
  { id: 'no_excuses', icon: '🚫', name: 'NO EXCUSES', desc: 'Complete every scheduled exercise for a day.' },
  { id: 'rehab_machine', icon: '🤖', name: 'REHAB MACHINE', desc: 'Complete 20 exercises (consistency, not overdoing it).' },
  { id: 'consistency_king', icon: '👑', name: 'CONSISTENCY KING', desc: 'Maintain a 7-day streak.' },
  { id: 'century', icon: '💯', name: '100 CLUB', desc: 'Complete 100 exercises, one safe day at a time.' },
];
function hasPerfectDay() {
  const dates = new Set([...Object.keys(state.dayTasks), todayKey()]);
  for (const d of dates) { const s = dayStats(d); if (s.total >= 3 && s.pct === 100) return true; }
  return false;
}
function checkAchievements(celebrate = true) {
  const doneCount = state.log.filter(l => l.status === 'done').length;
  const streak = computeStreak();
  const tests = {
    first_blood: doneCount >= 1, three_day: streak >= 3, no_excuses: hasPerfectDay(),
    rehab_machine: doneCount >= 20, consistency_king: streak >= 7, century: doneCount >= 100,
  };
  let newly = [];
  for (const a of ACHIEVEMENTS) if (tests[a.id] && !state.achievements[a.id]) { state.achievements[a.id] = new Date().toISOString(); newly.push(a); }
  if (newly.length) {
    saveState();
    if (celebrate) { newly.forEach(a => toast(`🏆 Achievement unlocked: ${a.name} — ${a.desc}`, 'good')); fireConfetti(); }
  }
  return newly;
}
function consistencyScore() {
  let sum = 0, n = 0;
  for (let i = 0; i < 7; i++) { const s = dayStats(addDaysKey(todayKey(), -i)); if (s.total > 0) { sum += s.pct; n++; } }
  return n ? Math.round(sum / n) : 0;
}
function levelInfo() { const level = Math.floor(state.xp / 300) + 1; return { level, into: state.xp % 300, need: 300, pctSeg: Math.round(((state.xp % 300) / 300) * 100) }; }
function weekRangeKeys() { const now = new Date(); const dow = (now.getDay() + 6) % 7; const mon = addDaysKey(todayKey(), -dow); return Array.from({ length: 7 }, (_, i) => addDaysKey(mon, i)); }
function challenges() {
  const wk = weekRangeKeys();
  const daysActive = wk.filter(d => completionDates().includes(d)).length;
  const exThisWeek = state.log.filter(l => wk.includes(l.date) && l.status === 'done').length;
  const perfectDays = wk.filter(d => { const s = dayStats(d); return s.total >= 3 && s.pct === 100; }).length;
  const healthDays = wk.filter(d => state.health.some(h => h.date === d)).length;
  return [
    { label: 'Show up on 5 days this week', cur: daysActive, max: 5 },
    { label: 'Complete 15 exercises this week', cur: exThisWeek, max: 15 },
    { label: 'Perfect days (100%) ×2 this week', cur: perfectDays, max: 2 },
    { label: 'Log pain & swelling on 3 days', cur: healthDays, max: 3 },
  ];
}
function awardXP(n) { state.xp += n; }

/* ---------- Toasts, confetti, sound, vibration ---------- */
function toast(msg, kind = '') {
  const wrap = $('toastWrap');
  if (wrap.lastElementChild && wrap.lastElementChild.textContent === msg) return; // no duplicate stack
  wrap.replaceChildren(); // one message at a time — never a toast wall
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .4s'; setTimeout(() => t.remove(), 420); }, 4600);
}
function fireConfetti() {
  const c = $('confettiCanvas'); if (!c) return;
  const ctx = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const colors = ['#00c2ff', '#1e90ff', '#ff3b5c', '#2ee59d', '#ffb020', '#ffffff'];
  const parts = Array.from({ length: 140 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .4, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 3.5, s: 5 + Math.random() * 7, col: colors[(Math.random() * colors.length) | 0], rot: Math.random() * Math.PI }));
  const t0 = performance.now();
  (function frame(now) {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.rot += .05; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); ctx.restore(); }
    if (now - t0 < 2600) requestAnimationFrame(frame); else ctx.clearRect(0, 0, c.width, c.height);
  })(t0);
}
let audioCtx = null;
function beep(freq = 880, dur = .16, when = 0) {
  if (!state.settings.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(.18, audioCtx.currentTime + when); g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + when + dur);
    o.connect(g).connect(audioCtx.destination); o.start(audioCtx.currentTime + when); o.stop(audioCtx.currentTime + when + dur + .02);
  } catch (e) { /* audio unsupported */ }
}
const completionSound = () => { beep(880, .15, 0); beep(1174, .15, .18); beep(1568, .28, .36); };
const vibrateNow = p => { if (state.settings.vibration && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } };

/* ---------- Confirm modal (promise) ---------- */
let confirmResolve = null;
function confirmAction(title, msg, okLabel = 'Yes, do it') {
  return new Promise(res => {
    confirmResolve = res;
    $('confirmTitle').textContent = title; $('confirmMsg').textContent = msg; $('confirmOk').textContent = okLabel;
    $('confirmModal').classList.remove('hidden');
  });
}
function closeConfirm(v) { $('confirmModal').classList.add('hidden'); if (confirmResolve) { confirmResolve(v); confirmResolve = null; } }

/* ---------- Notifications (honest: only if granted & supported) ---------- */
let swRegistration = null;
function notifSupported() { return 'Notification' in window; }
async function registerSW() {
  if (!('serviceWorker' in navigator)) return null;
  if (!/^https?:$/.test(location.protocol)) return null;
  try { swRegistration = swRegistration || await navigator.serviceWorker.register('sw.js'); return swRegistration; } catch (e) { return null; }
}
async function sendNotification(title, body, tag) {
  if (!notifSupported() || Notification.permission !== 'granted') return false;
  try {
    const reg = swRegistration || await registerSW();
    if (reg && reg.showNotification) { await reg.showNotification(title, { body, icon: 'icon.svg', badge: 'icon.svg', tag: tag || ('psycho-' + Date.now()), requireInteraction: false }); return true; }
    new Notification(title, { body, icon: 'icon.svg', tag: tag || ('psycho-' + Date.now()) });
    return true;
  } catch (e) { console.warn('Notification failed', e); return false; }
}
function updateNotifUI() {
  const el = $('notifStatus'), honest = $('notifHonest');
  if (!notifSupported()) {
    el.textContent = 'Not supported in this browser.';
    honest.textContent = 'This browser has no Notification API. PROJECT PSYCHO will still nag you loudly inside the app while it is open (overdue banners, escalating toasts) — keep the tab open at due times, or install the PWA in a supporting browser for system notifications.';
    $('requestNotifBtn').disabled = true;
    return;
  }
  const p = Notification.permission;
  el.textContent = p === 'granted' ? '✅ Granted — system notifications on when sent.' : p === 'denied' ? '🚫 Blocked — re-enable in browser site settings.' : 'Not requested yet.';
  honest.textContent = (location.protocol === 'file:')
    ? 'You opened this via a local file. Service-worker background notifications need http(s) hosting (or use a local server). In-app reminders still work while the app is open.'
    : 'Notifications fire while the app/PWA is running. Browsers may still throttle or drop background/push notifications when the app is fully closed — that is an OS/browser limit, not something this page can override. In-app escalation always runs while open.';
}
async function requestNotifications() {
  if (!notifSupported()) { toast('Notifications aren’t supported in this browser. In-app reminders still work while open.', 'bad'); return; }
  const perm = await Notification.requestPermission();
  updateNotifUI();
  if (perm === 'granted') { await registerSW(); toast('🔔 Notifications enabled. You will now get system nudges when exercises come due (while the app runs).', 'good'); sendNotification('PROJECT PSYCHO', 'Notifications on. Your knee sends its regards. 🦵'); }
  else if (perm === 'denied') toast('Notifications blocked. Re-enable them in your browser’s site settings — until then, reminders appear inside the app.', 'bad');
  else toast('Notification permission dismissed. Tap “Enable notifications” when ready — no pressure, only knees.', '');
}

/* ---------- Reminder escalation ---------- */
const ESCALATION = [
  { lvl: 1, tag: 'Friendly', msg: ex => `⏰ ${ex.name} is due — quick session, future-you is already grateful.` },
  { lvl: 2, tag: 'Sarcastic', msg: ex => `🙄 Still scrolling? ${ex.name} is waiting. Your knee isn’t going to fix itself.` },
  { lvl: 3, tag: 'Extremely persistent', msg: ex => `🚨 ${ex.name} is STILL pending. We’ve moved past friendly. Session. Now.` },
  { lvl: 4, tag: 'Final', msg: ex => `🔴 You still haven’t completed today’s rehabilitation. ${ex.name} remains pending until you do it, skip it consciously, or reschedule it.` },
];
function escalationLevelFor(t) {
  const now = new Date(); const overdueMin = (now.getHours() * 60 + now.getMinutes()) - minutesOf(t.time);
  const iv = Math.max(1, state.settings.reminderIntervalMin);
  if (overdueMin < iv) return 1; if (overdueMin < 2 * iv) return 2; if (overdueMin < 4 * iv) return 3; return 4;
}
function checkReminders() {
  const tasks = tasksForDate(todayKey());
  let anyOverdue = false;
  const escalated = [];
  for (const t of tasks) {
    const st = taskState(t);
    if (st.status !== 'pending') continue;
    if (st.snoozeUntil && Date.now() < st.snoozeUntil) continue;
    if (!isOverdue(t)) continue;
    anyOverdue = true;
    const lvl = escalationLevelFor(t);
    if ((st.notifiedLevel || 0) < lvl) {
      state.tasks[t.key] = Object.assign({}, st, { notifiedLevel: lvl });
      const ex = exById(t.exerciseId); if (!ex) continue;
      escalated.push({ ex, lvl, text: ESCALATION[lvl - 1].msg(ex) });
    }
  }
  renderAlertHost();
  // ONE aggregated alert per check — never a wall of toasts/notifications.
  if (escalated.length) {
    const maxLvl = Math.max(...escalated.map(e => e.lvl));
    const first = escalated[0];
    const summary = escalated.length === 1 ? first.text
      : `⏰ ${escalated.length} exercises need you (${first.ex.name} +${escalated.length - 1} more) — still pending. Worst: “${ESCALATION[maxLvl - 1].tag}”. Open the Dashboard and knock them out.`;
    sendNotification('PROJECT PSYCHO — ' + (escalated.length === 1 ? ESCALATION[first.lvl - 1].tag : `${escalated.length} reminders`), summary, 'psycho-escalation-' + Date.now());
    if (booted && !document.hidden) toast(summary, maxLvl >= 3 ? 'bad' : '');
    if (booted) { beep(maxLvl >= 4 ? 660 : 880, .2); vibrateNow(maxLvl >= 3 ? [200, 80, 200] : 120); }
    saveState();
  }
  return anyOverdue;
}

/* Inline overdue alert card (never a floating overlay) */
function renderAlertHost() {
  const host = $('alertHost'); if (!host) return;
  const tasks = tasksForDate(todayKey());
  const overdue = tasks.filter(isOverdue);
  if (!overdue.length || (state.ui.alertDismissUntil || 0) > Date.now()) { host.innerHTML = ''; return; }
  const first = exById(overdue[0].exerciseId);
  host.innerHTML = `
    <div class="alert-card">
      <div class="alert-icon">⏰</div>
      <div class="alert-body">
        <b>${overdue.length} exercise${overdue.length > 1 ? 's' : ''} overdue</b>
        <span>${first ? esc(first.name) : 'Rehab'} and ${overdue.length - 1} more still pending — escalation is live. Snooze is not done.</span>
      </div>
      <div class="alert-actions">
        <button class="btn btn-ghost btn-sm" data-alert-snooze>💤 Snooze all ${state.settings.snoozeMin}m</button>
        <button class="btn btn-primary btn-sm" data-alert-review>Review plan</button>
        <button class="mini-x" data-alert-dismiss aria-label="Dismiss">×</button>
      </div>
    </div>`;
  host.querySelector('[data-alert-dismiss]').onclick = () => { state.ui.alertDismissUntil = Date.now() + 10 * 60000; saveState(); renderAlertHost(); };
  host.querySelector('[data-alert-review]').onclick = () => document.querySelector('.mission').scrollIntoView({ behavior: 'smooth', block: 'start' });
  host.querySelector('[data-alert-snooze]').onclick = () => {
    const until = Date.now() + state.settings.snoozeMin * 60000;
    overdue.forEach(t => { state.tasks[t.key] = Object.assign({}, state.tasks[t.key] || {}, { status: 'pending', snoozeUntil: until }); });
    saveState(); renderAlertHost(); renderDashboard();
    toast(`💤 ${overdue.length} exercise(s) snoozed until ${new Date(until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Still pending.`, '');
  };
}

/* ---------- Excuses ---------- */
const EXCUSES = {
  calm: ['Your knee isn’t going to fix itself.', 'Future you says thanks in advance.', 'Small sets. Done properly. That’s the whole trick.', 'You don’t need motivation. You need a system that refuses to let you forget.'],
  due: ['Still scrolling? Your rehab is waiting.', 'Congratulations on mastering procrastination. Now: heel props.', 'Your future self is judging you — kindly, but judging.', '“I’ll do it later” is not a rehabilitation programme.'],
  psycho: ['Your knee has filed a formal complaint.', 'The exercise is still there. It lives there now. Visit it.', 'You still haven’t completed today’s rehabilitation. Episode 47 of forgetting.', 'At this point the quad set is doing YOUR reps: waiting.'],
};
let excuseIdx = 0, excuseTimer = null;
function currentExcusePool() {
  const s = dayStats(todayKey());
  const overdue = s.tasks.filter(isOverdue).length;
  const maxLvl = s.tasks.reduce((m, t) => Math.max(m, (taskState(t).notifiedLevel || 0)), 0);
  if (overdue === 0) return { pool: EXCUSES.calm, label: 'Overdue load: calm. For now.' };
  if (maxLvl >= 3 || overdue >= 3) return { pool: EXCUSES.psycho, label: `${overdue} overdue and escalating. The sarcasm is now load-bearing.` };
  return { pool: EXCUSES.due, label: `${overdue} overdue. Friendly-ish. Briefly.` };
}
function renderExcuse() {
  const { pool, label } = currentExcusePool();
  excuseIdx = excuseIdx % pool.length;
  $('excuseText').textContent = `“${pool[excuseIdx]}”`;
  $('excuseSub').textContent = label;
  $('excuseDots').innerHTML = pool.map((_, i) => `<span class="${i === excuseIdx ? 'on' : ''}"></span>`).join('');
}

/* ---------- Dashboard ---------- */
function nextTaskInfo() {
  const tasks = tasksForDate(todayKey()).filter(t => taskState(t).status === 'pending');
  const now = new Date(); const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const overdue = tasks.filter(t => minutesOf(t.time) <= nowMin);
  if (overdue.length) return { kind: 'overdue', task: overdue.sort((a, b) => a.time.localeCompare(b.time))[0] };
  const upcoming = tasks.filter(t => minutesOf(t.time) > nowMin).sort((a, b) => a.time.localeCompare(b.time));
  if (upcoming.length) return { kind: 'upcoming', task: upcoming[0] };
  return { kind: 'none', task: null };
}
function renderCountdown() {
  const el = $('liveCountdown'), label = $('nextExerciseLabel');
  el.classList.remove('overdue', 'done');
  const info = nextTaskInfo(); const s = dayStats(todayKey());
  if (s.total > 0 && s.pending === 0) {
    el.textContent = 'DONE'; el.classList.add('done');
    label.textContent = 'Everything scheduled today is complete. Knee: impressed.';
    $('statNextTime').textContent = '—'; return;
  }
  if (!info.task) {
    el.textContent = '—';
    label.textContent = 'No upcoming exercise scheduled. Add a slot in Schedule.';
    $('statNextTime').textContent = '—'; return;
  }
  const ex = exById(info.task.exerciseId);
  $('statNextTime').textContent = info.task.time;
  if (info.kind === 'overdue') {
    el.textContent = 'OVERDUE'; el.classList.add('overdue');
    label.textContent = `${ex ? ex.name : ''} was due at ${info.task.time} (${info.task.slotLabel}) and is still pending.`;
  } else {
    const now = new Date(); let diff = (minutesOf(info.task.time) - (now.getHours() * 60 + now.getMinutes())) * 60 - now.getSeconds();
    if (diff < 0) diff = 0;
    el.textContent = fmtClock(diff);
    label.textContent = `${ex ? ex.name : ''} · ${info.task.slotLabel} at ${info.task.time}`;
  }
}
function renderDashboard() {
  const s = dayStats(todayKey());
  const C = 527.8;
  $('progressRing').style.strokeDashoffset = String(C - (C * s.pct) / 100);
  $('todayPct').textContent = s.pct + '%';
  $('todayCount').textContent = s.total ? `${s.done} of ${s.total} done` : 'nothing scheduled';
  $('statRemaining').textContent = s.pending;
  $('statConsistency').textContent = consistencyScore() + '%';
  const streak = computeStreak();
  if (streak > state.bestStreak) { state.bestStreak = streak; }
  $('statStreak').textContent = streak;
  $('statSessions').textContent = state.sessions.length;
  const lv = levelInfo();
  $('statXP').textContent = state.xp; $('statLevel').textContent = lv.level;
  $('xpBarFill').style.width = lv.pctSeg + '%';
  $('xpLabel').textContent = `${lv.into} / ${lv.need} XP`;
  $('todayDateLabel').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  // status chip
  const odCount = s.tasks.filter(isOverdue).length;
  const chip = $('statusChip'); chip.classList.remove('warn', 'bad');
  const chipText = chip.querySelector('span:last-child');
  if (!s.total) { chip.classList.add('warn'); chipText.textContent = 'Nothing scheduled'; }
  else if (odCount) { chip.classList.add('bad'); chipText.textContent = `${odCount} overdue`; }
  else if (s.pct === 100) { chipText.textContent = 'Perfect day'; }
  else { chipText.textContent = 'On track'; }
  renderCountdown(); renderExcuse(); renderAlertHost();
  // Upcoming reminders
  const upcoming = s.tasks.filter(t => taskState(t).status === 'pending').sort((a, b) => a.time.localeCompare(b.time)).slice(0, 6);
  $('upcomingList').innerHTML = upcoming.length ? upcoming.map(t => {
    const ex = exById(t.exerciseId); const od = isOverdue(t); const st = taskState(t);
    const snoozed = st.snoozeUntil && Date.now() < st.snoozeUntil;
    return `<li><span>${esc(ex ? ex.emoji : '•')} <b>${esc(ex ? ex.name : '?')}</b><br><small class="muted">${esc(t.slotLabel)} · ${t.time}${snoozed ? ' · snoozed till ' + new Date(st.snoozeUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</small></span><span class="badge ${od ? '' : 'wait'}">${od ? 'DUE' : 'NEXT'}</span></li>`;
  }).join('') : '<li><span class="muted">No pending reminders today. Suspiciously peaceful.</span></li>';
  // Mission / tasks grouped by slot
  $('missionSummary').textContent = s.total ? `${s.done}/${s.total} · ${s.pct}%` : 'unscheduled';
  $('missionBar').style.width = s.pct + '%';
  const noTasks = $('noTasks'); const wrap = $('taskGroups');
  if (!s.total) { noTasks.classList.remove('hidden'); wrap.innerHTML = ''; }
  else {
    noTasks.classList.add('hidden');
    const groups = [];
    for (const t of s.tasks) { if (!groups.find(g => g.slotId === t.slotId)) groups.push({ slotId: t.slotId, label: t.slotLabel, time: t.time, items: [] }); groups.find(g => g.slotId === t.slotId).items.push(t); }
    wrap.innerHTML = groups.map(g => `
      <div class="task-group">
        <div class="slot-heading"><span class="slot-time-badge">${g.time}</span><h3>${esc(g.label)}</h3><span class="slot-progress">${g.items.filter(t => taskState(t).status === 'done').length}/${g.items.length} done</span></div>
        <div class="task-list">${g.items.map(t => taskRowHTML(t)).join('')}</div>
      </div>`).join('');
  }
  // Achievements & challenges
  $('achievementGrid').innerHTML = ACHIEVEMENTS.map(a => {
    const un = state.achievements[a.id];
    return `<div class="ach ${un ? 'unlocked' : ''}"><b>${a.icon} ${a.name}</b><small>${esc(a.desc)}</small>${un ? `<div class="ach-meta">Unlocked ${new Date(un).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div>` : ''}</div>`;
  }).join('');
  $('challengeList').innerHTML = challenges().map(c => {
    const p = clamp(Math.round((c.cur / c.max) * 100), 0, 100);
    return `<div class="challenge"><div class="challenge-top"><b>${esc(c.label)}</b><span>${Math.min(c.cur, c.max)}/${c.max}${c.cur >= c.max ? ' ✓' : ''}</span></div><div class="challenge-bar"><div style="width:${p}%"></div></div></div>`;
  }).join('');
  bindTaskButtons();
}
function taskRowHTML(t) {
  const ex = exById(t.exerciseId); if (!ex) return '';
  const st = taskState(t); const od = isOverdue(t);
  const snoozed = st.snoozeUntil && Date.now() < st.snoozeUntil;
  let badge = '', primary = '', moreItems = '';
  if (st.status === 'done') {
    badge = '<span class="badge ok">DONE</span>';
    moreItems = `<button class="menu-item" data-task-redo="${esc(t.key)}">Redo exercise</button><button class="menu-item" data-task-undo="${esc(t.key)}">Undo completion</button>`;
  } else if (st.status === 'skipped') {
    badge = '<span class="badge wait">SKIPPED</span>';
    moreItems = `<button class="menu-item" data-task-undo="${esc(t.key)}">Undo skip</button>`;
  } else {
    badge = od ? '<span class="badge">OVERDUE</span>' : (snoozed ? '<span class="badge wait">SNOOZED</span>' : '');
    primary = `<button class="tbtn go" data-task-start="${esc(t.key)}"><svg class="play-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5Z"/></svg><span class="bt-label">Start</span></button>
      <button class="tbtn doneb icon-only" data-task-done="${esc(t.key)}" title="Mark done (as prescribed)" aria-label="Mark done">✓</button>`;
    moreItems = `<button class="menu-item" data-task-snooze="${esc(t.key)}">💤 Snooze ${state.settings.snoozeMin} min</button>
      <button class="menu-item" data-task-resched="${esc(t.key)}">↷ Push back 1 hour</button>
      <button class="menu-item danger" data-task-skip="${esc(t.key)}">Skip today</button>`;
  }
  const menu = moreItems ? `<details class="more"><summary aria-label="More actions">⋯</summary><div class="menu">${moreItems}</div></details>` : '';
  const setInfo = st.setsDone ? ` · ${st.setsDone} set${st.setsDone > 1 ? 's' : ''} logged` : '';
  const doneAt = st.status === 'done' && st.doneAt ? ` · ${new Date(st.doneAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : '';
  return `<div class="task-row ${st.status} ${od ? 'overdue' : ''}">
    <div class="task-emoji">${esc(ex.emoji || '🦵')}</div>
    <div class="task-meta">
      <div class="task-title"><b>${esc(ex.name)}</b> ${badge}</div>
      <div class="task-sub">${esc(prescriptionLine(ex))} · ${esc(ex.reminderFreq || '')}${setInfo}${doneAt}</div>
    </div>
    <div class="task-actions">${primary}${menu}</div>
  </div>`;
}
function markTask(taskKeyStr, status, opts = {}) {
  const st = Object.assign({}, state.tasks[taskKeyStr] || {}, { status });
  if (status === 'done') { st.doneAt = Date.now(); st.snoozeUntil = null; }
  if (opts.setsDone != null) st.setsDone = opts.setsDone;
  if (status === 'pending') { delete st.doneAt; }
  state.tasks[taskKeyStr] = st; saveState();
}
function logExercise(exerciseId, status, setsDone, via, xpGain) {
  const ex = exById(exerciseId);
  state.log.push({ id: uid(), date: todayKey(), at: new Date().toISOString(), exerciseId, name: ex ? ex.name : 'Exercise', status, setsDone, via, xp: xpGain });
  if (xpGain) awardXP(xpGain);
  saveState();
}
function bindTaskButtons() {
  $$('[data-task-start]').forEach(b => b.onclick = () => {
    const t = tasksForDate(todayKey()).find(x => x.key === b.dataset.taskStart); if (!t) return;
    startPsychoFromTask(t);
  });
  $$('[data-task-done]').forEach(b => b.onclick = async () => {
    const t = tasksForDate(todayKey()).find(x => x.key === b.dataset.taskDone); if (!t) return;
    const ex = exById(t.exerciseId);
    if (!(await confirmAction('Mark complete?', `Mark “${ex ? ex.name : ''}” as completed as prescribed (controlled, pain-free)? This awards 40 XP. If you forked it / stopped early, use Start and choose “Partially”.`, '✓ Yes, completed'))) return;
    markTask(t.key, 'done', { setsDone: ex ? ex.sets : 0 });
    logExercise(t.exerciseId, 'done', ex ? ex.sets : 0, 'manual', 40);
    afterCompletion('Exercise logged. The streak lives another day. 🦵');
  });
  $$('[data-task-snooze]').forEach(b => b.onclick = () => snoozeTask(b.dataset.taskSnooze, state.settings.snoozeMin));
  $$('[data-task-resched]').forEach(b => b.onclick = () => snoozeTask(b.dataset.taskResched, 60, true));
  $$('[data-task-skip]').forEach(b => b.onclick = async () => {
    const t = tasksForDate(todayKey()).find(x => x.key === b.dataset.taskSkip); if (!t) return;
    const ex = exById(t.exerciseId);
    if (!(await confirmAction('Skip this exercise?', `Skip “${ex ? ex.name : ''}” for today? It won’t award XP, and today’s percentage counts it as not done. Your call — consciously.` , 'Skip it'))) return;
    markTask(t.key, 'skipped'); if (computeStreak() > state.bestStreak) state.bestStreak = computeStreak(); saveState();
    toast('Skipped. It’ll be back tomorrow, wearing a fake moustache.', ''); renderAll();
  });
  $$('[data-task-undo]').forEach(b => b.onclick = () => {
    const t = tasksForDate(todayKey()).find(x => x.key === b.dataset.taskUndo);
    const wasDone = t && taskState(t).status === 'done';
    markTask(b.dataset.taskUndo, 'pending');
    if (wasDone) { // revoke the completion's XP + log so undo can't be farmed
      state.xp = Math.max(0, state.xp - 40);
      for (let i = state.log.length - 1; i >= 0; i--) { if (state.log[i].exerciseId === t.exerciseId && state.log[i].status === 'done' && state.log[i].xp === 40) { state.log.splice(i, 1); break; } }
      saveState();
    }
    toast('Back to pending. Accountability restored.', ''); renderAll();
  });
  $$('[data-task-redo]').forEach(b => b.onclick = () => { const t = tasksForDate(todayKey()).find(x => x.key === b.dataset.taskRedo); if (t) startPsychoFromTask(t, true); });
}
function snoozeTask(key, mins, isReschedule = false) {
  const st = Object.assign({}, state.tasks[key] || { status: 'pending' }, { status: 'pending', snoozeUntil: Date.now() + mins * 60000 });
  state.tasks[key] = st; saveState();
  const till = new Date(st.snoozeUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  toast(isReschedule ? `↷ Rescheduled to ${till}. Still pending — future you has been notified by us, rudely.` : `💤 Snoozed until ${till}. Still pending — snooze is not done.`, '');
  checkReminders(); renderAll();
}
function afterCompletion(msg) {
  checkAchievements(true);
  const s = dayStats(todayKey());
  if (s.total > 0 && s.pct === 100) { toast('🎉 PERFECT DAY — 100% of today’s rehab done. NO EXCUSES unlocked territory.', 'good'); fireConfetti(); }
  else toast(msg, 'good');
  saveState(); renderAll();
}

/* ---------- Exercises library ---------- */
function filteredExercises() {
  const q = ($('exerciseSearch').value || '').toLowerCase().trim();
  const type = $('exerciseFilterType').value, status = $('exerciseFilterStatus').value;
  return state.exercises.filter(ex => {
    if (q && !(ex.name + ' ' + ex.category + ' ' + (ex.desc || []).join(' ')).toLowerCase().includes(q)) return false;
    if (type && ex.type !== type) return false;
    if (status === 'active' && !ex.active) return false;
    if (status === 'paused' && ex.active) return false;
    return true;
  });
}
function renderProgrammes() {
  const prog = activeProgramme();
  $('programmeChips').innerHTML = state.programmes.map(p => `<button class="chip ${p.id === (prog && prog.id) ? 'active' : ''}" data-prog="${esc(p.id)}">${esc(p.name)} <small>· ${p.exerciseIds.length} exercises</small></button>`).join('');
  $$('[data-prog]').forEach(b => b.onclick = () => { state.activeProgrammeId = b.dataset.prog; saveState(); renderProgrammes(); toast(`Active programme: ${activeProgramme().name}`, 'good'); });
  $('programmeDesc').textContent = prog ? prog.desc || '' : 'No programme selected.';
}
function renderExercises() {
  const list = filteredExercises();
  $('exerciseCountLabel').textContent = `${list.length} shown · ${state.exercises.filter(e => e.active).length} active / ${state.exercises.length} total`;
  $('noExercises').classList.toggle('hidden', list.length > 0);
  const prog = activeProgramme();
  $('exerciseGrid').innerHTML = list.map(ex => {
    const inProg = prog && prog.exerciseIds.includes(ex.id);
    const est = estMinutes(ex);
    return `<article class="ex-card ${ex.active ? '' : 'paused'}" draggable="true" data-excard="${esc(ex.id)}" title="Drag to reorder">
      <div class="ex-preview">${ex.imageUrl ? `<img src="${esc(ex.imageUrl)}" alt="${esc(ex.name)}" onerror="this.remove()">` : esc(ex.emoji || '🦵')}
        <span class="ex-status ${ex.active ? '' : 'paused'}">${ex.active ? 'Active' : 'Paused'}</span>
      </div>
      <div class="ex-content">
        <p class="ex-cat">${esc(ex.category || 'General')}</p>
        <h3>${esc(ex.name)}</h3>
        <div class="ex-chips">
          <span>${esc(prescriptionLine(ex))}</span>
          <span>~${est} min</span>
          <span>🔔 ${esc(ex.reminderFreq || '—')}</span>
          ${inProg ? '<span>In programme</span>' : ''}
        </div>
        <p class="ex-desc">${(ex.desc || []).length ? esc(ex.desc[0]) : 'No instructions saved yet — edit to add your physio’s steps.'}</p>
        <div class="ex-actions">
          <button class="tbtn go" data-ex-start="${esc(ex.id)}" ${ex.active ? '' : 'disabled title="Paused — resume to start"'}>▶ Timer</button>
          <button class="tbtn icon-only" data-ex-edit="${esc(ex.id)}" title="Edit exercise" aria-label="Edit exercise"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 6.5 3 3"/></svg></button>
          <details class="more"><summary aria-label="More actions">⋯</summary><div class="menu">
            <button class="menu-item" data-ex-dup="${esc(ex.id)}">Duplicate</button>
            <button class="menu-item" data-ex-toggle="${esc(ex.id)}">${ex.active ? 'Pause exercise' : 'Resume exercise'}</button>
            ${ex.videoUrl ? `<a class="menu-item" href="${esc(ex.videoUrl)}" target="_blank" rel="noopener">Watch video</a>` : ''}
            <button class="menu-item danger" data-ex-del="${esc(ex.id)}">Delete exercise</button>
          </div></details>
        </div>
      </div>
    </article>`;
  }).join('');
  // actions
  $$('[data-ex-start]').forEach(b => b.onclick = () => startSingleExercise(b.dataset.exStart));
  $$('[data-ex-edit]').forEach(b => b.onclick = () => openExerciseForm(b.dataset.exEdit));
  $$('[data-ex-dup]').forEach(b => b.onclick = () => duplicateExercise(b.dataset.exDup));
  $$('[data-ex-toggle]').forEach(b => b.onclick = () => { const ex = exById(b.dataset.exToggle); ex.active = !ex.active; saveState(); renderAll(); toast(ex.active ? `▶ “${ex.name}” resumed.` : `⏸ “${ex.name}” paused — it won’t appear in new schedule picks.`, ''); });
  $$('[data-ex-del]').forEach(b => b.onclick = async () => {
    const ex = exById(b.dataset.exDel); if (!ex) return;
    if (!(await confirmAction('Delete exercise?', `Delete “${ex.name}” permanently? It will be removed from programmes and future schedules. Past history entries keep the name.`, 'Delete'))) return;
    state.exercises = state.exercises.filter(e => e.id !== ex.id);
    state.programmes.forEach(p => p.exerciseIds = p.exerciseIds.filter(id => id !== ex.id));
    state.schedule.forEach(s => s.exerciseIds = s.exerciseIds.filter(id => id !== ex.id));
    refreshTodaySnapshot(); saveState(); renderAll(); toast('Deleted. Its reps haunt someone else now.', '');
  });
  // drag reorder
  let dragId = null;
  $$('[data-excard]').forEach(card => {
    card.addEventListener('dragstart', e => { dragId = card.dataset.excard; card.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
    card.addEventListener('dragover', e => { e.preventDefault(); });
    card.addEventListener('drop', e => {
      e.preventDefault();
      const targetId = card.dataset.excard; if (!dragId || dragId === targetId) return;
      const from = state.exercises.findIndex(x => x.id === dragId), to = state.exercises.findIndex(x => x.id === targetId);
      const [moved] = state.exercises.splice(from, 1); state.exercises.splice(to, 0, moved);
      saveState(); renderExercises(); toast('Reordered. Order saved.', 'good');
    });
  });
}
function duplicateExercise(id) {
  const ex = exById(id); if (!ex) return;
  const copy = JSON.parse(JSON.stringify(ex)); copy.id = uid(); copy.name = ex.name + ' (copy)';
  const idx = state.exercises.findIndex(e => e.id === id); state.exercises.splice(idx + 1, 0, copy);
  saveState(); renderAll(); toast(`Duplicated as “${copy.name}”. Edit it into whatever your physio demands.`, 'good');
}
function openExerciseForm(id = null) {
  const ex = id ? exById(id) : null;
  $('exerciseModalTitle').textContent = ex ? 'Edit exercise' : 'Add new exercise';
  $('fId').value = ex ? ex.id : '';
  $('fName').value = ex ? ex.name : '';
  $('fEmoji').value = ex ? (ex.emoji || '') : '🦵';
  $('fCategory').value = ex ? (ex.category || '') : '';
  $('fImageUrl').value = ex ? (ex.imageUrl || '') : '';
  $('fVideoUrl').value = ex ? (ex.videoUrl || '') : '';
  $('fReminderFreq').value = ex ? (ex.reminderFreq || '2–3× daily') : '2–3× daily';
  $('fType').value = ex ? ex.type : 'reps';
  $('fSets').value = ex ? ex.sets : 3;
  $('fReps').value = ex ? ex.reps : 10;
  $('fHoldSec').value = ex ? (ex.holdSec || 0) : 0;
  $('fWorkSec').value = ex ? (ex.workSec || 60) : 60;
  $('fRestSec').value = ex ? ex.restSec : 30;
  $('fEstMin').value = ex ? (ex.estMin || 0) : 0;
  $('fDesc').value = ex ? (ex.desc || []).join('\n') : '';
  $('fNotes').value = ex ? (ex.notes || '') : '';
  $('fActive').value = ex ? (ex.active ? '1' : '0') : '1';
  $('exerciseModal').classList.remove('hidden');
  setTimeout(() => $('fName').focus(), 60);
}
function closeModal(id) { $(id).classList.add('hidden'); }
function submitExerciseForm(e) {
  e.preventDefault();
  const id = $('fId').value || uid();
  const data = {
    id,
    name: $('fName').value.trim(),
    emoji: $('fEmoji').value.trim() || '🦵',
    category: $('fCategory').value.trim(),
    imageUrl: $('fImageUrl').value.trim(),
    videoUrl: $('fVideoUrl').value.trim(),
    reminderFreq: $('fReminderFreq').value,
    type: $('fType').value,
    sets: clamp(parseInt($('fSets').value, 10) || 1, 1, 20),
    reps: clamp(parseInt($('fReps').value, 10) || 0, 0, 500),
    holdSec: clamp(parseInt($('fHoldSec').value, 10) || 0, 0, 600),
    workSec: clamp(parseInt($('fWorkSec').value, 10) || 60, 5, 7200),
    restSec: clamp(parseInt($('fRestSec').value, 10) || 0, 0, 900),
    estMin: clamp(parseInt($('fEstMin').value, 10) || 0, 0, 1000),
    desc: $('fDesc').value.split('\n').map(s => s.trim()).filter(Boolean),
    notes: $('fNotes').value.trim(),
    active: $('fActive').value === '1',
  };
  if (!data.name) { toast('Give the exercise a name — even “that knee thing” counts.', 'bad'); return; }
  if (data.type === 'reps' && data.reps < 1) { toast('Repetition exercise needs at least 1 rep per set.', 'bad'); return; }
  const idx = state.exercises.findIndex(x => x.id === id);
  if (idx >= 0) state.exercises[idx] = data;
  else {
    state.exercises.push(data);
    const prog = activeProgramme(); if (prog && !prog.exerciseIds.includes(id)) prog.exerciseIds.push(id);
  }
  saveState(); closeModal('exerciseModal'); renderAll();
  toast(`💪 “${data.name}” saved — ${prescriptionLine(data)} · ~${estMinutes(data)} min.`, 'good');
}

/* ---------- Schedule ---------- */
function slotEmoji(label) {
  const l = (label || '').toLowerCase();
  if (l.includes('morning') || l.includes('am')) return '🌅';
  if (l.includes('afternoon') || l.includes('noon')) return '☀️';
  if (l.includes('evening') || l.includes('night') || l.includes('pm')) return '🌆';
  return '⏱️';
}
function renderSchedule() {
  $('slotList').innerHTML = state.schedule.map(slot => `
    <article class="card slot-card" data-slot="${esc(slot.id)}">
      <div class="slot-head">
        <label class="slot-title-head">
          <span class="slot-emoji" aria-hidden="true">${slotEmoji(slot.label)}</span>
          <span class="slot-name-time">
            <input type="text" class="slot-label" value="${esc(slot.label)}" maxlength="30" aria-label="Slot label">
            <input type="time" class="slot-time" value="${esc(slot.time)}" aria-label="Slot time">
          </span>
        </label>
        <div class="slot-controls">
          <span class="slot-count">${slot.exerciseIds.length} exercise${slot.exerciseIds.length === 1 ? '' : 's'}</span>
          <label class="switch" title="Enable / disable this slot"><input type="checkbox" class="slot-enabled" ${slot.enabled ? 'checked' : ''} aria-label="Slot enabled"><i></i></label>
          <details class="more"><summary aria-label="Slot actions">⋯</summary><div class="menu"><button class="menu-item danger slot-delete">Delete slot</button></div></details>
        </div>
      </div>
      <div class="exercise-picker">
        ${state.exercises.map(ex => `
          <label class="pick ${slot.exerciseIds.includes(ex.id) ? 'checked' : ''}">
            <input type="checkbox" class="slot-ex" value="${esc(ex.id)}" ${slot.exerciseIds.includes(ex.id) ? 'checked' : ''}>
            <span class="box" aria-hidden="true"></span>
            <span class="pick-name">${esc(ex.emoji || '🦵')} ${esc(ex.name)}</span>
            ${ex.active ? '' : '<small>paused</small>'}
          </label>`).join('')}
      </div>
    </article>`).join('') || '<div class="empty card"><h3>No time slots yet.</h3><p>Add Morning / Afternoon / Evening — your knee is punctual, be like your knee.</p></div>';
  $$('[data-slot]').forEach(card => {
    const slot = state.schedule.find(s => s.id === card.dataset.slot); if (!slot) return;
    card.querySelector('.slot-label').addEventListener('change', ev => {
      slot.label = ev.target.value.trim() || 'Slot';
      card.querySelector('.slot-emoji').textContent = slotEmoji(slot.label);
      refreshTodaySnapshot(); saveState(); renderAll();
    });
    card.querySelector('.slot-time').addEventListener('change', ev => { slot.time = ev.target.value || '08:00'; refreshTodaySnapshot(); saveState(); renderAll(); });
    card.querySelector('.slot-enabled').addEventListener('change', ev => { slot.enabled = ev.target.checked; refreshTodaySnapshot(); saveState(); renderDashboard(); });
    card.querySelector('.slot-delete').onclick = async () => {
      if (!(await confirmAction('Delete time slot?', `Delete “${slot.label}” (${slot.time})? Its exercises move to no slot — today’s snapshot will regenerate without it.`, 'Delete slot'))) return;
      state.schedule = state.schedule.filter(s => s.id !== slot.id); refreshTodaySnapshot(); saveState(); renderAll(); toast('Slot deleted.', '');
    };
    card.querySelectorAll('.slot-ex').forEach(cb => cb.addEventListener('change', () => {
      cb.closest('.pick').classList.toggle('checked', cb.checked);
      slot.exerciseIds = Array.from(card.querySelectorAll('.slot-ex:checked')).map(x => x.value);
      card.querySelector('.slot-count').textContent = `${slot.exerciseIds.length} exercise${slot.exerciseIds.length === 1 ? '' : 's'}`;
      refreshTodaySnapshot(); saveState(); renderDashboard();
    }));
  });
}
function addSlot() {
  const now = new Date(); now.setMinutes(now.getMinutes() + 60);
  const time = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  const prog = activeProgramme();
  state.schedule.push({ id: uid(), label: 'Custom slot', time, enabled: true, exerciseIds: prog ? [...prog.exerciseIds] : state.exercises.filter(e => e.active).map(e => e.id) });
  state.schedule.sort((a, b) => a.time.localeCompare(b.time));
  refreshTodaySnapshot(); saveState(); renderAll();
  toast('🗓 New slot added — set its time and tick its exercises.', 'good');
}

/* ---------- Progress ---------- */
function renderProgress() {
  $('pSessions').textContent = state.sessions.length;
  $('pCompletions').textContent = state.log.filter(l => l.status === 'done').length;
  $('pBestStreak').textContent = state.bestStreak + (state.bestStreak === 1 ? ' day' : ' days');
  // last 7 days
  const days = Array.from({ length: 7 }, (_, i) => addDaysKey(todayKey(), -6 + i));
  const stats = days.map(d => dayStats(d));
  const avg = stats.filter(s => s.total > 0);
  $('pWeekAvg').textContent = avg.length ? Math.round(avg.reduce((a, s) => a + s.pct, 0) / avg.length) + '%' : '—';
  $('weekChart').innerHTML = days.map((d, i) => {
    const s = stats[i]; const dt = keyToDate(d);
    const lbl = d === todayKey() ? 'Today' : dt.toLocaleDateString(undefined, { weekday: 'narrow' });
    return `<div class="bar-col"><b>${s.total ? s.pct + '%' : '—'}</b><div class="bar-track"><div class="bar-fill ${s.pct === 100 ? 'full' : ''}" style="height:${s.pct}%"></div></div><small>${lbl}<br>${dt.getDate()}/${dt.getMonth() + 1}</small></div>`;
  }).join('');
  const thisWeekAvg = avg.length ? Math.round(avg.reduce((a, s) => a + s.pct, 0) / avg.length) : 0;
  const prevDays = Array.from({ length: 7 }, (_, i) => addDaysKey(todayKey(), -13 + i));
  const prev = prevDays.map(d => dayStats(d)).filter(s => s.total > 0);
  const prevAvg = prev.length ? Math.round(prev.reduce((a, s) => a + s.pct, 0) / prev.length) : null;
  $('weekCompare').textContent = prevAvg === null
    ? 'Last-7-days consistency vs previous week will appear once there’s a previous week of data. Showing up today starts that clock.'
    : `This week (scheduled days): ${thisWeekAvg}% · Previous week: ${prevAvg}% → ${thisWeekAvg >= prevAvg ? '📈 trending up — keep the system fed.' : '📉 trending down — shrink the session, don’t skip it.'}`;
  // month calendar
  const now = new Date(); const y = now.getFullYear(), m = now.getMonth();
  $('monthLabel').textContent = now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const firstDow = (new Date(y, m, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  let cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span class="dow">${d}</span>`).join('');
  for (let i = 0; i < firstDow; i++) cells += '<div class="mcell empty-cell"></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const k = `${y}-${pad2(m + 1)}-${pad2(d)}`; const s = dayStats(k);
    let cls = 'miss', sub = '';
    if (s.total > 0) { cls = s.pct === 100 ? 'full' : s.pct >= 50 ? 'half' : s.pct > 0 ? 'some' : 'none'; sub = s.pct + '%'; }
    cells += `<div class="mcell ${cls} ${k === todayKey() ? 'today' : ''}" title="${k}: ${s.total ? s.done + '/' + s.total + ' done (' + s.pct + '%)' : 'nothing scheduled'}">${d}<small>${sub}</small></div>`;
  }
  $('monthCalendar').innerHTML = cells;
  // health
  const sortedHealth = [...state.health].sort((a, b) => a.date.localeCompare(b.date));
  const last7 = sortedHealth.slice(-7);
  if (last7.length) {
    const W = 520, H = 110, pad = 16;
    const pt = (i, v) => [pad + i * ((W - pad * 2) / Math.max(1, last7.length - 1)), H - 14 - (v / 10) * (H - 34)];
    const painPts = last7.map((h, i) => pt(i, h.pain).join(',')).join(' ');
    const swellPts = last7.map((h, i) => pt(i, h.swelling).join(',')).join(' ');
    $('healthChartWrap').innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;margin-top:12px" role="img" aria-label="Pain and swelling trend">
      <polyline points="${painPts}" fill="none" stroke="#ff3b5c" stroke-width="3" stroke-linejoin="round"/>${last7.map((h, i) => { const p = pt(i, h.pain); return `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#ff3b5c"/>`; }).join('')}
      <polyline points="${swellPts}" fill="none" stroke="#00c2ff" stroke-width="3" stroke-linejoin="round"/>${last7.map((h, i) => { const p = pt(i, h.swelling); return `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#00c2ff"/>`; }).join('')}
      </svg><div class="micro"><span style="color:#ff3b5c">● Pain</span> &nbsp; <span style="color:#00c2ff">● Swelling</span> — last ${last7.length} check-in(s). Rising trends are physio-call material, not push-through material.</div>`;
  } else $('healthChartWrap').innerHTML = '<p class="micro" style="margin-top:12px">No check-ins yet. Log pain/swelling above — trends beat memory.</p>';
  $('healthList').innerHTML = [...sortedHealth].reverse().slice(0, 5).map(h => `<li><span><b>${esc(h.date)}</b> · Pain ${h.pain}/10 · Swelling ${h.swelling}/10 ${h.note ? '· ' + esc(h.note) : ''}</span></li>`).join('');
  // today note (don't clobber while focused)
  if (document.activeElement !== $('dayNote')) $('dayNote').value = state.dayNotes[todayKey()] || '';
  // history
  $('historyList').innerHTML = [...state.log].reverse().slice(0, 12).map(l => `<li><span style="display:flex;gap:9px;align-items:flex-start"><span class="dot"></span><span>${esc(l.name)}<br><small class="muted">${esc(l.date)} ${new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${esc(l.via || '')} · ${l.setsDone} set(s)</small></span></span><span class="badge ${l.status === 'done' ? 'ok' : 'wait'}">${l.status.toUpperCase()}${l.xp ? ' · +' + l.xp + ' XP' : ''}</span></li>`).join('') || '<li><span class="muted">No history yet. First session awaits its destiny.</span></li>';
}

/* ---------- Workout engine (single + Psycho Mode) ---------- */
const MOTIVATION = [
  'Motivation is a rumour. Systems rehab knees.',
  'Slow, controlled, pain-free. Ugly reps don’t count.',
  'Your knee called. It says: one more proper set.',
  'Discipline > mood. Mood is weather; this is climate.',
  'Future you is watching this set. Wave back.',
  'Tired is fine. Form-wrecked is not. Reset and go clean.',
];
const W = {
  open: false, queue: [], idx: 0, mode: 'psycho',
  ex: null, taskKey: null, set: 1, phase: 'ready', // ready|work|reps|rest|finished
  remaining: 0, elapsed: 0, running: false, repsInSet: 0,
  setsCompleted: 0, doneCountEx: 0, partialCountEx: 0,
  sessionDone: 0, sessionPartial: 0, sessionRecorded: false, sessionStartedAt: null,
  tickId: null, finishState: null,
};
const WO_C = 553;
function startSingleExercise(exId) {
  const ex = exById(exId); if (!ex) return;
  const task = tasksForDate(todayKey()).find(t => t.exerciseId === exId && taskState(t).status === 'pending') || null;
  openWorkout([{ exerciseId: exId, taskKey: task ? task.key : null }], 'single');
}
function startPsychoFromTask(task, force = false) {
  const tasks = tasksForDate(todayKey());
  let queue = tasks.filter(t => taskState(t).status === 'pending').map(t => ({ exerciseId: t.exerciseId, taskKey: t.key }));
  if (!queue.length) queue = tasks.map(t => ({ exerciseId: t.exerciseId, taskKey: t.key }));
  const startAt = queue.findIndex(q => q.taskKey === task.key);
  if (startAt > 0) queue = queue.slice(startAt).concat(queue.slice(0, startAt));
  if (!queue.length) { openWorkout([], 'psycho'); return; }
  openWorkout(queue, 'psycho');
}
function startPsychoFromDashboard() {
  const s = dayStats(todayKey());
  let queue = s.tasks.filter(t => taskState(t).status === 'pending').map(t => ({ exerciseId: t.exerciseId, taskKey: t.key }));
  if (!queue.length && s.tasks.length) { queue = s.tasks.map(t => ({ exerciseId: t.exerciseId, taskKey: t.key })); toast('Today’s list is already complete — Psycho Mode loaded it for a bonus run. No extra XP farming needed; consistency is the game.', ''); }
  if (!queue.length) {
    const prog = activeProgramme();
    const ids = (prog ? prog.exerciseIds : []).filter(id => { const e = exById(id); return e && e.active; });
    queue = ids.map(id => ({ exerciseId: id, taskKey: null }));
    if (!queue.length) { toast('No exercises to run. Create one in the Exercises tab first.', 'bad'); return; }
    toast('Nothing scheduled today — Psycho Mode loaded your active programme instead. Schedule it later so reminders can nag properly.', '');
  }
  openWorkout(queue, 'psycho');
}
function openWorkout(queue, mode) {
  if (!queue.length) { toast('No exercises in this run. Add some in Exercises / Schedule first.', 'bad'); return; }
  Object.assign(W, { open: true, queue, idx: 0, mode, sessionDone: 0, sessionPartial: 0, sessionRecorded: false, sessionStartedAt: Date.now(), finishState: null });
  $('workoutOverlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  loadQueueItem(0);
  window.scrollTo(0, 0);
}
function loadQueueItem(idx) {
  stopTick();
  const item = W.queue[idx]; const ex = exById(item.exerciseId);
  if (!ex) { advanceQueue(); return; }
  Object.assign(W, { idx, ex, taskKey: item.taskKey || null, set: 1, phase: 'ready', running: false, repsInSet: 0, setsCompleted: 0, elapsed: 0, finishState: null });
  W.remaining = ex.type === 'reps' ? 0 : (ex.workSec || 60);
  $('woFinishPanel').classList.add('hidden');
  $('woModeLabel').textContent = W.mode === 'psycho' ? 'PSYCHO MODE' : 'SINGLE EXERCISE';
  $('woCategory').textContent = ex.category || 'Rehabilitation';
  $('woTitle').textContent = ex.name;
  $('woInstructions').innerHTML = (ex.desc || []).map(d => `<li>${esc(d)}</li>`).join('') || '<li class="muted">No instructions saved — follow your physio’s version.</li>';
  $('woVideoWrap').innerHTML = ex.videoUrl ? `<p><a href="${esc(ex.videoUrl)}" target="_blank" rel="noopener" style="color:var(--cyan);font-weight:800">▶ Reference video</a></p>` : '';
  $('woMotivation').textContent = '“' + MOTIVATION[Math.floor(Math.random() * MOTIVATION.length)] + '”';
  setWoStatus(`Ready when you are. ${prescriptionLine(ex)} — controlled and pain-free.`);
  document.querySelector('.wo-howto').open = true;
  renderWorkout();
}
function setWoStatus(msg) { const el = $('woStatus'); if (el) el.textContent = msg; }
function curTotalForPhase() { return W.phase === 'rest' ? (W.ex.restSec || 0) : (W.ex.type === 'reps' ? 0 : (W.ex.workSec || 60)); }
function renderWorkout() {
  const ex = W.ex; if (!ex) return;
  const isTimed = ex.type !== 'reps';
  $('woReps').classList.toggle('hidden', ex.type === 'timed');
  $('woElapsed').textContent = ex.type === 'reps' ? `Elapsed ${fmtClock(W.elapsed)} · target ${ex.reps} reps this set${ex.holdSec ? ` · hold each rep ~${ex.holdSec}s` : ''}` : (ex.type === 'mixed' ? `Count reps as you go — target ${ex.reps}.` : '');
  $('repCountText').textContent = W.repsInSet;
  // timer text
  if (W.phase === 'reps') $('woTimerText').textContent = fmtClock(W.elapsed);
  else $('woTimerText').textContent = fmtClock(Math.max(0, W.remaining));
  const phaseLabel = { ready: 'READY', work: 'WORK', reps: 'YOUR PACE', rest: 'REST — BREATHE', finished: 'ALL SETS DONE' }[W.phase] || 'READY';
  $('woPhaseLabel').textContent = phaseLabel;
  $('woPhaseLabel').style.color = W.phase === 'rest' ? 'var(--amber)' : W.phase === 'finished' ? 'var(--green)' : 'var(--cyan)';
  $('woSetLabel').textContent = W.phase === 'rest' ? `Rest · set ${Math.min(W.set + 1, ex.sets)} next` : W.phase === 'finished' ? 'Nice work — confirm below' : `Set ${Math.min(W.set, ex.sets)} of ${ex.sets}`;
  // ring
  const ring = $('woRing'); ring.classList.toggle('resting', W.phase === 'rest'); ring.classList.toggle('done-ring', W.phase === 'finished');
  if (W.phase === 'reps') ring.style.strokeDashoffset = String(WO_C - WO_C * clamp(W.repsInSet / Math.max(1, ex.reps), 0, 1));
  else { const tot = curTotalForPhase() || 1; const frac = W.phase === 'ready' ? 0 : clamp(1 - W.remaining / tot, 0, 1); ring.style.strokeDashoffset = String(WO_C - WO_C * frac); }
  // set pills
  const completedPips = W.phase === 'rest' ? W.set : (W.phase === 'finished' ? ex.sets : W.set - 1);
  $('woSetPills').innerHTML = Array.from({ length: ex.sets }, (_, i) => `<span class="${i + 1 <= completedPips ? 'done' : (i + 1 === W.set && W.phase !== 'finished' ? 'current' : '')}">${i + 1}</span>`).join('');
  // buttons
  const main = $('woMainBtn');
  if (W.phase === 'ready') { main.textContent = '▶ START'; main.classList.remove('hidden'); }
  else if (W.running) { main.textContent = '⏸ PAUSE'; main.classList.remove('hidden'); }
  else if (W.phase === 'work' || W.phase === 'reps' || W.phase === 'rest') { main.textContent = '▶ RESUME'; main.classList.remove('hidden'); }
  else main.classList.add('hidden');
  const showComplete = (W.phase === 'work' || W.phase === 'reps') && !W.running ? true : (W.phase === 'reps');
  const showCompleteBtn = (W.phase === 'reps') || (W.phase === 'work');
  $('woCompleteSetBtn').classList.toggle('hidden', !showCompleteBtn);
  $('woCompleteSetBtn').textContent = ex.type === 'timed' ? '✓ Finish set early' : '✓ Complete set';
  $('woReset').classList.toggle('hidden', W.phase === 'finished');
  // session progress
  const totalQ = W.queue.length;
  $('woSessionBarFill').style.width = Math.round(((W.idx) / Math.max(1, totalQ)) * 100) + '%';
  $('woSessionCount').textContent = `${Math.min(W.idx + 1, totalQ)} / ${totalQ}`;
  $('woNextList').innerHTML = W.queue.slice(W.idx, W.idx + 4).map((q, i) => {
    const e2 = exById(q.exerciseId); if (!e2) return '';
    return `<div class="wo-next-item ${i === 0 ? 'current' : ''}"><span style="font-size:1.4rem">${esc(e2.emoji || '🦵')}</span><span><b>${esc(e2.name)}</b><br><small class="muted">${i === 0 ? 'Now showing' : 'Up next'} · ${esc(prescriptionLine(e2))}</small></span></div>`;
  }).join('') || '<p class="muted">Queue empty.</p>';
  const mins = W.sessionStartedAt ? Math.max(0, Math.round((Date.now() - W.sessionStartedAt) / 60000)) : 0;
  $('woSessionStats').innerHTML = `✅ Completed: <b>${W.sessionDone}</b><br>◐ Partial: <b>${W.sessionPartial}</b><br>⏱ Session time: <b>~${mins} min</b><br><span class="micro">XP this run: <b>${W.sessionDone * 40 + W.sessionPartial * 15}</b></span>`;
}
function stopTick() { if (W.tickId) { clearInterval(W.tickId); W.tickId = null; } W.running = false; }
function startTick() {
  stopTick(); W.running = true;
  W.tickId = setInterval(() => {
    if (W.phase === 'reps') { W.elapsed++; }
    else if (W.phase === 'work' || W.phase === 'rest') {
      W.remaining--;
      if (W.remaining <= 0) { onPhaseTimerEnd(); return; }
    }
    renderWorkout();
  }, 1000);
  renderWorkout();
}
function onPhaseTimerEnd() {
  completionSound(); vibrateNow([220, 90, 220]);
  if (W.phase === 'work') { completeCurrentSet(true); }
  else if (W.phase === 'rest') { nextSet(); }
}
function beginCurrentSet() {
  const ex = W.ex;
  W.repsInSet = 0; W.elapsed = 0;
  if (ex.type === 'reps') { W.phase = 'reps'; setWoStatus('Counting your reps — smooth, controlled, pain-free range.'); }
  else { W.phase = 'work'; W.remaining = ex.workSec || 60; setWoStatus('Set running. Breathe, stay controlled — no forcing the range.'); }
  startTick();
}
function completeCurrentSet(fromTimer = false) {
  const ex = W.ex;
  stopTick();
  W.setsCompleted = Math.max(W.setsCompleted, W.set);
  if (!fromTimer) { beep(1174, .15); }
  if (W.set >= ex.sets) { finishExercise(); return; }
  if ((ex.restSec || 0) > 0) {
    W.phase = 'rest'; W.remaining = ex.restSec; // set increments after rest
    setWoStatus(`Set ${W.setsCompleted} logged. Rest ${ex.restSec}s — shake it out, stay pain-free.`);
    startTick(); renderWorkout();
  } else nextSet();
}
function nextSet() {
  stopTick();
  W.set++;
  W.repsInSet = 0; W.elapsed = 0;
  if (W.ex.type === 'reps') W.phase = 'reps'; else { W.phase = 'work'; W.remaining = W.ex.workSec || 60; }
  setWoStatus(`Set ${W.set} of ${W.ex.sets}. Reset, breathe, go clean.`);
  $('woMotivation').textContent = '“' + MOTIVATION[Math.floor(Math.random() * MOTIVATION.length)] + '”';
  startTick(); renderWorkout();
}
function finishExercise() {
  stopTick(); W.phase = 'finished'; W.running = false;
  completionSound(); vibrateNow([250, 100, 250, 100, 400]);
  $('woFinishEmoji').textContent = '🎉';
  $('woFinishTitle').textContent = `${W.ex.name} — all ${W.ex.sets} set(s) done!`;
  $('woFinishText').textContent = `Prescription: ${prescriptionLine(W.ex)}. Be honest with the next question — consistency and safety earn XP here, not grinding.`;
  $('woAskBlock').classList.remove('hidden'); $('woFinishContinue').classList.add('hidden');
  $('woFinishPanel').classList.remove('hidden');
  renderWorkout();
}
function resolveFinish(kind) {
  const ex = W.ex; if (!ex) return;
  W.finishState = kind;
  if (kind === 'yes') {
    W.sessionDone++;
    const alreadyDone = !!(W.taskKey && (state.tasks[W.taskKey] || {}).status === 'done');
    const xpGain = alreadyDone ? 0 : 40; // bonus re-runs log practice, but don't mint XP twice
    if (W.taskKey) markTask(W.taskKey, 'done', { setsDone: ex.sets });
    logExercise(ex.id, 'done', ex.sets, W.mode === 'psycho' ? 'psycho-mode' : 'single-timer', xpGain);
    toast(alreadyDone ? `✓ ${ex.name} completed again (practice — no double XP).` : `✓ +40 XP — ${ex.name} completed.`, 'good');
  } else if (kind === 'partial') {
    W.sessionPartial++;
    if (W.taskKey) { const st = Object.assign({}, state.tasks[W.taskKey] || {}, { status: 'pending', setsDone: W.setsCompleted }); state.tasks[W.taskKey] = st; }
    logExercise(ex.id, 'partial', W.setsCompleted, W.mode === 'psycho' ? 'psycho-mode' : 'single-timer', 15);
    toast(`◐ Partial logged (+15 XP) — ${ex.name} stays pending until fully done. No shame; honesty is the system.`, '');
  } else {
    if (W.taskKey) { const st = Object.assign({}, state.tasks[W.taskKey] || {}, { status: 'pending', setsDone: W.setsCompleted }); state.tasks[W.taskKey] = st; }
    logExercise(ex.id, 'stopped-pain', W.setsCompleted, W.mode === 'psycho' ? 'psycho-mode' : 'single-timer', 0);
    toast('🛑 Stopped due to pain — logged, 0 XP, session ending. Rest, and tell your physio. Stopping was the right rep.', 'bad');
  }
  checkAchievements(true); saveState();
  $('woAskBlock').classList.add('hidden');
  const cont = $('woFinishContinue'); cont.classList.remove('hidden');
  cont.textContent = kind === 'pain' ? 'End session & rest →' : (W.idx + 1 < W.queue.length && state.settings.autoNext ? 'Next exercise →' : (W.idx + 1 < W.queue.length ? 'Next exercise →' : 'Finish session 🏁'));
  renderWorkout();
}
function advanceQueue() {
  if (W.idx + 1 < W.queue.length) loadQueueItem(W.idx + 1);
  else endWorkout(true);
}
function recordSessionOnce() {
  if (W.sessionRecorded) return;
  if (W.sessionDone + W.sessionPartial > 0) {
    state.sessions.push({ id: uid(), date: todayKey(), at: new Date().toISOString(), exercisesDone: W.sessionDone, partial: W.sessionPartial, mode: W.mode, minutes: Math.max(1, Math.round((Date.now() - (W.sessionStartedAt || Date.now())) / 60000)) });
    W.sessionRecorded = true; saveState();
  }
}
function endWorkout(completedQueue = false) {
  recordSessionOnce();
  stopTick();
  W.open = false;
  $('workoutOverlay').classList.add('hidden');
  $('woFinishPanel').classList.add('hidden');
  document.body.style.overflow = '';
  const s = dayStats(todayKey());
  if (completedQueue && W.sessionDone > 0) {
    if (s.total > 0 && s.pct === 100) { toast('🏁 Session complete — and today is 100%. Your knee sends a respectful nod.', 'good'); fireConfetti(); }
    else toast(`🏁 Session finished: ${W.sessionDone} completed, ${W.sessionPartial} partial. Remaining pending exercises stay on today’s list.`, 'good');
    if (W.sessionDone > 0) fireConfetti();
  }
  checkAchievements(true); saveState(); renderAll(); checkReminders();
}
async function tryCloseWorkout(emergency = false) {
  if (!W.open) return;
  const lock = $('sessionLockToggle').checked;
  if (!emergency && lock && W.phase !== 'finished') {
    const ok = await confirmAction('Bail on Psycho Mode?', `Session Lock is on: ${W.sessionDone} done so far this run. Leaving now keeps unfinished exercises pending (they will nag, escalatingly). Emergency exit is always available if you truly need out — pain counts.`, 'End session anyway');
    if (!ok) { toast('🔒 Session Lock held. One more set. Controlled. Pain-free.', ''); return; }
  }
  endWorkout(false);
}
function bindWorkout() {
  $('woMainBtn').onclick = () => {
    if (W.phase === 'ready') beginCurrentSet();
    else if (W.running) { stopTick(); setWoStatus('Paused. The set is waiting — it can wait, but not forever.'); renderWorkout(); }
    else if (W.phase === 'work' || W.phase === 'reps' || W.phase === 'rest') { setWoStatus(W.phase === 'rest' ? 'Resting — let the timer run down.' : 'Back at it. Smooth, pain-free reps.'); startTick(); }
  };
  $('woReset').onclick = () => {
    stopTick(); W.phase = 'ready'; W.repsInSet = 0; W.elapsed = 0;
    W.remaining = W.ex && W.ex.type !== 'reps' ? (W.ex.workSec || 60) : 0;
    setWoStatus('Set reset. Clean slate, same knee.');
    renderWorkout();
  };
  $('woCompleteSetBtn').onclick = () => { if (W.phase === 'reps' || W.phase === 'work') completeCurrentSet(false); };
  $('repPlus').onclick = () => { W.repsInSet = clamp(W.repsInSet + 1, 0, 999); beep(1200, .06); renderWorkout(); };
  $('repMinus').onclick = () => { W.repsInSet = clamp(W.repsInSet - 1, 0, 999); renderWorkout(); };
  $('woYesBtn').onclick = () => resolveFinish('yes');
  $('woPartialBtn').onclick = () => resolveFinish('partial');
  $('woStopPainBtn').onclick = () => resolveFinish('pain');
  $('woFinishContinue').onclick = () => {
    if (W.finishState === 'pain') { endWorkout(false); return; }
    if (W.finishState === 'yes' && !state.settings.autoNext && W.idx + 1 < W.queue.length) { endWorkout(false); return; }
    advanceQueue();
  };
  $('woSkipBtn').onclick = async () => {
    if (!(await confirmAction('Skip for now?', `Skip “${W.ex ? W.ex.name : ''}” for now? In Psycho Mode it won’t be marked done — it stays pending and will keep reminding you. Explicit skip lives on the Dashboard task row.`, 'Skip for now'))) return;
    stopTick(); advanceQueue();
  };
  $('woCloseBtn').onclick = () => tryCloseWorkout(false);
  $('woEmergencyExit').onclick = () => { toast('🚨 Emergency exit used. Session state saved; unfinished items remain pending.', 'bad'); tryCloseWorkout(true); };
  window.addEventListener('beforeunload', e => {
    if (W.open && $('sessionLockToggle').checked && (W.sessionDone === 0 || W.idx < W.queue.length - 1)) { e.preventDefault(); e.returnValue = ''; }
  });
}

/* ---------- Settings / data ---------- */
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.settings.theme);
  const btn = $('themeBtn');
  const dark = state.settings.theme === 'dark';
  btn.innerHTML = dark
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.1"/><path d="M12 2.4v2M12 19.6v2M2.4 12h2M19.6 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.6 14.4A8.6 8.6 0 0 1 9.6 3.4a8.6 8.6 0 1 0 11 11Z"/></svg>';
  btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  btn.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
  $('setTheme').value = state.settings.theme;
}
function renderSettings() {
  $('setInterval').value = String(state.settings.reminderIntervalMin);
  $('setSnooze').value = String(state.settings.snoozeMin);
  $('setSound').checked = !!state.settings.sound;
  $('setVibration').checked = !!state.settings.vibration;
  $('setAutoNext').checked = !!state.settings.autoNext;
  applyTheme(); updateNotifUI();
}
function exportData() {
  const payload = { app: 'PROJECT PSYCHO', version: 1, exportedAt: new Date().toISOString(), state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `project-psycho-backup-${todayKey()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('⬇ Backup exported. Guard it like your meniscus.', 'good');
}
function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const incoming = parsed.state && Array.isArray(parsed.state.exercises) ? parsed.state : parsed;
      if (!incoming || !Array.isArray(incoming.exercises)) throw new Error('no exercises array');
      state = Object.assign(seedState(), incoming);
      state.settings = Object.assign(seedState().settings, incoming.settings || {});
      checkAchievements(false); saveState(); renderAll(); updateNotifUI();
      toast('⬆ Backup restored. Welcome back, legend.', 'good');
    } catch (e) { toast('Import failed: that file isn’t a valid PROJECT PSYCHO backup.', 'bad'); }
  };
  reader.readAsText(file);
}

/* ---------- Navigation ---------- */
function showView(name) {
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
  $$('.tab[data-view]').forEach(t => t.classList.toggle('active', t.dataset.view === name));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (name === 'progress') renderProgress();
  if (name === 'dashboard') { renderDashboard(); checkReminders(); }
}
function bindNav() {
  $$('.tab[data-view]').forEach(t => t.onclick = () => showView(t.dataset.view));
  $$('[data-goto]').forEach(b => b.onclick = () => showView(b.dataset.goto));
  $('themeBtn').onclick = () => { state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark'; saveState(); applyTheme(); toast(state.settings.theme === 'dark' ? '🌙 Dark navy engaged.' : '☀️ Light mode engaged.', ''); };
  $('notifBtnTop').onclick = () => showView('settings');
  $('settingsTopBtn').onclick = () => showView('settings');
  $('psychoTopBtn').onclick = startPsychoFromDashboard;
  $('psychoBottomBtn').onclick = startPsychoFromDashboard;
  $('startSessionBtn').onclick = startPsychoFromDashboard;
}

/* ---------- Global bindings ---------- */
function bindAll() {
  bindNav(); bindWorkout();
  $('confirmOk').onclick = () => closeConfirm(true);
  $('confirmCancel').onclick = () => closeConfirm(false);
  $$('[data-close]').forEach(b => b.onclick = () => closeModal(b.dataset.close));
  $$('.modal-backdrop').forEach(m => m.addEventListener('click', e => { if (e.target === m && m.id !== 'confirmModal') m.classList.add('hidden'); }));
  document.addEventListener('click', e => {
    if (!e.target.closest('details.more')) $$('details.more[open]').forEach(d => d.removeAttribute('open'));
  });
  $$('[data-goto]').forEach(b => b.onclick = () => showView(b.dataset.goto));
  // exercises
  $('addExerciseBtn').onclick = () => openExerciseForm();
  $('exerciseForm').addEventListener('submit', submitExerciseForm);
  ['exerciseSearch', 'exerciseFilterType', 'exerciseFilterStatus'].forEach(id => $(id).addEventListener('input', renderExercises));
  $('createProgrammeBtn').onclick = async () => {
    const name = $('newProgrammeName').value.trim();
    if (!name) { toast('Name the programme first — vibes don’t organize exercises.', 'bad'); return; }
    const p = { id: uid(), name, desc: '', exerciseIds: state.exercises.filter(e => e.active).map(e => e.id) };
    state.programmes.push(p); state.activeProgrammeId = p.id; $('newProgrammeName').value = '';
    saveState(); renderProgrammes(); toast(`📚 Programme “${name}” created from active exercises. Edit its contents below if needed.`, 'good');
  };
  $('editProgrammeBtn').onclick = () => {
    const p = activeProgramme(); if (!p) return;
    $('programmeModalTitle').textContent = 'Edit programme';
    $('pId').value = p.id; $('pName').value = p.name; $('pDesc').value = p.desc || '';
    $('programmeExerciseChecks').innerHTML = state.exercises.map(ex => {
      const on = p.exerciseIds.includes(ex.id);
      return `<label class="pick ${on ? 'checked' : ''}"><input type="checkbox" class="prog-ex-check" value="${esc(ex.id)}" ${on ? 'checked' : ''}><span class="box" aria-hidden="true"></span><span>${esc(ex.emoji || '🦵')} ${esc(ex.name)} <small>${esc(prescriptionLine(ex))}</small></span></label>`;
    }).join('');
    $('programmeExerciseChecks').querySelectorAll('.prog-ex-check').forEach(cb => cb.addEventListener('change', () => cb.closest('.pick').classList.toggle('checked', cb.checked)));
    $('programmeModal').classList.remove('hidden');
  };
  $('deleteProgrammeBtn').onclick = async () => {
    const p = activeProgramme(); if (!p) return;
    if (state.programmes.length <= 1) { toast('Keep at least one programme — even chaos needs a folder.', 'bad'); return; }
    if (!(await confirmAction('Delete programme?', `Delete programme “${p.name}”? Exercises themselves are kept; schedules are unaffected.`, 'Delete programme'))) return;
    state.programmes = state.programmes.filter(x => x.id !== p.id);
    state.activeProgrammeId = state.programmes[0].id; saveState(); renderProgrammes(); toast('Programme deleted.', '');
  };
  $('programmeForm').addEventListener('submit', e => {
    e.preventDefault();
    const p = state.programmes.find(x => x.id === $('pId').value); if (!p) return;
    p.name = $('pName').value.trim() || p.name; p.desc = $('pDesc').value.trim();
    p.exerciseIds = Array.from(document.querySelectorAll('.prog-ex-check:checked')).map(x => x.value);
    saveState(); closeModal('programmeModal'); renderProgrammes(); toast(`📚 “${p.name}” saved (${p.exerciseIds.length} exercises).`, 'good');
  });
  // schedule
  $('addSlotBtn').onclick = addSlot;
  // progress health sliders
  $('painRange').addEventListener('input', e => $('painVal').textContent = e.target.value);
  $('swellRange').addEventListener('input', e => $('swellVal').textContent = e.target.value);
  $('healthForm').addEventListener('submit', e => {
    e.preventDefault();
    const entry = { date: todayKey(), pain: parseInt($('painRange').value, 10) || 0, swelling: parseInt($('swellRange').value, 10) || 0, note: $('healthNote').value.trim(), at: new Date().toISOString() };
    state.health = state.health.filter(h => h.date !== entry.date); state.health.push(entry);
    saveState(); renderProgress(); checkAchievements(true);
    toast(`🌡️ Check-in saved — pain ${entry.pain}/10, swelling ${entry.swelling}/10.`, 'good');
  });
  $('saveDayNoteBtn').onclick = () => { state.dayNotes[todayKey()] = $('dayNote').value; saveState(); toast('📝 Note saved for today.', 'good'); };
  // settings
  $('requestNotifBtn').onclick = requestNotifications;
  $('testNotifBtn').onclick = async () => {
    if (!notifSupported()) { toast('No Notification API here — test impossible, in-app reminders still work.', 'bad'); return; }
    if (Notification.permission !== 'granted') { toast('Grant permission first (button above), then test. I refuse to fake a notification that never fired.', 'bad'); requestNotifications(); return; }
    const sent = await sendNotification('PROJECT PSYCHO — test 🔔', 'If you can read this, the nagging channel works. Now go do a quad set.');
    toast(sent ? 'Test notification sent.' : 'Sending failed — check browser notification settings.', sent ? 'good' : 'bad');
  };
  $('setInterval').onchange = e => { state.settings.reminderIntervalMin = parseInt(e.target.value, 10); saveState(); toast(`🔔 Re-nag interval: every ${e.target.value} min. Escalation recalculates live.`, 'good'); };
  $('setSnooze').onchange = e => { state.settings.snoozeMin = parseInt(e.target.value, 10); saveState(); toast(`💤 Snooze length: ${e.target.value} min (still pending, obviously).`, ''); renderDashboard(); };
  $('setSound').onchange = e => { state.settings.sound = e.target.checked; saveState(); if (e.target.checked) beep(880, .12); };
  $('setVibration').onchange = e => { state.settings.vibration = e.target.checked; saveState(); if (e.target.checked) vibrateNow(150); };
  $('setAutoNext').onchange = e => { state.settings.autoNext = e.target.checked; saveState(); };
  $('setTheme').onchange = e => { state.settings.theme = e.target.value; saveState(); applyTheme(); };
  $('dataGotoSchedule').onclick = () => showView('schedule');
  $('exportBtn').onclick = exportData;
  $('exportBtn2').onclick = exportData;
  $('importFile').onchange = e => { if (e.target.files[0]) importData(e.target.files[0]); e.target.value = ''; };
  $('resetProgressBtn').onclick = async () => {
    if (!(await confirmAction('Reset progress?', 'Clear completions, XP, streaks, achievements, health logs and notes? Exercises, programmes, schedule and settings stay put.', 'Reset progress'))) return;
    state.log = []; state.sessions = []; state.xp = 0; state.achievements = {}; state.tasks = {}; state.dayTasks = {}; state.health = []; state.dayNotes = {}; state.bestStreak = 0;
    saveState(); renderAll(); toast('Progress reset. Day one energy, veteran skeleton.', '');
  };
  $('resetAllBtn').onclick = async () => {
    if (!(await confirmAction('Reset EVERYTHING?', 'Restore PROJECT PSYCHO to first-run state with the ACL template? Export a backup first if this is a mistake you’d regret.', 'Reset everything'))) return;
    localStorage.removeItem(LS_KEY); state = seedState(); saveState(); renderAll(); updateNotifUI();
    toast('Fresh start loaded. No excuses were harmed.', 'good');
  };
}

function renderAll() {
  if (computeStreak() > state.bestStreak) state.bestStreak = computeStreak();
  applyTheme();
  renderDashboard(); renderProgrammes(); renderExercises(); renderSchedule(); renderProgress(); renderSettings();
}

/* ---------- Boot + clocks ---------- */
let booted = false;
loadState();
bindAll();
tasksForDate(todayKey()); // snapshot today on first run
if (computeStreak() > state.bestStreak) { state.bestStreak = computeStreak(); saveState(); }
renderAll();
registerSW();
setTimeout(() => { checkReminders(); booted = true; }, 1200);
// registerSW may complete async before first send; also warm it now
updateNotifUI();

let tickCounter = 0;
setInterval(() => {
  tickCounter++;
  if (!W.open) renderCountdown();
  if (tickCounter % 10 === 0) { checkReminders(); }
  if (tickCounter % 6 === 0 && !W.open) { excuseIdx++; renderExcuse(); }
  if (tickCounter % 30 === 0 && !W.open) { renderDashboard(); }
}, 1000);

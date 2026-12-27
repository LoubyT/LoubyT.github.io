/* Family Dashboard — vanilla JS. Network: same-origin data files + the relay (PIN unlock, refresh). */
'use strict';
(() => {
const $ = (s) => document.querySelector(s);
const enc = new TextEncoder();
const DATA_AAD = enc.encode('family-dashboard:data:v1');
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/* ---------------- key: from the 4-digit PIN (pin-gate.js), held in memory only ---------------- */
let KEY = null; // { key: non-extractable CryptoKey, kid } — never stored on the phone

/* ---------------- demo mode (demo-mode.js + demo-data.js) ----------------
 * Triple-tap the greeting to switch. In demo mode the PIN is still required, but data.enc is never fetched or
 * decrypted: the page shows made-up sample numbers built on the phone, never calls the refresh relay and saves nothing. */
const DEMO_APP = 'family-dashboard';
const DEMO = !!(window.DemoMode && window.FDDemo && DemoMode.isOn(DEMO_APP));
const demoData = () => FDDemo.build(isoDay(today0()));

async function fetchJSON(url) {
  const r = await fetch(url + '?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error(url + ' ' + r.status);
  return r.json();
}

async function decryptData(stored) {
  const env = await fetchJSON('data.enc');
  if (env.kid !== stored.kid) { const e = new Error('key changed'); e.code = 'KID'; throw e; }
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(env.iv), additionalData: DATA_AAD }, stored.key, b64(env.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

/* ---------------- dates ---------------- */
const DAY = 864e5;
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const parseD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((b - a) / DAY);
const dim = (y, m) => new Date(y, m + 1, 0).getDate();
const md = (x) => `${x.getMonth() + 1}/${x.getDate()}`;
const mdIso = (v) => md(parseD(v));
const fmtD = (d, o = { month: 'short', day: 'numeric' }) => d.toLocaleDateString('en-US', o);
function nextYearly(src, from) {
  const s = parseD(src); let d = new Date(from.getFullYear(), s.getMonth(), Math.min(s.getDate(), dim(from.getFullYear(), s.getMonth())));
  if (d < from) d = new Date(from.getFullYear() + 1, s.getMonth(), Math.min(s.getDate(), dim(from.getFullYear() + 1, s.getMonth())));
  return d;
}
function nextMonthly(day, from) {
  let y = from.getFullYear(), m = from.getMonth();
  let d = new Date(y, m, Math.min(day, dim(y, m)));
  if (d < from) { m++; if (m > 11) { m = 0; y++; } d = new Date(y, m, Math.min(day, dim(y, m))); }
  return d;
}
function paydaysIn(p, start, end) { // inclusive dates
  const out = []; if (!p) return out;
  if (p.frequency === 'list') return (p.dates || []).map((x) => parseD(x.date)).filter((d) => d >= start && d <= end);
  if (!p.anchor_date) return out;
  if (p.frequency === 'weekly' || p.frequency === 'biweekly') {
    const step = p.frequency === 'weekly' ? 7 : 14; const a = parseD(p.anchor_date);
    let n = Math.ceil(daysBetween(a, start) / step); let d = new Date(a.getFullYear(), a.getMonth(), a.getDate() + n * step);
    while (d <= end) { out.push(d); n++; d = new Date(a.getFullYear(), a.getMonth(), a.getDate() + n * step); }
  } else {
    const days = p.frequency === 'semimonthly' ? p.days : [parseD(p.anchor_date).getDate()];
    for (let y = start.getFullYear(), m = start.getMonth(); new Date(y, m, 1) <= end; m > 10 ? (m = 0, y++) : m++)
      for (const dd of days) { const d = new Date(y, m, Math.min(dd, dim(y, m))); if (d >= start && d <= end) out.push(d); }
  }
  return out;
}

/* ---------------- money ---------------- */
const usd = (n, cents) => (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
const usdSmart = (n) => usd(n, Math.round(n) !== Math.round(n * 100) / 100);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SHIELD = '<svg viewBox="0 0 16 16"><path d="M8 0l6.5 2.6v4.6c0 4.1-2.8 7.5-6.5 8.8C4.3 14.7 1.5 11.3 1.5 7.2V2.6z"/></svg>';
const badges = (o) => (o.protected ? `<span class="badge prot">${SHIELD}Protected</span>` : '') + (o.placeholder ? '<span class="badge ph">Placeholder</span>' : '');

/* ---------------- old on-phone spending: retired ----------------
 * Spending now comes from the budget tracker (categories[].actual). Entries a phone saved earlier are
 * deleted here and never read, so they can't show stale numbers. */
try { localStorage.removeItem('fd:spend:v1'); } catch {}

/* ---------------- svg ring ---------------- */
let gid = 0;
function ring(size, stroke, frac, colors, inner) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, id = 'g' + (++gid);
  const f = Math.max(0, Math.min(1, frac));
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient></defs>
      <circle class="trk" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
      <circle class="val" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke="url(#${id})"
        stroke-dasharray="${c}" stroke-dashoffset="${c}" data-to="${c * (1 - f)}"/>
    </svg><div class="mid">${inner}</div></div>`;
}

/* ---------------- render ---------------- */
let DATA = null;

function renderLiveBalances(d) {
  const sec = $('#liveBalSec');
  const box = $('#liveBals');
  if (!sec || !box) return;
  const items = d && d.live_balances && Array.isArray(d.live_balances.items) ? d.live_balances.items : [];
  sec.hidden = !items.length;
  box.innerHTML = items.map((x) => `<div class="live-bal"><span>${esc(x.name)}</span><strong>${usdSmart(x.amount)}</strong></div>`).join('');
}

function render() {
  FDLogos.setRules(DATA && DATA.logo_rules); // private payee marks travel in the encrypted data (none in demo)
  const d = DATA, t = today0(), now = new Date();
  const h = now.getHours();
  $('#hello').textContent = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  $('#today').textContent = fmtD(now, { weekday: 'long', month: 'long', day: 'numeric' });
  $('#sampleBanner').hidden = !d.sample;

  /* countdowns */
  const cds = [];
  const plans = [];
  for (const e of d.events || []) {
    const when = e.repeat === 'yearly' ? nextYearly(e.date, t) : parseD(e.date);
    const end = e.end_date ? parseD(e.end_date) : when;
    const days = daysBetween(t, when); if (daysBetween(t, end) < 0) continue;
    const age = e.kind === 'birthday' ? when.getFullYear() - parseD(e.date).getFullYear() : null;
    (e.kind === 'birthday' ? cds : plans).push({ ...e, when, end, days: Math.max(0, days), age });
  }
  if (d.paychecks) {
    const pd = paydaysIn(d.paychecks, t, new Date(t.getFullYear(), t.getMonth() + 2, t.getDate()))[0];
    const hit = pd && d.paychecks.frequency === 'list' ? (d.paychecks.dates || []).find((x) => +parseD(x.date) === +pd) : null;
    const amt = hit ? hit.amount : d.paychecks.placeholder ? undefined : d.paychecks.amount;
    if (pd) cds.push({ id: 'payday', name: d.paychecks.label || 'Next payday', when: pd, days: daysBetween(t, pd), icon: '💵', kind: 'pay', budget: amt, note: amt != null ? 'take-home' : '' });
  }
  renderLiveBalances(d);
  renderMoneyCard(d, t);
  renderPayNow(t);
  renderFurnitureCard(d);
  plans.sort((a, b) => a.when - b.when);
  const soon = plans.filter((x) => x.days <= 120 || x.always_show);
  $('#plansSec').hidden = !soon.length;
  $('#plans').innerHTML = soon.map((x) => {
    const range = x.end_date ? `${fmtD(x.when)}–${x.end.getMonth() === x.when.getMonth() ? x.end.getDate() : fmtD(x.end)}` : fmtD(x.when, { weekday: 'short', month: 'short', day: 'numeric' });
    const amt = x.budget != null ? (x.estimated ? '~' : '') + usdSmart(x.budget) + ' · ' : '';
    const cls = x.days <= 1 ? 'now' : x.days <= 5 ? 'soon' : '';
    const lbl = x.days === 0 ? (x.end_date ? 'Now' : 'Today') : x.days === 1 ? 'Tomorrow' : `${x.days} days`;
    const ti = x.kind === 'birthday' ? -1 : (d.timeline || []).findIndex((e) => hasBreakdown(e) && e.name === x.name && e.date === x.date);
    const tag = ti >= 0 ? `button type="button" class="row reveal tap" data-ev="${ti}" aria-label="${esc(x.name)} — see breakdown"` : 'div class="row reveal"';
    return `<${tag}><div class="emoji">${esc(x.icon || '📅')}</div>
      <div class="grow"><div class="name">${esc(x.name)}</div><div class="sub">${amt}${range}${ti >= 0 ? ' · Tap for breakdown' : ''}</div></div><span class="pill ${cls}">${lbl}</span>${ti >= 0 ? '<span class="chev" aria-hidden="true">›</span></button>' : '</div>'}`;
  }).join('');
  cds.sort((a, b) => a.days - b.days);
  const PAL = [['#ff6fb5', '#b65cff'], ['#4da3ff', '#2ee6c5'], ['#ffb84d', '#ff6f91'], ['#3ddc84', '#4da3ff']];
  $('#countdowns').innerHTML = cds.map((c, i) => {
    const col = c.kind === 'pay' ? ['#3ddc84', '#2ee6c5'] : PAL[i % PAL.length];
    const span = c.kind === 'pay' ? 14 : 365;
    const isToday = c.days === 0;
    const inner = isToday ? `<div><div class="num">🎉</div><div class="unit">today</div></div>`
      : `<div><div class="num" data-count="${c.days}">0</div><div class="unit">${c.days === 1 ? 'day' : 'days'}</div></div>`;
    const tags = [];
    if (c.age) tags.push(`Turns ${c.age}`);
    if (c.budget != null) tags.push(`${usdSmart(c.budget)}${c.note ? ' ' + c.note.toLowerCase() : ''}`);
    const sparkles = c.kind === 'birthday' ? [0, 1, 2, 3].map((k) => `<i class="sparkle" style="left:${[14, 34, 6, 30][k]}px;top:${[10, 8, 96, 108][k]}px;animation-delay:${k * .7}s"></i>`).join('') : '';
    return `<article class="card cd reveal ${isToday ? 'today-cd' : ''}" style="--glow:${col[0]}">${sparkles}
      ${ring(96, 9, isToday ? 1 : Math.max(0.04, 1 - c.days / span), col, inner)}
      <div><h3>${esc(c.name)}</h3><div class="when">${fmtD(c.when, { weekday: 'short', month: 'short', day: 'numeric' })}</div>
      ${tags.map((x) => `<span class="tag">${esc(x)}</span>`).join(' ')}</div></article>`;
  }).join('') || '<div class="card empty">Nothing coming up</div>';

  /* bills — one row per bill (FDRecur.billNext): the feed's next_payment wins until its planned date passes */
  const bills = (d.bills || []).flatMap((b) => FDRecur.billRows(b, t).map((n) => ({ ...b, n, days: daysBetween(t, n.key), near: daysBetween(t, n.near) })))
    .filter((b) => b.days >= 0 && b.near <= 45).sort((a, b) => a.days - b.days || +a.n.due - +b.n.due);
  $('#billsSec').hidden = !(d.bills || []).length;
  const showAll = render.allBills, shown = showAll ? bills : bills.slice(0, 5);
  $('#bills').innerHTML = shown.map((b) => {
    const n = b.n, plannedAhead = n.planned && n.planned >= t, dueAhead = n.due >= t;
    const calm = n.afterDue; // planned after the due date: shown subtly, never as an alarm
    const cls = calm ? 'plan' : b.days <= 1 ? 'now' : b.days <= 5 ? 'soon' : '';
    const lbl = b.days === 0 ? 'Today' : b.days === 1 ? 'Tomorrow' : `${b.days} days`;
    const amt = n.amount == null ? 'Amount TBD' : exactMoney(n.amount);
    const lp = b.last_paid && b.last_paid.date ? parseD(b.last_paid.date) : null;
    const paid = lp && lp <= t && daysBetween(lp, t) <= 45 ? `<span class="paid">Last paid ${md(lp)}</span>` : '';
    const when = `due ${md(n.due)}${n.planned && (plannedAhead || dueAhead) && +n.planned !== +n.due ? ` · planned ${md(n.planned)}` : ''}`;
    const part = n.part ? ` · split ${n.part.n} of ${n.part.of}` : '';
    return `<div class="row reveal${calm ? ' after-due' : ''}"><div class="emoji">${FDLogos.logoHtml(b.name, b.icon)}</div>
      <div class="grow"><div class="name">${esc(b.name)}${badges(b)}</div><div class="sub">${esc(amt)} · ${when}${part}${b.autopay ? ' · autopay' : ''}${calm ? ' <span class="late-plan">· after due date</span>' : ''}</div>${paid ? `<div class="sub">${paid}</div>` : ''}</div>
      <span class="pill ${cls}">${lbl}</span></div>`;
  }).join('') + (bills.length > 5 ? `<button class="more" data-more>${showAll ? 'Show fewer' : `Show all ${bills.length} bills`}</button>` : '') || '<div class="empty">No bills due in the next 45 days 🎉</div>';

  /* budget (current calendar month) */
  const mStart = new Date(t.getFullYear(), t.getMonth(), 1), mEnd = new Date(t.getFullYear(), t.getMonth() + 1, 1);
  $('#monthName').textContent = fmtD(t, { month: 'long', year: 'numeric' });
  let totB = 0, hasPh = false, inactivePlan = 0;
  const todayIso = isoDay(t);
  const friendlyAsOf = (v) => {
    if (typeof v !== 'string' || !v) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return fmtD(parseD(v), { weekday: 'short', month: 'short', day: 'numeric' });
    const dt = new Date(v); if (isNaN(dt)) return v;
    return `${fmtD(dt, { weekday: 'short', month: 'short', day: 'numeric' })} at ${dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  };
  const inactiveOf = (c) => {
    const note = String(c.note || '');
    const start = c.starts_on ? parseD(c.starts_on) : null;
    const paused = /paused/i.test(note);
    if (start && start > t) {
      const when = fmtD(start, { month: 'short', day: 'numeric' });
      return { kind: paused ? 'paused' : 'later', label: paused ? `Paused · back ${when}` : `Starts ${when}` };
    }
    const resumes = note.match(/resumes\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/i);
    if (/skipped/i.test(note) && resumes) {
      const rd = new Date(+resumes[3], +resumes[1] - 1, +resumes[2]);
      if (t < rd) return { kind: 'skipped', label: `Skipped · resumes ${fmtD(rd, { month: 'short', day: 'numeric' })}` };
    }
    if (/Nov\+Dec 2026/.test(note) && /shifted/i.test(note) && t >= new Date(2026, 10, 1) && t < new Date(2027, 0, 1)) {
      return { kind: 'shifted', label: 'Not planned for Nov–Dec · protected from January 2027' };
    }
    return null;
  };
  const rentBill = (d.bills || []).find((b) => /^rent\b/i.test(b.name || ''));
  const activeRows = [], laterRows = [];
  let activeSpentC = 0, activePlanC = 0, activeLines = 0, asOfSeen = '';
  const infoBits = [];
  (d.categories || []).forEach((c, ci) => {
    const s = c.starts_on ? parseD(c.starts_on) : null, e = c.ends_on ? parseD(c.ends_on) : null;
    const actStart = s && s > mStart ? s : mStart, actEnd = e && e < mEnd ? new Date(e.getTime() + DAY) : mEnd;
    const activeDays = Math.max(0, daysBetween(actStart, actEnd));
    let budget = null;
    if (c.amount != null) {
      if (c.period === 'week') budget = c.amount * activeDays / 7;
      else if (c.period === 'month') budget = activeDays ? c.amount : 0;
      else budget = c.amount * (d.paychecks ? paydaysIn(d.paychecks, actStart, new Date(actEnd - DAY)).length : 26 / 12);
      budget = c.period === 'month' ? Math.round(budget * 100) / 100 : Math.round(budget);
    }
    if (budget != null) totB += budget; else hasPh = true;
    const per = c.period === 'week' ? '/week' : c.period === 'month' ? '/month' : '/paycheck';
    const st = actualStatus(c, todayIso);
    const off = inactiveOf(c);
    if (off && budget) inactivePlan += budget;
    if (c.actual && c.actual.as_of && (!asOfSeen || String(c.actual.as_of) > asOfSeen)) asOfSeen = c.actual.as_of;
    const periodWord = c.period === 'week' ? 'This week' : c.period === 'month' ? 'This month' : 'This period';
    const rate = c.amount != null ? usdSmart(c.amount) + per : 'Amount TBD';
    let sub = `${periodWord} · ${rate}`;
    if (/^rent\b/i.test(c.name || '') && rentBill && rentBill.due_day === 1) sub = `${rate} · due the 1st`;
    if (st && typeof st.plan === 'number' && st.plan === 0 && !off) sub = `${periodWord} · plan ${exactMoney(0)}`;
    const tap = st ? ` data-cat="${ci}" role="button" tabindex="0" aria-label="${esc(c.name)} — see purchases"` : '';
    const tag = st ? 'button type="button"' : 'div';
    let detail = '';
    let side = '';
    let bar = '';
    if (off) {
      detail = `<div class="sub">${esc(off.label)}</div>`;
      if (st && typeof st.spent === 'number') detail += `<div class="sub">Spent ${esc(exactMoney(st.spent))}${plainNote(st.note) ? ` · ${esc(plainNote(st.note))}` : ''}</div>`;
      side = `<span class="pill plan">${esc(off.kind === 'paused' ? 'Paused' : off.kind === 'skipped' ? 'Skipped' : 'Later')}</span>`;
      if (st && typeof st.spent === 'number' && st.spent) infoBits.push(`${c.name} spent ${exactMoney(st.spent)}. ${off.label}. Not counted as current ${fmtD(t, { month: 'long' })} spending.`);
    } else if (st) {
      const planBit = st.plan != null ? ` of ${esc(exactMoney(st.plan))}` : '';
      detail = `<div class="sub">Spent <b>${esc(exactMoney(st.spent))}</b>${st.left != null ? ` · Left <b class="${st.left < 0 ? 'over' : ''}">${esc(exactMoney(st.left))}</b>${planBit}` : ''}</div>`;
      if (plainNote(st.note)) detail += `<div class="sub">${esc(plainNote(st.note))}</div>`;
      if (st.stale) detail += `<div class="stale-note">${esc(staleTxt(st, c.actual, c.period))}</div>`;
      if (st.left != null) side = `<span class="month-amt">${esc(exactMoney(st.left))}<small>left</small></span>`;
      else side = `<span class="month-amt">${esc(exactMoney(st.spent))}<small>spent</small></span>`;
      if (st.plan) {
        const pct = Math.max(0, Math.min(100, (st.spent / st.plan) * 100));
        bar = `<div class="month-bar" aria-hidden="true"><i class="${st.spent > st.plan ? 'over' : ''}" data-w="${pct}"></i></div>`;
      }
      if (!st.stale && !st.upcoming && typeof st.spent === 'number') {
        activeLines++;
        activeSpentC += Math.round(st.spent * 100);
        if (st.plan != null) activePlanC += Math.round(st.plan * 100);
      }
    } else {
      detail = `<div class="sub">${budget == null ? 'Plan amount TBD' : `Planned this month <b>${usd(budget)}</b>`}</div>`;
      side = budget == null ? '' : `<span class="month-amt">${usd(budget)}<small>planned</small></span>`;
    }
    const row = `<${tag} class="row month-row${st ? ' tap' : ''}${off ? ' later' : ''}"${tap}>
      <div class="emoji">${FDLogos.logoHtml(c.name, c.icon)}</div>
      <div class="grow"><div class="name">${esc(c.name)}${badges(c)}</div><div class="sub">${esc(sub)}</div>${detail}${bar}</div>
      ${side}${st ? '<span class="chev" aria-hidden="true">›</span>' : ''}</${st ? 'button' : 'div'}>`;
    (off ? laterRows : activeRows).push(row);
  });
  $('#cats').innerHTML = `${activeRows.length ? `<div class="card list month-list reveal">${activeRows.join('')}</div>` : ''}
    ${asOfSeen ? `<p class="month-asof">Spending updated ${esc(friendlyAsOf(asOfSeen))}</p>` : ''}
    ${laterRows.length ? `<div class="month-group"><h2 class="sec-title">Not active this month</h2><div class="card list month-list reveal">${laterRows.join('')}</div></div>` : ''}`;
  const activeSpent = activeSpentC / 100, activePlan = activePlanC / 100;
  $('#summary').innerHTML = `<div class="month-sum-copy">
      <div class="furn-lbl">Planned this month</div>
      <div class="furn-big" data-money="${totB}">${usd(0)}</div>
      ${activeLines ? `<div class="furn-stats month-stats"><div class="furn-stat"><span>Spent so far</span><b>${esc(exactMoney(activeSpent))}</b></div><div class="furn-stat"><span>Of plan</span><b>${esc(exactMoney(activePlan))}</b></div></div>` : '<div class="lbl" style="margin-top:8px">No current spending is tracked for this month yet.</div>'}
      ${infoBits.length ? `<div class="month-info">${infoBits.map((x) => esc(x)).join(' ')}</div>` : ''}
      ${inactivePlan ? `<div class="month-info">The planned total still includes ${usd(inactivePlan)} for lines that are skipped or not active this month.</div>` : ''}
      ${hasPh ? '<div class="lbl" style="margin-top:8px">Some amounts are still placeholders.</div>' : ''}
    </div>`;
  $('#summary').classList.add('reveal');

  /* savings goal (its name and emoji come from the data) */
  const df = d.savings_goal;
  $('#goalSec').hidden = !df;
  if (df && $('#hGoal') && df.name) $('#hGoal').textContent = df.name;
  if (df) {
    const bal = df.balance ?? 0;
    const dated = !!df.target_date;
    // No deadline: the goal steps up after the current goal is reached.
    const step = 500;
    const goal = dated ? df.goal : step * (Math.floor(Math.max(0, bal) / step) + 1);
    const td = dated ? parseD(df.target_date) : null;
    const daysLeft = dated ? Math.max(0, daysBetween(t, td)) : 0;
    const weeks = Math.max(1, daysLeft / 7), months = Math.max(1, daysLeft / 30.44);
    const need = Math.max(0, goal - bal), frac = goal ? bal / goal : 0;
    const pace = dated
      ? `<div class="pace"><div>Still needed<b>${usd(need)}</b></div><div>Per week<b>${usdSmart(Math.ceil(need / weeks * 100) / 100)}</b></div><div>Per month<b>${usd(Math.ceil(need / months))}</b></div><div>Days left<b>${daysLeft}</b></div></div>`
      : `<div class="pace"><div>Still needed<b>${usd(need)}</b></div></div>`;
    $('#goal').innerHTML = `<h3>${df.icon ? esc(df.icon) + ' ' : ''}${esc(df.name || 'Savings goal')}${df.placeholder ? '<span class="badge ph">Balance TBD</span>' : ''}</h3>
      <div class="sub">Goal ${usd(goal)}${dated ? ' by ' + fmtD(td, { month: 'long', day: 'numeric', year: 'numeric' }) : ''}</div>
      <div class="amt"><b data-money="${bal}">${usd(0)}</b><span>saved of ${usd(goal)}</span></div>
      <div class="track"><i data-w="${Math.min(100, frac * 100)}"></i></div>
      <div class="ticks"><span>${usd(0)}</span><span>${usd(goal / 2)}</span><span>${usd(goal)}</span></div>
      ${pace}
      ${dated && df.note ? `<div class="sub" style="margin-top:10px">${esc(df.note)}</div>` : ''}`;
    $('#goal').classList.add('reveal');
  }

  $('#updated').textContent = lastUpdatedText(d.updated_at || d.published_at);
  if (typeof lrRender === 'function') lrRender();
  $('#foot').textContent = DEMO ? 'Demo · made-up sample numbers' : 'Private & encrypted';
  animateIn();
}

function lastUpdatedText(iso) {
  if (!iso) return '';
  const u = new Date(iso); if (isNaN(u)) return '';
  const t = today0(), ud = new Date(u); ud.setHours(0, 0, 0, 0);
  const diff = daysBetween(ud, t), time = u.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const day = diff === 0 ? 'today' : diff === 1 ? 'yesterday' : fmtD(u, { weekday: diff < 7 ? 'short' : undefined, month: 'short', day: 'numeric' });
  return `Last updated ${day} at ${time}`;
}

function animateIn() {
  const els = document.querySelectorAll('.reveal:not(.in)');
  els.forEach((el, i) => setTimeout(() => {
    el.classList.add('in');
    el.querySelectorAll('.val[data-to]').forEach((c) => { c.style.strokeDashoffset = c.dataset.to; });
    el.querySelectorAll('[data-w]').forEach((b) => { b.style.width = b.dataset.w + '%'; });
    el.querySelectorAll('[data-count]').forEach((n) => countUp(n, +n.dataset.count, (v) => String(Math.round(v))));
    el.querySelectorAll('[data-money]').forEach((n) => countUp(n, +n.dataset.money, (v) => usd(v)));
  }, 60 + i * 55));
}
function countUp(el, to, fmt) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 1100;
  const step = (tm) => { const p = Math.min(1, (tm - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}


/* ---------------- timeline ----------------
 * Totals rules (never double count):
 *  - type "event" rows are informational (trip summaries AND their line items) → never counted
 *  - type "transfer" rows move money between our own accounts → never counted
 *  - income/in → "in"; bill/spending/out → "out"; savings/out → "saved"
 */
const TL_ICON = { income: '💵', bill: '🧾', spending: '🛒', savings: '🐷', transfer: '⇄', event: 'ⓘ' };
const { tlBucket, tlTotals, exactMoney, breakdownCheck } = FDCalc;
const upcoming = (d, t) => (d.timeline || []).filter((e) => e.amount !== 0 && parseD(e.end_date || e.date) >= t); // zero-amount (skipped) lines are hidden
const hasBreakdown = (e) => e && e.type === 'event' && Array.isArray(e.breakdown) && e.breakdown.length > 0;
function tlRow(e, opts = {}) {
  const b = tlBucket(e), cls = e.type === 'event' ? 'info' : e.type === 'transfer' ? 'move' : b === 'in' ? 'in' : 'out';
  const idx = DATA && DATA.timeline ? DATA.timeline.indexOf(opts.src || e) : -1;
  const tap = hasBreakdown(opts.src || e) && idx >= 0;
  const est = e.estimated ? '~' : '';
  const sign = cls === 'in' ? '+' : cls === 'out' ? '−' : '';
  const amt = e.amount == null ? 'TBD' : est + sign + exactMoney(e.amount);
  const subs = [];
  if (e.due_date && e.due_date !== e.date) subs.push('due ' + fmtD(parseD(e.due_date)) + (e.date > e.due_date ? ' (paid after due date)' : ''));
  if (e.end_date) subs.push('through ' + fmtD(parseD(e.end_date)));
  if (e.type === 'event') subs.push('info only');
  if (e.type === 'transfer') subs.push('moving money');
  if (e.account) subs.push(e.account);
  if (e.note) subs.push(e.note);
  const bal = e.balance_after != null ? `<span class="bal">bal ${exactMoney(e.balance_after)}</span>` : '';
  const open = tap ? `<button type="button" class="row ${cls} tap" data-ev="${idx}" aria-label="${esc(e.name)} — see breakdown">` : `<div class="row ${cls}">`;
  const close = tap ? '<span class="chev" aria-hidden="true">›</span></button>' : '</div>';
  if (tap) subs.unshift('Tap for breakdown');
  return `${open}<div class="emoji">${e.type === 'bill' ? FDLogos.logoHtml(e.name) : TL_ICON[e.type] || '•'}</div>
    <div class="grow"><div class="name">${esc(e.name)}${e.protected ? `<span class="badge prot">${SHIELD}Protected</span>` : ''}${e.estimated ? '<span class="badge est">Estimate</span>' : ''}</div>
    <div class="sub">${esc(subs.join(' · '))}</div></div>
    <div class="amt ${cls}">${esc(amt)}${bal}</div>${close}`;
}
function renderMoneyCard(d, t) {
  const up = upcoming(d, t);
  $('#moneySec').hidden = !up.length;
  if (!up.length) return;
  const end = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 14);
  const next = up.filter((e) => parseD(e.date) < end);
  const tot = tlTotals(next);
  let low = null;
  for (const e of next) if (e.balance_after != null && (low === null || e.balance_after < low.balance_after)) low = e;
  const preview = next.filter((e) => e.type !== 'transfer').slice(0, 3);
  $('#money').innerHTML = `<div class="mstats"><div class="in">Coming in<b>+${usd(tot.in)}</b></div><div>Going out<b>−${usd(tot.out)}</b></div><div>Saved<b>${usd(tot.saved)}</b></div></div>
    ${low ? `<p class="mlow">Lowest balance: <b>${exactMoney(low.balance_after)}</b> on ${fmtD(parseD(low.date), { weekday: 'short', month: 'short', day: 'numeric' })}</p>` : ''}
    ${preview.length ? `<div class="list">${preview.map((e) => tlRow({ ...e, note: undefined, account: undefined }, { src: e })).join('')}</div>` : ''}
    <button class="see-all" type="button" data-timeline>See full timeline →</button>`;
  $('#money').classList.add('reveal');
}

let tlWeeks = 3;
function weekStart(dt) { return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - dt.getDay()); }
function renderTimeline() {
  if (!DATA) return;
  const t = today0(), up = upcoming(DATA, t);
  const first = weekStart(t), cutoff = new Date(first.getFullYear(), first.getMonth(), first.getDate() + tlWeeks * 7);
  const shown = up.filter((e) => parseD(e.date) < cutoff);
  const weeks = new Map();
  for (const e of shown) {
    const dd = parseD(e.date) < t ? t : parseD(e.date); // multi-day item that started earlier → show today
    const wk = +weekStart(dd); if (!weeks.has(wk)) weeks.set(wk, new Map());
    const days = weeks.get(wk), key = +dd; if (!days.has(key)) days.set(key, []); days.get(key).push(e);
  }
  const html = [];
  for (const [wk, days] of weeks) {
    const ws = new Date(wk), diffW = Math.round(daysBetween(first, ws) / 7);
    const title = diffW === 0 ? 'This week' : diffW === 1 ? 'Next week' : 'Week of ' + fmtD(ws);
    const tot = tlTotals([...days.values()].flat());
    html.push(`<section class="wk"><div class="wk-head"><h2>${title}</h2><span class="wk-tot"><span class="g">+${usd(tot.in)}</span> in · −${usd(tot.out)} out${tot.saved ? ` · ${usd(tot.saved)} saved` : ''}</span></div><div class="card list">`);
    for (const [day, items] of days) {
      const dd = new Date(day), n = daysBetween(t, dd);
      const lbl = (n === 0 ? 'Today · ' : n === 1 ? 'Tomorrow · ' : '') + fmtD(dd, { weekday: 'long', month: 'short', day: 'numeric' });
      html.push(`<div class="day ${n === 0 ? 'today' : ''}">${lbl}</div>` + items.map((e) => tlRow(e)).join(''));
    }
    html.push('</div></section>');
  }
  $('#tlList').innerHTML = html.join('') || '<div class="card empty">Nothing planned yet.</div>';
  const more = up.some((e) => parseD(e.date) >= cutoff);
  $('#tlMore').hidden = !more; $('#tlEnd').hidden = more || !up.length;
}
let tlScroll = 0;
function showTimeline(on) { applyDashTab(on ? 'timeline' : tabFromHash()); }
addEventListener('hashchange', () => applyDashTab(tabFromHash()));
$('#tlBack').addEventListener('click', () => { if (location.hash === '#timeline') history.back(); else showTimeline(false); });
$('#tlMore').addEventListener('click', () => { tlWeeks += 3; renderTimeline(); });
if ('IntersectionObserver' in window) {
  new IntersectionObserver((ents) => { if (ents[0].isIntersecting && !$('#tlView').hidden && !$('#tlMore').hidden) { tlWeeks += 3; renderTimeline(); } }, { rootMargin: '200px' }).observe($('#tlMore'));
}


/* ---------------- event breakdown sheet ---------------- */
const rawDate = (v) => { if (typeof v !== 'string') return ''; return /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v} (${parseD(v).toLocaleDateString('en-US', { weekday: 'short' })})` : v; };
let evOpen = false;
function openEvent(idx) {
  const e = DATA && DATA.timeline && DATA.timeline[idx];
  if (!hasBreakdown(e)) return;
  const chk = breakdownCheck(e);
  // paid items: crossed out and moved to the bottom (same look as the pay-period detail); totals check stays on planned amounts
  const bRow = (it) => {
    const dn = it.paid === true, rest = [it.when ? rawDate(it.when) : '', it.note || ''].filter(Boolean).join(' · ');
    const paidTxt = dn ? `<span class="done-tag">✓ Paid ${esc(exactMoney(typeof it.actual === 'number' ? it.actual : it.amount))}</span>${typeof it.actual === 'number' ? ` (plan ${esc(exactMoney(it.amount))})` : ''}` : '';
    const sub = [paidTxt, esc(rest)].filter(Boolean).join(' · ');
    return `<li class="${dn ? 'done' : ''}"><div class="bi-main"><span class="bi-name">${esc(it.item)}</span><span class="bi-amt">${esc(exactMoney(it.amount))}</span></div>${sub ? `<div class="bi-sub">${sub}</div>` : ''}</li>`;
  };
  const shown = e.breakdown.filter((it) => it.amount !== 0 || it.paid === true);
  const items = shown.filter((it) => it.paid !== true).map(bRow).join('') + shown.filter((it) => it.paid === true).map(bRow).join('');
  const rem = typeof e.remaining === 'number' ? e.remaining : (typeof e.spent === 'number' && typeof e.amount === 'number' ? Math.round((e.amount - e.spent) * 100) / 100 : null);
  // spent vs remaining donut (replaces the "Paid with" text when spending is tracked)
  const spentBox = (() => {
    if (typeof e.spent !== 'number') return '';
    const tot = typeof e.amount === 'number' && e.amount > 0 ? e.amount : e.spent + Math.max(rem || 0, 0);
    const over = rem != null && rem < 0;
    const frac = tot > 0 ? Math.min(e.spent / tot, 1) : 0, C = 2 * Math.PI * 42;
    const ring = `<svg class="ev-donut" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" class="dn-bg"/>${frac > 0 ? `<circle cx="50" cy="50" r="42" class="dn-spent${over ? ' over' : ''}" stroke-dasharray="${(frac * C).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 50 50)"/>` : ''}</svg>`;
    const mid = `<div class="dn-mid"><b>${esc(exactMoney(over ? -rem : (rem != null ? rem : 0)))}</b><span>${over ? 'over' : 'left'}</span></div>`;
    const leg = `<div class="dn-leg"><div><i class="sw-spent"></i><span>Spent</span><b>${esc(exactMoney(e.spent))}</b></div>${rem != null ? `<div class="${over ? 'neg' : 'pos'}"><i class="sw-left"></i><span>${over ? 'Over' : 'Remaining'}</span><b>${esc(exactMoney(Math.abs(rem)))}</b></div>` : ''}<p>${Math.round(frac * 100)}% of the budget used</p></div>`;
    return `<div class="ev-chart" role="img" aria-label="Spent ${esc(exactMoney(e.spent))}${rem != null ? ', ' + (over ? 'over by ' : 'remaining ') + esc(exactMoney(Math.abs(rem))) : ''}"><div class="dn-wrap">${ring}${mid}</div>${leg}</div>`;
  })();
  const diff = chk && !chk.matches ? `<p class="ev-diff">Note: the items add up to ${esc(exactMoney(chk.sumCents / 100))}, and the event total is ${e.amount == null ? 'not set' : esc(exactMoney(e.amount))}. Both are shown exactly as planned.</p>` : '';
  $('#evBody').innerHTML = `<h3 id="evTitle">${esc(e.name)}</h3>
    <p class="ev-date">${esc(rawDate(e.date))}${e.end_date ? ' → ' + esc(rawDate(e.end_date)) : ''}</p>
    <div class="ev-total"><span>Total</span><b>${e.amount == null ? 'TBD' : (e.estimated ? '~' : '') + esc(exactMoney(e.amount))}</b></div>
    ${spentBox}
    ${e.funding && typeof e.spent !== 'number' ? `<div class="ev-fund"><span>Paid with</span><b>${esc(e.funding)}</b></div>` : ''}
    <h4 class="ev-h">Breakdown</h4><ul class="ev-items">${items}</ul>${diff}
    <p class="ev-foot">Info only — not added to the totals.</p>`;
  showSheet();
}
function showSheet() {
  const wrap = $('#evWrap'); wrap.hidden = false; $('#evSheet').style.transform = ''; $('#evSheet').scrollTop = 0;
  if (!evOpen) { evOpen = true; history.pushState({ fdSheet: 'ev' }, ''); }
  setTimeout(() => $('#evClose').focus({ preventScroll: true }), 50);
}
function hideEvent() { $('#evWrap').hidden = true; evOpen = false; }
function closeEvent() { if (!evOpen) return; if (history.state && history.state.fdSheet === 'ev') history.back(); else hideEvent(); }
addEventListener('popstate', () => { if (evOpen) hideEvent(); });
document.addEventListener('click', (e) => {
  const ev = e.target.closest('[data-ev]'); if (ev) { openEvent(+ev.dataset.ev); return; }
  const pc = e.target.closest('[data-pc]'); if (pc) { openPaycheck(+pc.dataset.pc); return; }
  const cat = e.target.closest('[data-cat]'); if (cat) { openCategory(+cat.dataset.cat); return; }
  if (e.target.closest('[data-paychecks]')) { location.hash = '#paychecks'; return; }
  if (e.target.closest('[data-evclose]')) closeEvent();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && evOpen) closeEvent();
  const cat = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-cat]');
  if (cat) { e.preventDefault(); openCategory(+cat.dataset.cat); }
});
// swipe down to close
(() => {
  const sh = $('#evSheet'); let y0 = null, dy = 0;
  sh.addEventListener('touchstart', (e) => { if (sh.scrollTop <= 0) { y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; } }, { passive: true });
  sh.addEventListener('touchmove', (e) => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
  sh.addEventListener('touchend', () => { if (y0 === null) return; y0 = null; sh.style.transition = ''; if (dy > 90) closeEvent(); else sh.style.transform = ''; });
})();


/* ---------------- paychecks ---------------- */
const { paycheckCheck, pickCurrentPaycheck } = FDCalc;
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const payList = () => (DATA && DATA.paychecks && DATA.paychecks.frequency === 'list' ? DATA.paychecks.dates || [] : []);
const pcHasDetail = (p) => p && (Array.isArray(p.items) || typeof p.total_out === 'number' || typeof p.left_over === 'number');
const PC_TYPE = { bill: 'Bill', spending: 'Spending', savings: 'Savings', transfer: 'Moving money', event: 'Event', fee: 'Fee' };
const signed = (n) => (typeof n === 'number' ? exactMoney(n) : '—');
const pcCents = (n) => Math.round((Number(n) || 0) * 100);
function pcOtherIncome(p) {
  return (p.other_income || []).reduce((a, o) => a + pcCents(o.amount), 0);
}
/* Left over is based on the full paycheck. Some rows are not shown on the dashboard, so
 * Amount + visible other income - visible total out can miss the stored left over.
 * Show the visible pieces plus one net line for what is not listed, so the numbers add up
 * without itemizing those rows. left_over itself is never changed. */
function pcHiddenNet(p) {
  if (typeof p.left_over !== 'number' || typeof p.total_out !== 'number' || p.amount == null) return 0;
  return pcCents(p.amount) + pcOtherIncome(p) - pcCents(p.total_out) - pcCents(p.left_over);
}
function pcLeftShown(p) {
  const end = p && p.period_end;
  const tl = (DATA && DATA.timeline) || [];
  if (end && tl.length) {
    let last = null;
    for (const e of tl) {
      if (e.date && e.date <= end && typeof e.balance_after === 'number') last = e.balance_after;
    }
    if (typeof last === 'number') return last;
  }
  return p.left_over;
}
function pcStats(p) {
  const left = pcLeftShown(p);
  return `<div class="pc-stats">${p.amount != null ? `<div>Amount<b>${esc(exactMoney(p.amount))}</b></div>` : ''}
    ${typeof left === 'number' ? `<div class="${left < 0 ? 'neg' : 'pos'}">Left over<b>${esc(signed(left))}</b></div>` : ''}</div>`;
}
function renderPayNow(t) {
  const list = payList(), i = pickCurrentPaycheck(list, isoDay(t));
  $('#paySec').hidden = i < 0;
  if (i < 0) return;
  const p = list[i], upcoming = p.date > isoDay(t);
  $('#hPay').textContent = upcoming ? 'Next paycheck' : 'This paycheck';
  const detail = pcHasDetail(p);
  $('#payNow').innerHTML = `${detail ? `<button type="button" class="pc-hit" data-pc="${i}" aria-label="Paycheck ${esc(p.date)} — see details">` : '<div class="pc-hit">'}
      <div class="pc-head"><span class="pc-date">💵 ${esc(rawDate(p.date))}${p.label ? ` <span class="pc-label">Check ${esc(p.label)}</span>` : ''}</span>${detail ? '<span class="chev" aria-hidden="true">›</span>' : ''}</div>
      ${p.period_end ? `<div class="pc-period">Covers through ${esc(rawDate(p.period_end))}</div>` : ''}
      ${pcStats(p)}
    ${detail ? '</button>' : '</div>'}
    <button class="see-all" type="button" data-paychecks>All paychecks →</button>`;
  $('#payNow').classList.add('reveal');
}
function renderPaychecks() {
  const list = payList(), t = today0(), cur = pickCurrentPaycheck(list, isoDay(t));
  $('#pcList').innerHTML = list.map((p, i) => {
    const detail = pcHasDetail(p), past = i < cur, tag = detail ? `button type="button" data-pc="${i}"` : 'div';
    return `<${tag} class="card pc-card${i === cur ? ' current' : ''}${past ? ' past' : ''}" id="pc-${i}">
      <div class="pc-head"><span class="pc-date">${esc(rawDate(p.date))}${p.label ? ` <span class="pc-label">Check ${esc(p.label)}</span>` : ''}</span>
      ${i === cur ? `<span class="badge cur">${p.date > isoDay(t) ? 'Next' : 'This paycheck'}</span>` : past ? '<span class="badge past">Past</span>' : ''}${detail ? '<span class="chev" aria-hidden="true">›</span>' : ''}</div>
      ${pcStats(p)}</${detail ? 'button' : 'div'}>`;
  }).join('') || '<div class="card empty">No paychecks yet.</div>';
  return cur;
}
function openPaycheck(i) {
  const p = payList()[i]; if (!pcHasDetail(p)) return;
  const chk = paycheckCheck(p), today = isoDay(today0());
  // done = marked paid, or dated before today (unless marked paid:false). Still-to-pay first (by date), done at the bottom.
  const isDone = (it) => it.paid === true || (it.paid !== false && it.date < today);
  const tagged = (p.items || []).filter((it) => it.amount !== 0).map((it, k) => ({ it, k, done: isDone(it) }));
  const byDate = (a, b) => a.it.date.localeCompare(b.it.date) || a.k - b.k;
  const open = tagged.filter((x) => !x.done).sort(byDate), done = tagged.filter((x) => x.done).sort(byDate);
  const row = ({ it, done: dn }) => {
    const mv = it.type === 'transfer';
    const due = it.due_date && it.due_date !== it.date ? `due ${mdIso(it.due_date)}${it.date > it.due_date ? ' (after due date)' : ''}` : '';
    const sub = [rawDate(it.date), due, it.account, it.note].filter(Boolean).join(' · ');
    const doneTag = dn ? `<span class="done-tag">✓ ${mv || it.type === 'event' ? 'Done' : 'Paid'}</span> · ` : '';
    return `<li class="${mv ? 'mv' : ''}${dn ? ' done' : ''}"><div class="bi-main"><span class="bi-name">${it.type === 'bill' ? `<span class="emoji mini">${FDLogos.logoHtml(it.name)}</span>` : ''}${esc(it.name)}${it.protected ? `<span class="badge prot">${SHIELD}Protected</span>` : ''}</span>
      <span class="bi-amt">${it.amount == null ? 'TBD' : (it.estimated ? '~' : '') + esc(exactMoney(it.amount))}</span></div>
      <div class="bi-sub">${doneTag}<span class="pc-type ${mv ? 'mv' : ''}">${mv ? '⇄ Moving money · not in total out' : PC_TYPE[it.type] || it.type}</span>${sub ? ' · ' + esc(sub) : ''}</div></li>`;
  };
  const rows = open.map(row).join('');
  const doneRows = done.map(row).join('');
  const oi = (p.other_income || []).map((o) => `<li><div class="bi-main"><span class="bi-name">${esc(o.name || 'Other income')}</span><span class="bi-amt pos">${o.amount == null ? 'TBD' : (o.estimated ? '~' : '') + '+' + esc(exactMoney(o.amount))}</span></div>${o.date || o.account || o.note ? `<div class="bi-sub">${esc([o.date ? rawDate(o.date) : '', o.account, o.note].filter(Boolean).join(' · '))}</div>` : ''}</li>`).join('');
  const diff = chk && !chk.matches ? `<p class="ev-diff">Note: the items (not counting moving money) add up to ${esc(exactMoney(chk.sumCents / 100))}, and total out is ${chk.totalCents === null ? 'not set' : esc(exactMoney(p.total_out))}. Both are shown exactly as planned.</p>` : '';
  $('#evBody').innerHTML = `<h3 id="evTitle">Paycheck${p.label ? ' ' + esc(p.label) : ''}</h3>
    <p class="ev-date">${esc(rawDate(p.date))}${p.period_end ? ' → ' + esc(rawDate(p.period_end)) : ''}</p>
    ${p.amount != null ? `<div class="ev-total"><span>Check amount</span><b>${esc(exactMoney(p.amount))}</b></div>` : ''}
    ${p.note ? `<p class="bi-sub" style="margin:0 4px 8px">${esc(p.note)}</p>` : ''}
    ${rows ? `<h4 class="ev-h">${doneRows ? 'Still to pay' : 'Where it goes'}</h4><ul class="ev-items">${rows}</ul>` : ''}
    ${doneRows ? `<h4 class="ev-h done-h">${rows ? 'Already paid' : 'All paid'}</h4><ul class="ev-items">${doneRows}</ul>` : ''}
    <div class="pc-sum">
      ${typeof pcLeftShown(p) === 'number' ? `<div class="${pcLeftShown(p) < 0 ? 'neg' : 'pos'}"><span>Left over</span><b>${esc(signed(pcLeftShown(p)))}</b></div>` : ''}
    </div>
    ${oi ? `<h4 class="ev-h">Other income</h4><ul class="ev-items">${oi}</ul>` : ''}`;
  showSheet();
}
/* ---------------- category actuals (from the budget file) ---------------- */
const { actualStatus, trackedTotals } = FDCalc;
function asOfTxt(v) {
  if (typeof v !== 'string') return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return rawDate(v);
  const d = new Date(v); if (isNaN(d)) return v;
  return `${rawDate(isoDay(d))} ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}
const PER_WORD = { week: 'week', month: 'month', paycheck: 'paycheck' };
function staleTxt(st, a, period) {
  return st.stale === 'ended' ? `These numbers are from the previous ${PER_WORD[period] || 'period'} (ended ${esc(rawDate(a.period_end))}).`
    : `These numbers are from the previous period. Last update was before ${esc(rawDate(a.period_start))}.`;
}
function friendlyMonthDate(v) {
  if (typeof v !== 'string' || !v) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return fmtD(parseD(v), { weekday: 'short', month: 'short', day: 'numeric' });
  const d = new Date(v); if (isNaN(d)) return v;
  return `${fmtD(d, { weekday: 'short', month: 'short', day: 'numeric' })} at ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

function plainNote(note) {
  if (!note) return '';
  return String(note).replace(/;?\s*shown for info only/ig, '').replace(/\s{2,}/g, ' ').trim();
}
function plainFurnitureNote(note) {
  if (!note) return '';
  return String(note).replace(/,?\s*after the 12\/13\s+\S+\s+cash couch/i, '').replace(/\s{2,}/g, ' ').trim();
}
function openCategory(i) {
  const c = DATA && DATA.categories && DATA.categories[i];
  const st = actualStatus(c, isoDay(today0())); if (!st) return;
  const a = c.actual;
  const rows = st.transactions.map((x) => `<li><div class="bi-main"><span class="bi-name">${esc(x.merchant)}</span><span class="bi-amt">${x.amount == null ? 'TBD' : esc(exactMoney(x.amount))}</span></div>
    <div class="bi-sub">${esc([friendlyMonthDate(x.date), x.account].filter(Boolean).join(' · '))}</div></li>`).join('');
  const staleFriendly = st.stale ? staleTxt(st, a, c.period).replace(/\d{4}-\d{2}-\d{2} \([A-Za-z]{3}\)/g, (m) => friendlyMonthDate(m)) : '';
  $('#evBody').innerHTML = `<h3 id="evTitle">${esc(c.icon ? c.icon + ' ' : '')}${esc(c.name)}</h3>
    <p class="ev-date">${esc(friendlyMonthDate(a.period_start))} – ${esc(friendlyMonthDate(a.period_end))}</p>
    <div class="ev-total"><span>Spent</span><b>${esc(exactMoney(st.spent))}</b></div>
    <div class="pc-sum">
      ${st.plan != null ? `<div><span>Plan</span><b>${esc(exactMoney(st.plan))}</b></div>` : ''}
      ${st.left != null ? `<div class="${st.left < 0 ? 'neg' : 'pos'}"><span>Left</span><b>${esc(exactMoney(st.left))}</b></div>` : ''}
    </div>
    ${plainNote(st.note) ? `<p class="act-note sheet">${esc(plainNote(st.note))}</p>` : ''}
    <p class="cat-asof">Updated ${esc(friendlyMonthDate(a.as_of))}</p>
    ${st.stale ? `<p class="stale-note">${staleFriendly}</p>` : ''}
    <h4 class="ev-h">Purchases</h4>
    ${rows ? `<ul class="ev-items">${rows}</ul>` : `<p class="bi-sub" style="margin:0 4px 8px">${st.upcoming ? 'This period hasn’t started yet.' : 'No purchases yet this period.'}</p>`}`;
  showSheet();
}
let pcScroll = 0;
function showPaychecks(on) { applyDashTab(on ? 'paychecks' : tabFromHash()); }
$('#pcBack').addEventListener('click', () => { if (location.hash === '#paychecks') history.back(); else showPaychecks(false); });
addEventListener('hashchange', () => showPaychecks(location.hash === '#paychecks'));

/* ---------------- furniture view & tab bar ---------------- */
function setActiveTab(tab) {
  document.querySelectorAll('#tabBar [data-tab]').forEach((btn) => {
    const on = btn.dataset.tab === tab;
    btn.classList.toggle('active', on);
    if (on) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
  });
}
function renderFurnitureCard(d) {
  const f = d && d.furniture_fund;
  const sec = $('#furnSec'), tabBtn = $('#tabFurn');
  if (tabBtn) tabBtn.hidden = !f;
  if (!sec) return;
  sec.hidden = !f;
  if (!f) return;
  const start = typeof f.starting === 'number' ? f.starting : 0;
  const spent = typeof f.spent === 'number' ? f.spent : 0;
  const rem = typeof f.remaining === 'number' ? f.remaining : Math.round((start - spent) * 100) / 100;
  const pct = start > 0 ? Math.min(100, Math.round((spent / start) * 100)) : 0;
  const over = rem < 0;
  const cnt = (f.items || []).length;
  $('#furnMini').innerHTML = '<div class="furn-mini-top">' +
    '<div class="emoji">' + esc(f.icon || '🛋️') + '</div>' +
    '<div class="grow"><div class="furn-mini-title">' + esc(f.name || 'Furniture') + '</div>' +
    '<div class="sub">Spent ' + esc(exactMoney(spent)) + ' of ' + esc(exactMoney(start)) + ' · ' + cnt + ' ' + (cnt === 1 ? 'item' : 'items') + '</div></div>' +
    '<div class="furn-mini-right"><b class="' + (over ? 'over' : 'pos') + '">' + esc(exactMoney(Math.abs(rem))) + '</b><span>' + (over ? 'over' : 'left') + '</span></div>' +
    '<span class="chev" aria-hidden="true">›</span></div>' +
    '<div class="furn-bar"><i style="width:' + pct + '%" class="' + (over ? 'over' : '') + '"></i></div>';
}
function renderFurniture() {
  const f = DATA && DATA.furniture_fund;
  if (!f) return;
  const start = typeof f.starting === 'number' ? f.starting : 0;
  const spent = typeof f.spent === 'number' ? f.spent : 0;
  const rem = typeof f.remaining === 'number' ? f.remaining : Math.round((start - spent) * 100) / 100;
  const over = rem < 0;
  const frac = start > 0 ? Math.min(spent / start, 1) : 0;
  const pct = Math.round(frac * 100);
  const C = 2 * Math.PI * 42;
  $('#furnTitle').textContent = f.name || 'Furniture';
  const hFurn = $('#hFurn'); if (hFurn) hFurn.textContent = f.name || 'Furniture';
  const arc = frac > 0 ? '<circle cx="50" cy="50" r="42" class="dn-spent' + (over ? ' over' : '') + '" stroke-dasharray="' + (frac * C).toFixed(2) + ' ' + C.toFixed(2) + '" transform="rotate(-90 50 50)"/>' : '';
  const donut = '<svg class="ev-donut" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" class="dn-bg"/>' + arc + '</svg>';
  $('#furnHero').innerHTML = '<div class="furn-hero-main">' +
    '<div class="dn-wrap">' + donut + '<div class="dn-mid"><b>' + pct + '%</b><span>used</span></div></div>' +
    '<div class="furn-hero-copy"><div class="furn-lbl">' + (over ? 'Over budget' : 'Left in fund') + '</div>' +
    '<div class="furn-big ' + (over ? 'over' : 'pos') + '">' + esc(exactMoney(Math.abs(rem))) + '</div>' +
    (f.as_of ? '<div class="asof">as of ' + esc(asOfTxt(f.as_of)) + '</div>' : '') + '</div></div>' +
    '<div class="furn-stats">' +
    '<div class="furn-stat"><span>Started with</span><b>' + esc(exactMoney(start)) + '</b></div>' +
    '<div class="furn-stat"><span>Total spent</span><b class="spent-val">' + esc(exactMoney(spent)) + '</b></div>' +
    '<div class="furn-stat"><span>Remaining</span><b class="' + (over ? 'over' : 'pos') + '">' + esc(exactMoney(rem)) + '</b></div></div>';
  const items = f.items || [];
  $('#furnCount').textContent = items.length + ' ' + (items.length === 1 ? 'purchase' : 'purchases');
  $('#furnList').innerHTML = items.length ? items.map((it) => {
    const dt = fmtD(parseD(it.date), { month: 'short', day: 'numeric' });
    const acct = it.account ? '<span class="acct-pill">' + esc(it.account) + '</span> ' : '';
    return '<div class="row furn-row"><div class="furn-date">' + esc(dt) + '</div>' +
      '<div class="grow"><div class="name">' + esc(it.item) + '</div>' +
      '<div class="sub">' + acct + (it.note ? esc(it.note) : '') + '</div></div>' +
      '<div class="furn-amt">' + esc(exactMoney(it.amount)) + '</div></div>';
  }).join('') + '<div class="furn-foot"><div><span>Total spent</span><b>' + esc(exactMoney(spent)) + '</b></div>' +
    '<div class="' + (over ? 'over' : 'pos') + '"><span>Left</span><b>' + esc(exactMoney(rem)) + '</b></div></div>'
    : '<div class="empty">No furniture purchases recorded yet.</div>';
  const noteEl = $('#furnNote');
  const furnNote = plainFurnitureNote(f.note);
  if (furnNote) { noteEl.textContent = furnNote; noteEl.hidden = false; } else { noteEl.hidden = true; }
}
let furnScroll = 0;
function showFurniture(on) { applyDashTab(on ? 'furniture' : tabFromHash()); }
$('#furnBack').addEventListener('click', () => { if (location.hash === '#furniture') history.back(); else showFurniture(false); });
$('#furnMini').addEventListener('click', () => { location.hash = '#furniture'; });
$('#tabBar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  const tab = b.dataset.tab;
  if (tab === 'home') {
    if (location.hash && location.hash !== '#') history.pushState(null, '', location.pathname + location.search);
    applyDashTab('home');
  } else if (location.hash === '#' + tab) {
    applyDashTab(tab);
  } else {
    location.hash = '#' + tab;
  }
});

/* One screen per bottom tab. Sections inside #app are tagged data-panel; CSS hides the ones that belong to another tab. */
const DASH_TABS = ['home', 'furniture', 'paychecks', 'upcoming', 'bills', 'month', 'savings', 'timeline'];
const VIEW_TITLES = { upcoming: 'Upcoming events', bills: 'Bills due', month: 'This month', savings: 'Savings goal' };
function tabFromHash() {
  const h = (location.hash || '').replace(/^#/, '');
  return DASH_TABS.includes(h) && h !== 'home' ? h : 'home';
}
function applyDashTab(tab) {
  if (!DATA) return;
  if (!DASH_TABS.includes(tab)) tab = 'home';
  if (tab === 'furniture' && !DATA.furniture_fund) tab = 'home';
  const separate = tab === 'timeline' || tab === 'paychecks' || tab === 'furniture';
  $('#tlView').hidden = tab !== 'timeline';
  $('#pcView').hidden = tab !== 'paychecks';
  $('#furnView').hidden = tab !== 'furniture';
  $('#app').hidden = separate;
  document.body.dataset.view = tab;
  let cur = -1;
  if (tab === 'timeline') { tlWeeks = 3; renderTimeline(); }
  if (tab === 'paychecks') cur = renderPaychecks();
  if (tab === 'furniture') renderFurniture();
  setActiveTab(tab);
  scrollTo(0, 0);
  if (tab === 'paychecks') requestAnimationFrame(() => { const el = $('#pc-' + cur); if (el && cur > 0) { const y = el.getBoundingClientRect().top + scrollY - 80; scrollTo(0, Math.max(0, y)); } });
  const btn = document.querySelector('#tabBar [data-tab="' + tab + '"]');
  if (btn && btn.scrollIntoView) btn.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}

let toastT;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200); }

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-more],[data-timeline]'); if (!t) return;
  if ('timeline' in t.dataset) { location.hash = '#timeline'; }
  else if ('more' in t.dataset) { render.allBills = !render.allBills; refreshView(); }
});
function refreshView() { const y = scrollY; render(); if (!$('#tlView').hidden) renderTimeline(); if (!$('#pcView').hidden) renderPaychecks(); if (!$('#furnView').hidden) renderFurniture(); scrollTo(0, y); }

/* ---------------- boot / lock (4-digit PIN, checked by the relay; see pin-gate.js) ---------------- */
function showLock() { location.reload(); } // the key changed or got lost: start over (asks for the PIN again)
function showApp() { $('#app').hidden = false; $('#tabBar').hidden = false; render(); applyDashTab(tabFromHash()); }

function boot() {
  PinGate.start({
    title: 'Family Dashboard', icon: 'icons/icon-192.png', theme: 'dark', lockMount: '.top-btns',
    onKey: async (key, kid) => { const k = { key, kid }; DATA = DEMO ? demoData() : await decryptData(k); KEY = k; lastCheck = Date.now(); showApp(); },
  });
  if (window.DemoMode) {
    DemoMode.bindTripleTap(['#hello', '#today'], () => DemoMode.toggle(DEMO_APP));
    if (DEMO) DemoMode.pill('.top-btns', { where: 'start', margin: '0 2px 0 0' });
  }
}

/* ---------------- refresh: button, pull-to-refresh, foreground, timer ---------------- */
let refreshing = false, lastCheck = 0;
const sig = (d) => d ? (d.published_at || '') + '|' + (d.updated_at || '') : '';
async function refreshData({ silent = false } = {}) {
  if (refreshing || !DATA) return; refreshing = true; lastCheck = Date.now();
  const btn = $('#refreshTop'); btn.classList.add('spin');
  if (!silent) $('#app').classList.add('refreshing');
  try {
    if (!KEY) return;
    const fresh = DEMO ? demoData() : await decryptData(KEY); // data.enc?t=<now>, cache:'no-store'; SW is network-first for it
    const changed = sig(fresh) !== sig(DATA);
    DATA = fresh;
    if (changed || !silent) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.remove('in'));
      await new Promise((r) => setTimeout(r, silent ? 0 : 180));
      refreshView();
      if (changed) { const u = $('#updated'); u.classList.add('fresh'); setTimeout(() => u.classList.remove('fresh'), 2500); }
    }
    if (!silent) toast(changed ? 'New numbers loaded' : 'Already up to date');
    else if (changed) toast('Numbers updated');
  } catch (e) {
    if (e.code === 'KID') { DATA = null; KEY = null; return showLock(); }
    if (!silent) toast(navigator.onLine === false ? 'You’re offline — showing the last numbers' : 'Couldn’t refresh — try again in a bit');
  } finally { refreshing = false; btn.classList.remove('spin'); $('#app').classList.remove('refreshing'); }
}
$('#refreshTop').addEventListener('click', () => { checkForUpdate(); onRefreshTap(); });

/* ---------------- live refresh: ↻ asks the updater to rebuild the numbers ----------------
 * The webhook URL + key live ONLY in the encrypted data (DATA.refresh), so only unlocked phones have them.
 * One tap → one POST. A successful request disables ↻ for 30 min (cooldown, shared across phones through the
 * published last_refresh_request when the updater records it; per-phone otherwise via localStorage). While the update
 * runs we poll data.enc every 45 s until published_at is newer than the tap, then show the new time. After 15 min
 * without new data: "Still waiting — try again later". If the request is blocked or refused we say so and only
 * re-fetch the current numbers — never pretend it worked. Pull-to-refresh stays a plain re-fetch. */
const LR_KEY = 'fd:refresh:tap';
let lrTimer = null, lrNote = '';
const lrCfg = () => (!DEMO && DATA && DATA.refresh && DATA.refresh.url ? DATA.refresh : null); // never in demo mode
const hm = (ms) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
function lrState(now = Date.now()) {
  let tap = ''; try { tap = localStorage.getItem(LR_KEY) || ''; } catch {}
  return FDCalc.refreshState({ cfg: lrCfg(), tap, shared: DATA && DATA.last_refresh_request, published: DATA && DATA.published_at, now });
}
function lrRender() {
  const st = lrState(), btn = $('#refreshTop'), el = $('#refreshStatus');
  const lock = st.kind === 'updating' || st.kind === 'cooldown' || st.kind === 'late';
  btn.disabled = lock; btn.classList.toggle('lr-busy', st.kind === 'updating'); btn.setAttribute('aria-disabled', String(lock));
  btn.setAttribute('aria-label', st.kind === 'off' ? 'Refresh numbers' : lock ? 'Refresh not available yet' : 'Update the numbers now');
  let msg = lrNote;
  if (st.kind === 'updating') msg = 'Updating… this takes a few minutes';
  else if (st.kind === 'late') msg = `Still waiting — try again later. Next refresh available at ${hm(st.next)}`;
  else if (st.kind === 'cooldown') msg = `Next refresh available at ${hm(st.next)}`;
  el.textContent = msg; el.hidden = !msg; el.classList.toggle('warn', !!lrNote && !lock);
  clearInterval(lrTimer); lrTimer = null;
  if (st.kind === 'updating') lrTimer = setInterval(lrPoll, 45e3);
  else if (lock) lrTimer = setInterval(lrRender, 30e3); // re-enable when the cooldown ends
}
async function lrPoll() {
  if (document.hidden) return;
  const before = Date.parse(DATA && DATA.published_at) || 0;
  await refreshData({ silent: true });
  const after = Date.parse(DATA && DATA.published_at) || 0;
  if (after > before && lrState().kind !== 'updating') toast('New numbers are in');
  lrRender();
}
async function onRefreshTap() {
  const cfg = lrCfg();
  if (!cfg || DEMO) return refreshData();               // no live refresh configured (or demo) → plain re-fetch / rebuild
  if (lrState().kind !== 'idle') return lrRender();
  const btn = $('#refreshTop'); btn.disabled = true; btn.classList.add('spin'); lrNote = '';
  $('#refreshStatus').textContent = 'Asking for an update…'; $('#refreshStatus').hidden = false;
  let status = 0, next = 0;
  try {
    // the relay adds the credentials server-side; the phone sends only a tiny body
    const r = await fetch(cfg.url, { method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source: 'family-dashboard' }) });
    status = r.status;
    if (status === 429) { try { const j = await r.json(); next = Date.parse(j && j.next_at) || 0; } catch {} }
  } catch { status = 0; }                                 // network error or blocked by the browser (CORS)
  try { sessionStorage.setItem('fd:refresh:last', JSON.stringify({ status, at: new Date().toISOString() })); } catch {}
  btn.classList.remove('spin');
  if (status >= 200 && status < 300) {
    try { localStorage.setItem(LR_KEY, new Date().toISOString()); } catch {}
    lrRender(); return;
  }
  lrNote = status === 0 ? 'Couldn’t start an update from this phone (the request was blocked). Showing the latest numbers instead.'
    : status === 429 ? `An update was asked for recently${next ? ` — next refresh available at ${hm(next)}` : ''}. Showing the latest numbers.`
    : `The updater didn’t accept the request (error ${status}). Showing the latest numbers instead.`;
  lrRender(); await refreshData(); lrRender();
}
// back to the foreground -> check for new data (at most once a minute)
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastCheck > 60e3) refreshData({ silent: true }); });
addEventListener('pageshow', (e) => { if (e.persisted) refreshData({ silent: true }); });
addEventListener('online', () => refreshData({ silent: true }));
// while open, re-check every 15 min (data is republished every ~2 h)
setInterval(() => { if (!document.hidden) refreshData({ silent: true }); }, 15 * 60e3);

// pull-to-refresh (touch devices)
(() => {
  const ptr = $('#ptr'); let y0 = null, dy = 0;
  const sheetOpen = () => !$('#evWrap').hidden;
  addEventListener('touchstart', (e) => { if (scrollY <= 0 && !refreshing && DATA && !sheetOpen() && (!$('#app').hidden || !$('#tlView').hidden || !$('#pcView').hidden)) { y0 = e.touches[0].clientY; dy = 0; } }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (y0 === null) return; dy = e.touches[0].clientY - y0;
    if (dy <= 0 || scrollY > 0) { ptr.style.transform = ''; ptr.style.opacity = ''; return; }
    const d = Math.min(110, dy * 0.5); ptr.classList.add('pulling');
    ptr.style.transform = `translateY(${d - 60}px) rotate(${d * 3}deg)`; ptr.style.opacity = Math.min(1, d / 60);
  }, { passive: true });
  addEventListener('touchend', async () => {
    if (y0 === null) return; y0 = null; ptr.classList.remove('pulling');
    if (dy * 0.5 > 70) {
      ptr.style.transform = 'translateY(10px)'; ptr.style.opacity = 1; ptr.classList.add('spin');
      checkForUpdate(); await refreshData(); ptr.classList.remove('spin');
    }
    ptr.style.transform = ''; ptr.style.opacity = '';
  });
})();

/* ---------------- app updates ----------------
 * The shell is cache-first, so a launch shows the cached version while the browser fetches the new sw.js; a phone that
 * only resumes the app from the background never navigates, so it never checks at all. Fix:
 *  - register with updateViaCache:'none' (sw.js never comes from the HTTP cache) and check for a new sw.js on start,
 *    whenever the app comes to the foreground, on refresh / pull-to-refresh, and every 30 minutes;
 *  - the new sw skipWaiting()s + clients.claim()s; when it takes over (controllerchange) the page reloads itself so the
 *    new code runs right away — unless a sheet is open or the PIN screen is up, then a small "Update ready" bar
 *    is shown and the reload happens on tap (or the next time the app is backgrounded). */
let swReg = null, reloading = false, updatePending = false;
const busy = () => !$('#evWrap').hidden || PinGate.isOpen();
function applyUpdate() { if (reloading) return; reloading = true; location.reload(); }
function checkForUpdate() { if (swReg) swReg.update().catch(() => {}); }
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  let hadController = !!navigator.serviceWorker.controller; // the very first install's claim needs no reload
  navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then((r) => { swReg = r; checkForUpdate(); }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) { hadController = true; return; }
    if (reloading) return;
    if (!busy()) return applyUpdate();
    updatePending = true; $('#updBar').hidden = false;
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (updatePending) applyUpdate(); } else checkForUpdate(); });
  setInterval(checkForUpdate, 30 * 60e3);
  $('#updBtn').addEventListener('click', applyUpdate);
}
boot();
})();

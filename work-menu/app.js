/* Lunchpad. Menu text comes only from menu.enc, after the PIN.
 * Decrypt matches tools/encrypt-menu. Keep these in sync:
 *   AES-256-GCM, AAD "lunchpad:menu:v1", PBKDF2-SHA256, salt and iterations from the file.
 * PIN normalization matches family-dashboard: NFKC, trim, collapsed spaces, lowercase.
 */
'use strict';
(function () {
  const AAD = new TextEncoder().encode('lunchpad:menu:v1');
  const TZ = 'America/Chicago';

  function b64(s) {
    const bin = atob(s);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function normPin(p) {
    return String(p).normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  }
  function clean(v) {
    if (v == null) return '';
    return String(v).trim();
  }
  function el(tag, attrs, kids) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        const v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else node.setAttribute(k, v === true ? '' : String(v));
      });
    }
    (kids || []).forEach((kid) => {
      if (kid == null || kid === false) return;
      node.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
    });
    return node;
  }
  function hoursLines(hours) {
    if (hours == null || hours === '') return [];
    const list = Array.isArray(hours) ? hours : [hours];
    return list.map(clean).filter(Boolean);
  }
  function allergenText(v) {
    if (v == null || v === '') return '';
    const list = Array.isArray(v) ? v : [v];
    return list.map(clean).filter(Boolean).join(', ');
  }
  function chicagoToday(now) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(now || new Date());
  }
  function dateParts(iso) {
    const bits = String(iso).split('-').map(Number);
    const dt = new Date(bits[0], bits[1] - 1, bits[2]);
    if (Number.isNaN(dt.getTime())) return null;
    return {
      wd: dt.toLocaleDateString('en-US', { weekday: 'short' }),
      mon: dt.toLocaleDateString('en-US', { month: 'short' }),
      day: dt.getDate()
    };
  }
  function isDate(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !!dateParts(v); }
  function updatedLine(iso) {
    const p = dateParts(iso);
    return p ? 'Updated ' + p.mon + ' ' + p.day : '';
  }
  function mealsLine(iso) {
    if (!isDate(iso)) return { text: '', stale: false };
    const p = dateParts(iso);
    if (iso !== chicagoToday()) return { text: 'Menu from ' + p.wd + ' ' + p.mon + ' ' + p.day, stale: true };
    return { text: 'Updated ' + p.mon + ' ' + p.day, stale: false };
  }
  function rotationLabel(r) {
    if (r === 'daily') return 'Today';
    if (r === 'weekly') return 'This week';
    return 'Special';
  }
  function chicagoLong() {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: TZ, weekday: 'long', month: 'long', day: 'numeric'
    }).format(new Date());
  }

  async function fetchEnvelope() {
    const r = await fetch('menu.enc?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('menu ' + r.status);
    return r.json();
  }
  async function deriveKey(pin, env) {
    if (!env || env.v !== 1 || env.alg !== 'AES-256-GCM' || !env.salt || !env.iv || !env.ct) {
      throw new Error('format');
    }
    let iterations = Number(env.iterations || 600000);
    if (!Number.isFinite(iterations)) iterations = 600000;
    iterations = Math.min(2000000, Math.max(100000, Math.floor(iterations)));
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(normPin(pin)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt: b64(env.salt), iterations: iterations },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
  }
  async function decryptEnvelope(env, key) {
    const pt = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64(env.iv), additionalData: AAD },
      key,
      b64(env.ct)
    );
    return JSON.parse(new TextDecoder().decode(pt));
  }
  async function deriveFromPin(pin) {
    const env = await fetchEnvelope();
    const key = await deriveKey(pin, env);
    await decryptEnvelope(env, key);
    return { key: key, kid: env.kid || '' };
  }
  async function openMenu(key, kid) {
    const env = await fetchEnvelope();
    if (kid && env.kid && env.kid !== kid) {
      const e = new Error('kid');
      e.code = 'KID';
      throw e;
    }
    return prepare(await decryptEnvelope(env, key));
  }

  function prepare(menu) {
    const spots = menu && Array.isArray(menu.spots) ? menu.spots : [];
    const used = new Set();
    return {
      spots: spots.map((spot, i) => {
        const copy = spot && typeof spot === 'object' ? spot : {};
        let id = String(copy.id || '').replace(/[^A-Za-z0-9_-]/g, '');
        if (!id || used.has(id)) id = 'spot-' + (i + 1);
        used.add(id);
        copy.id = id;
        return copy;
      })
    };
  }

  function renderItem(item) {
    if (!item || typeof item !== 'object') return null;
    const name = clean(item.name);
    if (!name) return null;
    const desc = clean(item.description);
    const allergens = allergenText(item.allergens);
    const price = clean(item.price);
    const flags = [];
    if (item.vegetarian === true) flags.push(el('span', { class: 'flag veg', text: 'Vegetarian' }));
    if (item.halal === true) flags.push(el('span', { class: 'flag', text: 'Halal' }));
    const compact = !desc && !allergens && !flags.length;
    return el('article', { class: 'item' + (compact ? ' compact' : '') }, [
      el('div', { class: 'item-top' }, [
        el('h3', { text: name }),
        price ? el('span', { class: 'item-price', text: price }) : null
      ]),
      flags.length ? el('p', { class: 'flags' }, flags) : null,
      desc ? el('p', { class: 'desc', text: desc }) : null,
      allergens ? el('p', { class: 'allergens', text: 'Contains ' + allergens }) : null
    ]);
  }

  function sectionKids(section, skipTitle) {
    const kids = [];
    const name = clean(section.name);
    const price = clean(section.price);
    if (!skipTitle && (name || price)) {
      kids.push(el('div', { class: 'sec-head' }, [
        name ? el('h2', { text: name }) : null,
        price ? el('span', { class: 'sec-price', text: price }) : null
      ]));
    }
    const note = clean(section.note);
    if (note) kids.push(el('p', { class: 'note', text: note }));
    (Array.isArray(section.items) ? section.items : []).forEach((item) => {
      const node = renderItem(item);
      if (node) kids.push(node);
    });
    (Array.isArray(section.sections) ? section.sections : []).forEach((sub) => {
      const node = renderSection(sub);
      if (node) kids.push(node);
    });
    return kids;
  }
  function renderSection(section) {
    if (!section || typeof section !== 'object') return null;
    const kids = sectionKids(section, !!section.collapsed);
    if (!kids.length) return null;
    if (section.collapsed) {
      return el('details', { class: 'fold' }, [
        el('summary', {}, [
          el('span', { class: 'fold-name', text: clean(section.name) || 'More' }),
          el('span', { class: 'fold-show', text: 'Show', 'aria-hidden': 'true' }),
          el('span', { class: 'fold-hide', text: 'Hide', 'aria-hidden': 'true' })
        ])
      ].concat(kids));
    }
    return el('section', { class: 'block' }, kids);
  }

  function renderSpecial(special) {
    if (!special || typeof special !== 'object' || !clean(special.name)) return null;
    const when = isDate(special.updated) ? updatedLine(special.updated) : '';
    const item = renderItem(special);
    if (!item) return null;
    return el('section', { class: 'feature' }, [
      el('div', { class: 'feature-top' }, [
        el('span', { class: 'label', text: rotationLabel(special.rotation) }),
        when ? el('span', { class: 'when', text: when }) : null
      ]),
      item
    ]);
  }
  function renderMeals(meals) {
    if (!meals || typeof meals !== 'object' || !Array.isArray(meals.items)) return null;
    const items = meals.items.map(renderItem).filter(Boolean);
    if (!items.length) return null;
    const when = mealsLine(meals.updated);
    return el('section', { class: 'feature meals' }, [
      el('div', { class: 'feature-top' }, [
        el('span', { class: 'label', text: 'Today' }),
        when.text ? el('span', { class: 'when' + (when.stale ? ' stale' : ''), text: when.text }) : null
      ])
    ].concat(items));
  }
  function metaBlock(spot) {
    const lines = hoursLines(spot.hours);
    const kids = [];
    if (lines.length) kids.push(el('p', { class: 'meta' }, lines.map((line) => el('span', { class: 'meta-line', text: line }))));
    const price = clean(spot.price);
    if (price) kids.push(el('p', { class: 'price', text: price }));
    return kids;
  }
  function renderTodayCard(spot) {
    const meals = renderMeals(spot.meals);
    const special = renderSpecial(spot.special);
    if (!meals && !special) return null;
    const name = clean(spot.name) || 'Menu';
    const full = el('button', {
      type: 'button',
      class: 'full-menu',
      text: 'Full menu',
      'aria-label': 'Full menu for ' + name
    });
    full.addEventListener('click', () => go(spot.id));
    return el('section', { class: 'today-card' }, [
      el('div', { class: 'card-head' }, [
        el('h2', { text: name }),
        full
      ])
    ].concat(metaBlock(spot), [meals, special]));
  }
  function renderToday(menu) {
    const cards = menu.spots.map(renderTodayCard).filter(Boolean);
    return [
      el('h1', { text: 'Today' }),
      el('p', { class: 'page-sub', text: chicagoLong() }),
      cards.length ? el('div', { class: 'stack' }, cards) : el('p', { class: 'empty', text: 'Nothing listed for today.' })
    ];
  }
  function renderSpot(spot) {
    const kids = [el('header', { class: 'spot-head' }, [
      el('h1', { text: clean(spot.name) || 'Menu' })
    ].concat(metaBlock(spot)))];
    const meals = renderMeals(spot.meals);
    const special = renderSpecial(spot.special);
    let any = false;
    if (meals) { kids.push(meals); any = true; }
    if (special) { kids.push(special); any = true; }
    (Array.isArray(spot.sections) ? spot.sections : []).forEach((section) => {
      const node = renderSection(section);
      if (node) { kids.push(node); any = true; }
    });
    if (!any) kids.push(el('p', { class: 'empty', text: 'Nothing listed right now.' }));
    return kids;
  }

  let MENU = null;
  function viewId() {
    const id = (location.hash || '').replace(/^#/, '');
    if (!id || id === 'today') return 'today';
    return MENU.spots.some((s) => s.id === id) ? id : 'today';
  }
  function paint() {
    const view = viewId();
    const panel = document.getElementById('panel');
    const nodes = view === 'today' ? renderToday(MENU) : renderSpot(MENU.spots.find((s) => s.id === view));
    panel.replaceChildren.apply(panel, nodes.filter(Boolean));
    const pill = document.getElementById('todayPill');
    if (pill) pill.hidden = view === 'today';
    MENU.spots.forEach((s) => {
      const tab = document.getElementById('tab-' + s.id);
      if (!tab) return;
      const on = s.id === view;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    if (view === 'today') {
      panel.removeAttribute('aria-labelledby');
      panel.setAttribute('aria-label', 'Today');
    } else {
      panel.removeAttribute('aria-label');
      panel.setAttribute('aria-labelledby', 'tab-' + view);
    }
    window.scrollTo(0, 0);
  }
  function go(view) {
    const next = view === 'today' ? 'today' : view;
    if ((location.hash || '').replace(/^#/, '') === next) { paint(); return; }
    location.hash = next;
  }
  function buildShell() {
    const tabs = el('nav', { class: 'tabs', role: 'tablist', 'aria-label': 'Restaurants' }, MENU.spots.map((spot) => {
      const tab = el('button', {
        type: 'button',
        role: 'tab',
        class: 'tab',
        id: 'tab-' + spot.id,
        'aria-controls': 'panel',
        'aria-selected': 'false',
        'aria-label': clean(spot.name) || clean(spot.short) || 'Menu',
        text: clean(spot.short) || clean(spot.name) || 'Menu'
      });
      tab.addEventListener('click', () => go(spot.id));
      return tab;
    }));
    const today = el('button', { type: 'button', class: 'today-pill', id: 'todayPill', hidden: true, text: 'Today' });
    today.addEventListener('click', () => go('today'));
    const brand = el('button', { type: 'button', class: 'brand', id: 'todayBtn' }, [
      el('img', { src: 'icons/icon.svg', alt: '', width: '40', height: '40' }),
      el('span', { class: 'brand-name', text: 'Lunchpad' })
    ]);
    brand.addEventListener('click', () => go('today'));
    const sticky = el('div', { class: 'sticky' }, [
      el('header', { class: 'top' }, [
        brand,
        el('div', { class: 'top-actions' }, [today, el('span', { id: 'lockSlot' })])
      ]),
      tabs
    ]);
    const panel = el('main', { id: 'panel', class: 'panel', role: 'tabpanel', 'aria-label': 'Today' });
    document.body.appendChild(sticky);
    document.body.appendChild(panel);
    window.addEventListener('hashchange', paint);
    paint();
  }

  let appStarted = false;
  function startApp(menu) {
    if (appStarted) return;
    appStarted = true;
    MENU = menu;
    buildShell();
  }

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
    }
    navigator.serviceWorker.register('sw.js').catch(() => {});
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {});
    });
  }

  PinGate.start({
    title: 'Lunchpad',
    icon: 'icons/icon-192.png',
    theme: 'dark',
    lockMount: '#lockSlot',
    derive: deriveFromPin,
    onKey: async (key, kid) => startApp(await openMenu(key, kid))
  });
})();

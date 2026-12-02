/* pin-gate.js — Lunchpad's 4-digit lock.
 * Look, timing, and controls are the family-dashboard lock (family-dashboard/pin-gate.js):
 * four dots, round pad, shake on a miss, "Checking…" / "Opening…", a non-extractable
 * CryptoKey remembered for 1 hour, a lock button, and a reload when the hour is up.
 *
 * Two differences, on purpose:
 *   - The key is derived on the phone from the PIN (app.js derive). The other apps ask
 *     the relay for a key; Lunchpad's menu is encrypted from the PIN alone.
 *   - The remembered key lives in its own IndexedDB ("lunchpad-session") and its own
 *     BroadcastChannel. Locking Lunchpad does not lock or unlock the other apps, and
 *     this file does not delete their databases.
 */
(function (root) {
  'use strict';
  var WINDOW_MS = 36e5;
  var SDB = 'lunchpad-session', SKEY = 'current';
  var noop = function () {};
  var bc = null; try { bc = new BroadcastChannel('lunchpad'); } catch (e) {}

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function sdb(mode, fn) {
    return new Promise(function (res, rej) {
      var r; try { r = indexedDB.open(SDB, 1); } catch (e) { return rej(e); }
      r.onupgradeneeded = function () { r.result.createObjectStore('s'); };
      r.onerror = function () { rej(r.error); };
      r.onsuccess = function () {
        var db = r.result, q;
        try {
          var tx = db.transaction('s', mode);
          q = fn(tx.objectStore('s'));
          tx.oncomplete = function () { db.close(); res(q && q.result); };
          tx.onerror = function () { db.close(); rej(tx.error); };
        } catch (e) { db.close(); rej(e); }
      };
    });
  }
  var sGet = function () { return sdb('readonly', function (s) { return s.get(SKEY); }); };
  var sPut = function (v) { return sdb('readwrite', function (s) { return s.put(v, SKEY); }); };
  var sDel = function () { return sdb('readwrite', function (s) { return s.delete(SKEY); }); };

  var started = false;
  function start(o) {
    if (started) return;
    started = true;
    var wrap = el('div', 'pg checking ' + (o.theme === 'light' ? 'light' : 'dark'));
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'pgTitle');
    var box = el('div', 'pg-box');
    if (o.icon) {
      var im = el('img', 'pg-icon');
      im.src = o.icon;
      im.alt = '';
      box.appendChild(im);
    }
    var h = el('h1', null, o.title || 'Locked');
    h.id = 'pgTitle';
    var sub = el('p', 'pg-sub', 'Enter your PIN');
    var dots = el('div', 'pg-dots');
    dots.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 4; i++) dots.appendChild(el('i'));
    var msg = el('p', 'pg-msg');
    msg.setAttribute('role', 'status');
    msg.setAttribute('aria-live', 'polite');
    var pad = el('div', 'pg-pad');
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
    var btn = {};
    keys.forEach(function (k) {
      var b = el('button', k === 'del' ? 'ghost' : k === '' ? 'sp' : null, k === 'del' ? 'Delete' : k);
      b.type = 'button';
      if (k === '') { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }
      if (k === 'del') b.setAttribute('aria-label', 'Delete last digit');
      b.addEventListener('click', function () { press(k); });
      btn[k] = b;
      pad.appendChild(b);
    });
    box.appendChild(h); box.appendChild(sub); box.appendChild(dots); box.appendChild(msg); box.appendChild(pad);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    document.documentElement.style.overflow = 'hidden';

    var pin = '', busy = false;
    function draw() { var d = dots.children; for (var j = 0; j < 4; j++) d[j].className = j < pin.length ? 'on' : ''; }
    function say(t, warn) { msg.textContent = t || ''; msg.className = 'pg-msg' + (warn ? ' warn' : ''); }
    function shake() {
      wrap.classList.remove('shake');
      void wrap.offsetWidth;
      wrap.classList.add('shake');
      if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) {}
    }
    function miss(e) {
      busy = false;
      wrap.classList.remove('busy');
      pin = '';
      draw();
      shake();
      if (e && e.code === 'KID') return say('The menu was just updated. Enter your PIN again.', true);
      if (e && e.name === 'OperationError') return say('Wrong PIN. Try again.', true);
      say('Couldn’t open it. Check your internet and try again.', true);
    }
    function press(k) {
      if (busy) return;
      if (k === 'del') { pin = pin.slice(0, -1); draw(); return; }
      if (!/^\d$/.test(k) || pin.length >= 4) return;
      pin += k;
      draw();
      if (pin.length === 4) submit();
    }
    async function submit() {
      busy = true;
      wrap.classList.add('busy');
      say('Checking…');
      var p = pin;
      pin = '';
      await new Promise(function (r) { setTimeout(r, 40); });
      var derived = null;
      try { derived = await o.derive(p); }
      catch (e) { p = ''; return miss(e); }
      p = '';
      say('Opening…');
      var exp = Date.now() + WINDOW_MS;
      try { await o.onKey(derived.key, derived.kid); }
      catch (e) { return miss(e); }
      await sPut({ key: derived.key, kid: derived.kid, exp: exp }).catch(noop);
      opened(exp);
    }
    function reveal() { wrap.classList.remove('checking'); }
    function opened(exp) {
      wrap.remove();
      document.documentElement.style.overflow = '';
      watchExpiry(exp);
      addLockButton(o);
    }
    (async function () {
      var s = null;
      try { s = await sGet(); } catch (e) {}
      var now = Date.now();
      if (s && s.key && s.exp > now && s.exp - now <= WINDOW_MS + 6e4) {
        try { await o.onKey(s.key, s.kid); return opened(s.exp); }
        catch (e) {
          if (e && (e.code === 'KID' || e.name === 'OperationError')) await sDel().catch(noop);
          else { reveal(); return say('Couldn’t open it. Check your internet and try again.', true); }
        }
      } else if (s) await sDel().catch(noop);
      reveal();
    })();
    document.addEventListener('keydown', function onKey(e) {
      if (!wrap.isConnected) return document.removeEventListener('keydown', onKey);
      if (/^\d$/.test(e.key)) { press(e.key); flash(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); flash('del'); e.preventDefault(); }
    });
    function flash(k) {
      var b = btn[k];
      if (!b) return;
      b.classList.add('hit');
      setTimeout(function () { b.classList.remove('hit'); }, 120);
    }
  }

  var locking = false;
  function lockNow() {
    if (locking) return;
    locking = true;
    sDel().catch(noop).then(function () {
      try { bc && bc.postMessage('lock'); } catch (e) {}
      location.reload();
    });
  }
  function watchExpiry(exp) {
    function check() { if (Date.now() >= exp) lockNow(); }
    setTimeout(check, Math.min(Math.max(0, exp - Date.now()) + 250, 2147483000));
    setInterval(check, 15e3);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    addEventListener('pageshow', check);
    if (bc) bc.onmessage = function (m) { if (m && m.data === 'lock' && !locking) { locking = true; location.reload(); } };
  }
  function addLockButton(o) {
    if (document.querySelector('.pg-lock')) return;
    var host = o.lockMount ? document.querySelector(o.lockMount) : null;
    var b = el('button', 'pg-lock' + (host ? '' : ' float'));
    b.type = 'button';
    b.title = 'Lock now';
    b.setAttribute('aria-label', 'Lock now');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    b.addEventListener('click', lockNow);
    (host || document.body).appendChild(b);
  }
  root.PinGate = { start: start, lock: lockNow, isOpen: function () { return !!document.querySelector('.pg'); } };
})(window);

(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) document.body.classList.add("reduce-motion");

  var LAST = 5;
  var WORK = 2;
  var CONTACT = 5;
  var station = 0;
  var keyboardNav = false;
  var suppressClick = false;
  var stations = Array.prototype.slice.call(document.querySelectorAll(".station"));
  var board = document.getElementById("board");
  var label = document.getElementById("station-label");
  var announce = document.getElementById("station-announce");

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function stationFromHash() {
    var h = (location.hash || "").replace("#", "");
    if (h === "contact") return CONTACT;
    var m = /^station-(\d+)$/.exec(h) || /^s(\d+)$/.exec(h);
    if (m) return clamp(Number(m[1]), 0, LAST);
    return null;
  }

  function setHash(n) {
    var next = n === CONTACT ? "#contact" : "#station-" + n;
    if (location.hash !== next) {
      try { history.replaceState(null, "", next); } catch (e) {}
    }
  }

  function go(n, opts) {
    opts = opts || {};
    var prev = station;
    station = clamp(Number(n), 0, LAST);
    stations.forEach(function (el) {
      var on = Number(el.getAttribute("data-s")) === station;
      el.classList.toggle("is-on", on);
      el.classList.remove("is-enter", "from-back");
      if (on) {
        el.removeAttribute("hidden");
        if (!reduce && !opts.silent) {
          if (station < prev) el.classList.add("from-back");
          el.querySelectorAll(".tile").forEach(function (tile, i) {
            tile.style.setProperty("--arrive", String(Math.min(i, 8)));
          });
          el.classList.add("is-enter");
          setTimeout(function () { el.classList.remove("is-enter", "from-back"); }, 620);
        }
        var sc = el.querySelector(".station-scroll");
        if (sc) sc.scrollTop = 0;
      } else {
        el.setAttribute("hidden", "");
      }
    });
    document.querySelectorAll("[data-go]").forEach(function (btn) {
      if (btn.tagName === "BUTTON" && btn.hasAttribute("data-go") && btn.closest(".dock-nav, .rail-nav")) {
        btn.classList.toggle("on", Number(btn.getAttribute("data-go")) === station);
      }
    });
    var names = ["Welcome", "Experience", "Work", "Approach", "The job", "Contact"];
    if (label) label.textContent = String(station).padStart(2, "0") + " · " + names[station];
    var heading = document.querySelector(".station.is-on h1, .station.is-on h2");
    if (announce && heading) {
      announce.textContent = "Station " + station + " of " + LAST + ". " + heading.textContent.replace(/\s+/g, " ").trim();
    }
    if (!opts.silent && heading && keyboardNav) {
      heading.setAttribute("tabindex", "-1");
      try { heading.focus({ preventScroll: true }); } catch (e) {}
    }
    if (!opts.keepHash) setHash(station);
    if (window.__boardAlive && window.__boardAlive.onStation) window.__boardAlive.onStation(station);
  }

  document.querySelectorAll("[data-go]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      var n = Number(btn.getAttribute("data-go"));
      if (btn.tagName === "A") return;
      e.preventDefault();
      go(n);
    });
  });

  var brand = document.getElementById("brand-home");
  if (brand) {
    brand.addEventListener("click", function (e) {
      e.preventDefault();
      go(0);
    });
  }

  document.querySelectorAll('a[href="#contact"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      go(CONTACT);
    });
  });
  document.querySelectorAll('a[href="#station-2"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      go(WORK);
    });
  });

  document.querySelectorAll("[data-choice]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("[data-choice]").forEach(function (b) {
        b.classList.remove("on");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("on");
      btn.setAttribute("aria-pressed", "true");
      var choice = btn.getAttribute("data-choice");
      var fb = document.getElementById("fb1");
      if (choice === "handoff") {
        fb.textContent = "That's the move I'd choose. I watch one live handoff first, then I draft the course around the moment that broke.";
      } else {
        fb.textContent = "I wouldn't start from the notes alone. A manager's request is useful. I still watch one live handoff before I draft, so the course covers what actually happened.";
      }
    });
  });

  var trim = document.getElementById("trim");
  if (trim) {
    trim.addEventListener("click", function () {
      if (trim.disabled) return;
      var wf = document.getElementById("wf");
      if (wf) wf.classList.add("is-cut");
      document.querySelectorAll("#wf .badge").forEach(function (badge) {
        badge.hidden = false;
      });
      var rows = document.querySelectorAll("#wf .cuttable");
      rows.forEach(function (row, i) {
        setTimeout(function () { row.classList.add("cut"); }, reduce ? 0 : 90 * i);
      });
      document.getElementById("kept").hidden = false;
      document.getElementById("fb3").textContent = "Fewer steps, the same result, and a process people can actually run.";
      var note = document.getElementById("cut-note");
      note.querySelector("b").textContent = "What came off";
      note.querySelector("p").textContent = "Meetings about meetings, copied spreadsheets, and font approvals. Those steps are gone.";
      trim.disabled = true;
      trim.textContent = "Busywork cut";
    });
  }

  var bioBtn = document.getElementById("open-bio");
  var bio = document.getElementById("bio-panel");
  if (bioBtn && bio) {
    bioBtn.addEventListener("click", function () {
      var open = bio.hidden;
      bio.hidden = !open;
      bioBtn.setAttribute("aria-expanded", open ? "true" : "false");
      bioBtn.textContent = open ? "Hide the longer bio" : "Open the longer bio";
    });
  }

  (function initChat() {
    var form = document.getElementById("contact-form");
    if (!form) return;
    var chatStep = 0;
    var prompts = [
      "What name should I use?",
      "What email should I reply to?",
      "What's on your mind?"
    ];
    var answers = ["", "", ""];
    var steps = form.querySelectorAll(".cq-step");
    var thread = document.getElementById("chat-thread");
    var nextBtn = document.getElementById("chat-next");
    var backBtn = document.getElementById("chat-back");
    var sendBtn = document.getElementById("send-btn");
    var speech = document.getElementById("speech");

    function setNote(el, val, empty) {
      if (!el) return;
      if (val && val.trim()) el.textContent = val.trim();
      else el.innerHTML = '<span class="note-empty">' + empty + "</span>";
    }
    function updateNote() {
      setNote(document.getElementById("note-name"), answers[0], "Name");
      setNote(document.getElementById("note-email"), answers[1], "Email");
      setNote(document.getElementById("note-msg"), answers[2], "Message");
    }
    function rebuildThread() {
      if (!thread) return;
      thread.innerHTML = "";
      for (var i = 0; i < chatStep; i++) {
        var q = document.createElement("p");
        q.className = "chat-line";
        q.textContent = prompts[i];
        thread.appendChild(q);
        if (answers[i]) {
          var a = document.createElement("p");
          a.className = "chat-line you";
          a.textContent = answers[i];
          thread.appendChild(a);
        }
      }
    }
    function setSpeech(text) {
      if (!speech) return;
      speech.textContent = text;
      var caret = document.createElement("i");
      caret.className = "speech-caret";
      caret.setAttribute("aria-hidden", "true");
      speech.appendChild(caret);
    }
    function showStep(n) {
      chatStep = n;
      steps.forEach(function (el, i) {
        if (i === n) el.removeAttribute("hidden");
        else el.setAttribute("hidden", "");
      });
      if (backBtn) backBtn.hidden = n === 0;
      if (nextBtn) nextBtn.hidden = n >= steps.length - 1;
      if (sendBtn) sendBtn.hidden = n < steps.length - 1;
      setSpeech(n === 0
        ? "Hey. Tell me a little, one thing at a time. No giant form staring you down."
        : prompts[n]);
      rebuildThread();
      updateNote();
      var focusEl = steps[n] && steps[n].querySelector("input, textarea");
      if (focusEl && station === CONTACT) setTimeout(function () { focusEl.focus(); }, 40);
    }

    ["name", "email", "message"].forEach(function (id, i) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", function () {
        answers[i] = el.value;
        updateNote();
      });
    });

    if (nextBtn) nextBtn.addEventListener("click", function () {
      var wrap = steps[chatStep];
      var field = wrap && wrap.querySelector("input, textarea");
      if (field && !field.reportValidity()) return;
      answers[chatStep] = field ? field.value : "";
      updateNote();
      if (chatStep < steps.length - 1) showStep(chatStep + 1);
    });
    if (backBtn) backBtn.addEventListener("click", function () {
      if (chatStep > 0) showStep(chatStep - 1);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msgField = document.getElementById("message");
      if (chatStep < 2) {
        if (nextBtn) nextBtn.click();
        return;
      }
      if (msgField && !msgField.reportValidity()) return;
      answers[2] = msgField ? msgField.value : "";
      updateNote();
      var status = document.getElementById("form-status");
      if (status) {
        status.textContent = "Sending...";
        status.classList.remove("is-error");
      }
      if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.textContent = "Sending...";
      }
      fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      }).then(function (res) {
        if (res.ok) {
          if (status) status.textContent = "Got it. I'll write back.";
          setSpeech("Got it. I'll write back.");
          var pin = document.getElementById("pinnote");
          var pinText = document.getElementById("pinnote-text");
          if (pin && pinText) {
            pin.hidden = false;
            pinText.textContent = (answers[0] || "Someone") + " · " + (answers[2] || "Left a note.");
          }
          form.querySelectorAll(".cq-step, .chat-actions").forEach(function (el) { el.hidden = true; });
          if (sendBtn) sendBtn.textContent = "Sent";
        } else {
          if (status) {
            status.textContent = "That did not go through. Try LinkedIn for now.";
            status.classList.add("is-error");
          }
          if (sendBtn) {
            sendBtn.disabled = false;
            sendBtn.textContent = "Try again";
          }
        }
      }).catch(function () {
        if (status) {
          status.textContent = "Network hiccup. Find me on LinkedIn if you need me fast.";
          status.classList.add("is-error");
        }
        if (sendBtn) {
          sendBtn.disabled = false;
          sendBtn.textContent = "Try again";
        }
      });
    });

    form.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target && e.target.tagName !== "TEXTAREA") {
        if (chatStep < 2) {
          e.preventDefault();
          if (nextBtn) nextBtn.click();
        }
      }
    });

    showStep(0);
    form._showStep = showStep;
  })();

  var touch = null;
  function swipeBlocked(target) {
    return target && target.closest && target.closest("input, textarea, .plug, .jack, .power-stage, .power-strip");
  }
  function beginSwipe(x, y, id, kind) {
    touch = { x: x, y: y, id: id, kind: kind };
  }
  function finishSwipe(x, y, id, kind) {
    if (!touch || touch.kind !== kind || touch.id !== id) return;
    var dx = x - touch.x;
    var dy = y - touch.y;
    touch = null;
    if (Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      suppressClick = true;
      go(station + (dx < 0 ? 1 : -1));
      window.setTimeout(function () { suppressClick = false; }, 450);
    }
  }
  board.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "touch" || swipeBlocked(e.target)) return;
    beginSwipe(e.clientX, e.clientY, e.pointerId, "pointer");
  });
  board.addEventListener("pointerup", function (e) {
    if (e.pointerType === "touch") return;
    finishSwipe(e.clientX, e.clientY, e.pointerId, "pointer");
  });
  board.addEventListener("touchstart", function (e) {
    if (swipeBlocked(e.target) || !e.changedTouches[0]) return;
    var t = e.changedTouches[0];
    beginSwipe(t.clientX, t.clientY, t.identifier, "touch");
  }, { passive: true });
  board.addEventListener("touchend", function (e) {
    if (!e.changedTouches[0]) return;
    var t = e.changedTouches[0];
    finishSwipe(t.clientX, t.clientY, t.identifier, "touch");
  }, { passive: true });
  board.addEventListener("touchcancel", function () {
    if (touch && touch.kind === "touch") touch = null;
  }, { passive: true });
  document.addEventListener("click", function (e) {
    if (!suppressClick) return;
    suppressClick = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  document.addEventListener("keydown", function () { keyboardNav = true; }, true);
  document.addEventListener("pointerdown", function () { keyboardNav = false; }, true);

  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.target && e.target.closest && e.target.closest(".plug, .jack")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") {
      e.preventDefault();
      go(station + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      go(station - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      go(0);
    } else if (e.key === "End") {
      e.preventDefault();
      go(CONTACT);
    } else if (/^[0-5]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      go(Number(e.key));
    }
  });

  window.addEventListener("hashchange", function () {
    var n = stationFromHash();
    if (n != null && n !== station) go(n, { keepHash: true });
  });

  var start = stationFromHash();
  go(start == null ? 0 : start, { silent: true, keepHash: start != null });
  if (start == null) setHash(0);

  (function initBoardLife() {
    var stage = document.getElementById("power-stage");
    var plugEl = document.getElementById("plug");
    var jackEl = document.getElementById("jack");
    var cableEl = document.getElementById("cable");
    var tracesEl = document.getElementById("board-traces");
    var statusEl = document.getElementById("power-status");
    var liveEl = document.getElementById("power-live");
    var seatBtn = document.getElementById("seat-cable");
    var unplugBtn = document.getElementById("unplug-cable");
    var railLabel = document.getElementById("rail-power-label");
    if (!stage || !plugEl || !jackEl || !cableEl) return;

    var ROPE = 8;
    var locked = false;
    var dragging = false;
    var pickedUp = false;
    var paused = false;
    var raf = 0;
    var lastTs = 0;
    var rope = [];
    var plug = { x: 36, y: 18, vx: 0, vy: 0, rot: 0 };
    var pointer = { x: 36, y: 18 };
    var settleUntil = 0;
    var powerTimer = 0;
    var dragMoved = false;

    function stageBox() { return stage.getBoundingClientRect(); }
    function localPoint(el, ax, ay) {
      var s = stageBox();
      var r = el.getBoundingClientRect();
      return { x: r.left - s.left + r.width * ax, y: r.top - s.top + r.height * ay };
    }
    function anchorPoint() {
      var a = document.getElementById("power-anchor");
      return a ? localPoint(a, 0.5, 1) : { x: 36, y: 12 };
    }
    function jackPoint() { return localPoint(jackEl, 0.5, 0.28); }
    function hangRest() {
      var a = anchorPoint();
      var jackBox = jackEl.getBoundingClientRect();
      var stageBoxNow = stageBox();
      var jackTop = jackBox.top - stageBoxNow.top;
      return { x: a.x, y: Math.max(4, jackTop - 66) };
    }
    function plugTip() { return { x: plug.x, y: plug.y + 4 }; }
    function plugBoot() { return { x: plug.x, y: plug.y + 54 }; }

    function setStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }
    function setLive(text) {
      if (liveEl) liveEl.textContent = text;
    }

    var ropeSwing = 0;

    function makeRope() {
      var a = anchorPoint();
      var b = plugBoot();
      rope = [];
      for (var i = 0; i < ROPE; i++) {
        var t = i / (ROPE - 1);
        var x = a.x + (b.x - a.x) * t;
        var y = a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 6;
        rope.push({ x: x, y: y, px: x, py: y });
      }
    }

    function stepRope() {
      if (!rope.length) makeRope();
      var a = anchorPoint();
      var boot = plugBoot();
      var span = Math.hypot(boot.x - a.x, boot.y - a.y);
      var restSpan = Math.max(36, hangRest().y + 54 - a.y);
      var slack = Math.max(0, restSpan - span);
      var stretch = Math.max(0, span - restSpan);
      ropeSwing += (-plug.vx * 1.8 - ropeSwing) * 0.18;
      ropeSwing *= 0.9;
      rope[0].x = a.x;
      rope[0].y = a.y;
      rope[ROPE - 1].x = boot.x;
      rope[ROPE - 1].y = boot.y;
      for (var i = 1; i < ROPE - 1; i++) {
        var t = i / (ROPE - 1);
        var belly = Math.sin(t * Math.PI);
        var tx = a.x + (boot.x - a.x) * t + ropeSwing * belly;
        var ty = a.y + (boot.y - a.y) * t + (slack * 0.42 + 5) * belly - stretch * 0.08 * belly;
        rope[i].x += (tx - rope[i].x) * 0.38;
        rope[i].y += (ty - rope[i].y) * 0.38;
      }
    }

    function drawCable() {
      var w = stage.clientWidth;
      var h = stage.clientHeight;
      cableEl.setAttribute("viewBox", "0 0 " + w + " " + h);
      if (!rope.length) makeRope();
      var d = "M " + rope[0].x.toFixed(1) + " " + rope[0].y.toFixed(1);
      for (var i = 1; i < rope.length - 1; i++) {
        var cur = rope[i];
        var next = rope[i + 1];
        var mx = (cur.x + next.x) / 2;
        var my = (cur.y + next.y) / 2;
        d += " Q " + cur.x.toFixed(1) + " " + cur.y.toFixed(1) + " " + mx.toFixed(1) + " " + my.toFixed(1);
      }
      var last = rope[rope.length - 1];
      d += " L " + last.x.toFixed(1) + " " + last.y.toFixed(1);
      var live = locked || document.body.classList.contains("is-live");
      var core = live ? "#c4b8ff" : "#5c4dcc";
      var glow = live ? "#efeaff" : "#d4cbff";
      cableEl.innerHTML =
        '<path d="' + d + '" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="11" stroke-linecap="round" transform="translate(0 4)"/>' +
        '<path d="' + d + '" fill="none" stroke="' + core + '" stroke-width="' + (dragging ? 7 : 6) + '" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + glow + '" stroke-width="1.8" stroke-linecap="round"/>';
    }

    function placePlug() {
      plugEl.style.transform = "translate(" + (plug.x - 24).toFixed(2) + "px," + plug.y.toFixed(2) + "px) rotate(" + plug.rot.toFixed(2) + "deg)";
    }

    function nearJack() {
      var j = jackPoint();
      var tip = plugTip();
      return Math.hypot(tip.x - j.x, tip.y - j.y) < 46;
    }

    function setHot(on) {
      jackEl.classList.toggle("hot", on && !locked);
      stage.classList.toggle("is-hot", on && !locked);
    }

    function clampPlug() {
      var w = stage.clientWidth;
      var h = stage.clientHeight;
      plug.x = clamp(plug.x, 18, w - 18);
      plug.y = clamp(plug.y, 2, h - 18);
    }

    function stepPlug(now) {
      if (locked) {
        var j = jackPoint();
        plug.x += (j.x - plug.x) * 0.28;
        plug.y += (j.y - 18 - plug.y) * 0.28;
        plug.rot *= 0.7;
        plug.vx = 0;
        plug.vy = 0;
        return;
      }
      if (dragging) {
        plug.vx += (pointer.x - plug.x) * 0.18;
        plug.vy += (pointer.y - plug.y) * 0.18;
        plug.vx *= 0.74;
        plug.vy *= 0.74;
        plug.x += plug.vx;
        plug.y += plug.vy;
        plug.rot += (clamp(plug.vx * 1.8, -18, 18) - plug.rot) * 0.18;
      } else {
        var rest = hangRest();
        var a = anchorPoint();
        plug.vy += 0.22;
        plug.vx += (rest.x - plug.x) * 0.028;
        plug.vy += (rest.y - plug.y) * 0.042;
        if (!reduce) {
          plug.vx += Math.sin(now / 1100) * 0.018;
        }
        var dx = plug.x - a.x;
        var dy = (plug.y + 20) - a.y;
        var dist = Math.hypot(dx, dy) || 0.001;
        var maxLen = Math.hypot(rest.x - a.x, rest.y + 20 - a.y) * 1.34;
        if (dist > maxLen) {
          plug.x = a.x + dx / dist * maxLen;
          plug.y = a.y + dy / dist * maxLen - 20;
          plug.vx *= 0.4;
          plug.vy *= 0.4;
        }
        plug.vx *= 0.93;
        plug.vy *= 0.93;
        plug.x += plug.vx;
        plug.y += plug.vy;
        plug.rot += plug.vx * 0.18;
        plug.rot *= 0.88;
      }
      if (!locked) {
        var jack = jackPoint();
        var tip = plugTip();
        var d = Math.hypot(tip.x - jack.x, tip.y - jack.y);
        if (d < 72) {
          var pull = (1 - d / 72) * (dragging ? 0.22 : 0.1);
          plug.x += (jack.x - plug.x) * pull;
          plug.y += (jack.y - 18 - plug.y) * pull;
        }
      }
      clampPlug();
    }

    function drawTraces(progress) {
      if (!tracesEl || !board) return;
      var br = board.getBoundingClientRect();
      tracesEl.setAttribute("viewBox", "0 0 " + br.width + " " + br.height);
      var jackBox = jackEl.getBoundingClientRect();
      var strip = document.getElementById("power-strip").getBoundingClientRect();
      var origin = {
        x: jackBox.left - br.left + jackBox.width / 2,
        y: jackBox.top - br.top + jackBox.height / 2
      };
      var busY = Math.min(br.height - 12, strip.bottom - br.top + 6);
      var on = document.body.classList.contains("is-live") || document.body.classList.contains("is-powering");
      var p = progress == null ? 1 : progress;
      var opacity = on ? (0.16 + 0.38 * p) : 0.1;
      var dash = on ? "none" : "3 8";
      var magnets = Array.prototype.slice.call(document.querySelectorAll(".station.is-on .magnet")).filter(function (mag) {
        var r = mag.getBoundingClientRect();
        return r.width > 0 && r.bottom > br.top && r.top < br.bottom;
      });
      var html = "";
      var left = br.width;
      var right = 0;
      var drops = [];
      magnets.forEach(function (mag) {
        var r = mag.getBoundingClientRect();
        var x = clamp(r.left - br.left + r.width / 2, 10, br.width - 10);
        var y = r.top - br.top + r.height / 2;
        if (y < busY - 2 || y > busY + 36) return;
        left = Math.min(left, x);
        right = Math.max(right, x);
        drops.push({ x: x, y: clamp(y, busY + 4, busY + 28) });
      });
      if (!drops.length) {
        magnets.slice(0, 3).forEach(function (mag) {
          var r = mag.getBoundingClientRect();
          var x = clamp(r.left - br.left + r.width / 2, 10, br.width - 10);
          left = Math.min(left, x);
          right = Math.max(right, x);
          drops.push({ x: x, y: busY + 16 });
        });
      }
      if (!drops.length) {
        tracesEl.innerHTML = "";
        return;
      }
      html += '<path d="M ' + origin.x.toFixed(1) + " " + origin.y.toFixed(1) +
        " L " + origin.x.toFixed(1) + " " + busY.toFixed(1) +
        " L " + left.toFixed(1) + " " + busY.toFixed(1) +
        " M " + origin.x.toFixed(1) + " " + busY.toFixed(1) +
        " L " + right.toFixed(1) + " " + busY.toFixed(1) +
        '" fill="none" stroke="rgba(196,184,255,' + opacity.toFixed(2) + ')" stroke-width="1.5" stroke-dasharray="' + dash + '" stroke-linecap="round"/>';
      drops.forEach(function (drop, i) {
        if (on && p < (i + 1) / (drops.length + 1)) return;
        html += '<path d="M ' + drop.x.toFixed(1) + " " + busY.toFixed(1) +
          " L " + drop.x.toFixed(1) + " " + drop.y.toFixed(1) +
          '" fill="none" stroke="rgba(196,184,255,' + opacity.toFixed(2) + ')" stroke-width="1.3" stroke-linecap="round"/>';
      });
      tracesEl.innerHTML = html;
    }

    function powerUp() {
      document.body.classList.remove("is-standby");
      document.body.classList.add("is-powering");
      if (railLabel) railLabel.textContent = "Powering";
      drawTraces(0.2);
      clearTimeout(powerTimer);
      if (reduce) {
        document.body.classList.remove("is-powering");
        document.body.classList.add("is-live");
        if (railLabel) railLabel.textContent = "Live";
        drawTraces(1);
        return;
      }
      var startAt = performance.now();
      function pulse(now) {
        var t = Math.min(1, (now - startAt) / 720);
        drawTraces(t);
        if (t < 1) requestAnimationFrame(pulse);
        else {
          document.body.classList.remove("is-powering");
          document.body.classList.add("is-live");
          if (railLabel) railLabel.textContent = "Live";
          drawTraces(1);
        }
      }
      requestAnimationFrame(pulse);
    }

    function powerDown() {
      document.body.classList.remove("is-live", "is-powering");
      document.body.classList.add("is-standby");
      if (railLabel) railLabel.textContent = "Standby";
      drawTraces(0);
    }

    function seat(fromUser) {
      if (locked) return;
      locked = true;
      dragging = false;
      pickedUp = false;
      stage.classList.remove("is-dragging", "is-hot");
      jackEl.classList.add("locked");
      jackEl.classList.remove("hot");
      plugEl.classList.add("seated");
      setStatus("Board live. Current is running to the pins.");
      setLive("The board is powered. Stations, stats, and links stay available either way.");
      if (seatBtn) {
        seatBtn.hidden = true;
      }
      if (unplugBtn) unplugBtn.hidden = false;
      settleUntil = performance.now() + 560;
      plug.vy = 2.4;
      powerUp();
      startLoop();
      if (fromUser && plugEl) plugEl.blur();
    }

    function unplug() {
      if (!locked) return;
      locked = false;
      plugEl.classList.remove("seated");
      jackEl.classList.remove("locked", "hot");
      var rest = hangRest();
      plug.vx = -1.4;
      plug.vy = -2.2;
      plug.x = rest.x + 8;
      plug.y = rest.y;
      setStatus("Standby. Pull the plug down into the jack.");
      setLive("The board is on standby. All content is still readable.");
      if (seatBtn) seatBtn.hidden = false;
      if (unplugBtn) unplugBtn.hidden = true;
      powerDown();
      makeRope();
      startLoop();
    }

    function tick(now) {
      raf = 0;
      if (paused || reduce) {
        placePlug();
        stepRope();
        drawCable();
        return;
      }
      lastTs = now;
      stepPlug(now);
      stepRope();
      placePlug();
      drawCable();
      setHot(nearJack());
      if (dragging && nearJack()) setStatus("Close to the jack. Release to seat.");
      var keepGoing = dragging || !locked || now < settleUntil;
      if (keepGoing) raf = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (raf || paused) return;
      if (reduce) {
        placePlug();
        stepRope();
        drawCable();
        return;
      }
      raf = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function pointerOnStage(e) {
      var s = stageBox();
      pointer.x = clamp(e.clientX - s.left, 18, s.width - 18);
      pointer.y = clamp(e.clientY - s.top - 10, 2, s.height - 16);
    }

    plugEl.addEventListener("pointerdown", function (e) {
      if (e.button != null && e.button !== 0) return;
      if (locked) {
        unplug();
        return;
      }
      dragging = true;
      pickedUp = true;
      dragMoved = false;
      stage.classList.add("is-dragging");
      plugEl.setPointerCapture(e.pointerId);
      pointerOnStage(e);
      setStatus("Cable in hand. Drag down to the jack.");
      startLoop();
      e.preventDefault();
    });
    plugEl.addEventListener("pointermove", function (e) {
      if (!dragging || locked) return;
      dragMoved = true;
      pointerOnStage(e);
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("is-dragging");
      if (nearJack()) seat(true);
      else {
        setHot(false);
        setStatus("Standby. Pull the plug down into the jack.");
        plug.vy += 0.6;
        plug.vx *= 0.4;
        startLoop();
      }
    }
    plugEl.addEventListener("pointerup", endDrag);
    plugEl.addEventListener("pointercancel", endDrag);
    plugEl.addEventListener("click", function () {
      if (locked || dragMoved) {
        dragMoved = false;
        return;
      }
      pickedUp = true;
      setStatus("Plug picked up. Tap the jack, or drag it in.");
    });
    plugEl.addEventListener("keydown", function (e) {
      if (locked) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          unplug();
        }
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        seat(true);
        return;
      }
      var step = e.shiftKey ? 16 : 8;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "ArrowLeft") plug.x -= step;
        if (e.key === "ArrowRight") plug.x += step;
        if (e.key === "ArrowUp") plug.y -= step;
        if (e.key === "ArrowDown") plug.y += step;
        plug.rot = 0;
        clampPlug();
        placePlug();
        stepRope();
        drawCable();
        setHot(nearJack());
        setStatus(nearJack() ? "Close to the jack. Press Enter to seat." : "Move the plug with the arrow keys.");
        if (nearJack() && e.key === "ArrowDown") seat(true);
      }
    });
    jackEl.addEventListener("click", function () {
      if (locked) return;
      if (pickedUp || document.activeElement === jackEl) seat(true);
      else {
        pickedUp = true;
        setStatus("Tap the jack again, or drag the plug in.");
      }
    });
    jackEl.addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") && !locked) {
        e.preventDefault();
        seat(true);
      }
    });
    if (seatBtn) seatBtn.addEventListener("click", function () { seat(true); });
    if (unplugBtn) unplugBtn.addEventListener("click", unplug);

    function resetTiles() {
      document.querySelectorAll(".tile.can-tilt, .tile.is-near").forEach(function (tile) {
        tile.classList.remove("can-tilt", "is-near");
        tile.style.removeProperty("--rx");
        tile.style.removeProperty("--ry");
        tile.style.removeProperty("--lift");
      });
    }

    function onPointer(e) {
      if (reduce || paused || dragging) return;
      if (e.pointerType === "touch" && e.type === "pointermove" && e.buttons === 0 && !e.pressure) {
        /* touch hover is rare; still react while the finger is down */
      }
      var tiles = document.querySelectorAll(".station.is-on .tile");
      tiles.forEach(function (tile) {
        var r = tile.getBoundingClientRect();
        var cx = r.left + r.width / 2;
        var cy = r.top + r.height / 2;
        var dx = e.clientX - cx;
        var dy = e.clientY - cy;
        var dist = Math.hypot(dx, dy);
        var reach = Math.max(160, Math.min(260, r.width));
        if (dist < reach) {
          tile.classList.add("can-tilt", "is-near");
          tile.style.setProperty("--ry", clamp(dx / 48, -3.4, 3.4).toFixed(2) + "deg");
          tile.style.setProperty("--rx", clamp(-dy / 52, -2.6, 2.6).toFixed(2) + "deg");
          tile.style.setProperty("--lift", "-2px");
        } else if (tile.classList.contains("can-tilt")) {
          tile.classList.remove("can-tilt", "is-near");
          tile.style.removeProperty("--rx");
          tile.style.removeProperty("--ry");
          tile.style.removeProperty("--lift");
        }
      });
    }
    board.addEventListener("pointermove", onPointer);
    board.addEventListener("pointerleave", resetTiles);
    board.addEventListener("pointerup", function (e) {
      if (e.pointerType === "touch") resetTiles();
    });

    function setPaused(next) {
      paused = next;
      document.body.classList.toggle("is-paused", paused);
      if (paused) stopLoop();
      else startLoop();
    }
    document.addEventListener("visibilitychange", function () {
      setPaused(document.hidden);
    });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        var vis = entries[0] && entries[0].isIntersecting;
        if (document.hidden) return;
        setPaused(!vis);
      }, { threshold: 0.05 });
      io.observe(board);
    }

    function layoutPlug() {
      if (locked) {
        var j = jackPoint();
        plug.x = j.x;
        plug.y = j.y - 18;
        plug.rot = 0;
      } else if (!dragging) {
        var rest = hangRest();
        plug.x = rest.x;
        plug.y = rest.y;
        plug.rot = 0;
      }
      makeRope();
      placePlug();
      stepRope();
      drawCable();
      drawTraces(document.body.classList.contains("is-live") ? 1 : 0);
    }

    window.addEventListener("resize", function () {
      layoutPlug();
    });

    window.__boardAlive = {
      onStation: function () {
        resetTiles();
        requestAnimationFrame(function () { drawTraces(document.body.classList.contains("is-live") ? 1 : 0); });
      }
    };

    if (reduce) {
      document.body.classList.add("reduce-motion");
      seat(false);
      layoutPlug();
    } else {
      powerDown();
      layoutPlug();
      startLoop();
    }
  })();
})();

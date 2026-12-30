(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) document.body.classList.add("reduce-motion");

    function fitPhotoScan() {
      var tile = document.querySelector(".welcome-grid .id-tile");
      if (!tile) return;
      var img = tile.querySelector("img");
      var scan = tile.querySelector(".photo-scan");
      if (!img || !scan) return;
      scan.style.left = img.offsetLeft + "px";
      scan.style.top = img.offsetTop + "px";
      scan.style.width = img.offsetWidth + "px";
      scan.style.height = img.offsetHeight + "px";
      scan.style.right = "auto";
      scan.style.bottom = "auto";
      scan.style.maxHeight = "none";
      scan.style.aspectRatio = "auto";
    }
    fitPhotoScan();
    window.addEventListener("resize", fitPhotoScan);
    window.addEventListener("load", fitPhotoScan);
    var welcomeShot = document.querySelector(".welcome-grid .id-tile img");
    if (welcomeShot) welcomeShot.addEventListener("load", fitPhotoScan);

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

  function syncOpen() {
    var open = document.body.classList.contains("is-docked")
      || document.body.classList.contains("is-docking")
      || document.body.getAttribute("data-station") !== "0";
    document.body.classList.toggle("is-open", open);
  }

  function go(n, opts) {
    opts = opts || {};
    var prev = station;
    station = clamp(Number(n), 0, LAST);
    document.body.setAttribute("data-station", String(station));
    syncOpen();
    var world = document.getElementById("world");
    if (world) world.classList.remove("is-travel", "from-back");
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
          if (world) {
            world.classList.add("is-travel");
            if (station < prev) world.classList.add("from-back");
          }
          setTimeout(function () {
            el.classList.remove("is-enter", "from-back");
            if (world) world.classList.remove("is-travel", "from-back");
          }, 760);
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
    if (window.__boardMoments) window.__boardMoments(station);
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
        if (window.__boardNoteTravel) window.__boardNoteTravel();
      });
    });

    if (nextBtn) nextBtn.addEventListener("click", function () {
      var wrap = steps[chatStep];
      var field = wrap && wrap.querySelector("input, textarea");
      if (field && !field.reportValidity()) return;
      answers[chatStep] = field ? field.value : "";
      updateNote();
      if (window.__boardNoteTravel) window.__boardNoteTravel();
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

  (function initStationMoments() {
    var momentTimer = 0;
    var noteTimer = 0;
    var preview = document.getElementById("note-preview");

    function clearMoments() {
      document.body.classList.remove(
        "moment-exp", "moment-work", "moment-approach", "moment-job", "moment-contact",
        "exp-settled", "work-settled", "job-settled"
      );
    }

    window.__boardMoments = function (n) {
      window.clearTimeout(momentTimer);
      clearMoments();
      if (reduce || !document.body.classList.contains("is-live")) return;
      var cls = n === 1 ? "moment-exp" : n === 2 ? "moment-work" : n === 3 ? "moment-approach" : n === 4 ? "moment-job" : n === 5 ? "moment-contact" : "";
      if (!cls) return;
      void document.body.offsetWidth;
      document.body.classList.add(cls);
      momentTimer = window.setTimeout(function () {
        document.body.classList.remove(cls);
        if (n === 1) document.body.classList.add("exp-settled");
        if (n === 2) document.body.classList.add("work-settled");
        if (n === 4) document.body.classList.add("job-settled");
      }, n === 4 ? 2600 : 2000);
    };

    window.__boardNoteTravel = function () {
      if (!preview || reduce || !document.body.classList.contains("is-live")) return;
      var bits = ["note-name", "note-email", "note-msg"].map(function (id) {
        var el = document.getElementById(id);
        return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
      }).filter(function (text) { return text && text !== "Name" && text !== "Email" && text !== "Message"; });
      var wireText = preview.querySelector(".wire-text");
      if (wireText) wireText.textContent = bits.join(" · ");
      preview.classList.remove("is-receiving");
      void preview.offsetWidth;
      preview.classList.add("is-receiving");
      window.clearTimeout(noteTimer);
      noteTimer = window.setTimeout(function () {
        preview.classList.remove("is-receiving");
      }, 760);
    };

    window.__boardMomentsLive = function () {
      window.__boardMoments(station);
    };
  })();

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
    var dockLabel = document.getElementById("dock-state-label");
    var dockTimer = 0;
    function setPowerLabel(text) {
      if (railLabel) railLabel.textContent = text;
      if (dockLabel) dockLabel.textContent = text;
    }
    if (!stage || !plugEl || !jackEl || !cableEl) return;

    var ROPE = 18;
    var locked = false;
    var dragging = false;
    var pickedUp = false;
    var paused = false;
    var raf = 0;
    var rope = [];
    var plug = { x: 84, y: 18, vx: 0, vy: 0, rot: 0 };
    var pointer = { x: 84, y: 18 };
    var settleUntil = 0;
    var powerTimer = 0;
    var wakeTimers = [];
    var dragMoved = false;
    var cableReady = false;
    var idleUntil = 0;

    function compact() {
      return document.body.getAttribute("data-station") !== "0";
    }
    function plugSize() {
      return { w: plugEl.offsetWidth || 52, h: plugEl.offsetHeight || 74 };
    }
    function stageBox() { return stage.getBoundingClientRect(); }
    function localPoint(el, ax, ay) {
      var s = stageBox();
      var r = el.getBoundingClientRect();
      return { x: r.left - s.left + r.width * ax, y: r.top - s.top + r.height * ay };
    }
    function anchorPoint() {
      var a = document.getElementById("power-anchor");
      return a ? localPoint(a, 0.5, 1) : { x: 84, y: 12 };
    }
    function jackPoint() { return localPoint(jackEl, 0.5, 0.22); }
    function hangRest() {
      var a = anchorPoint();
      var jackBox = jackEl.getBoundingClientRect();
      var stageBoxNow = stageBox();
      var size = plugSize();
      var jackTop = jackBox.top - stageBoxNow.top;
      if (compact()) {
        return { x: a.x, y: Math.max(1, jackTop - size.h - 3) };
      }
      var shortStage = stageBoxNow.height < 320;
      var gap = shortStage ? 22 : 46;
      var hang = jackTop - size.h - gap;
      hang = Math.max(a.y + (shortStage ? 18 : 48), hang);
      hang = Math.min(hang, jackTop - size.h - (shortStage ? 18 : 28));
      return { x: a.x + 2, y: hang };
    }
    function plugTip() {
      var size = plugSize();
      return { x: plug.x, y: plug.y + size.h - 2 };
    }
    function plugBoot() { return { x: plug.x, y: plug.y + 2 }; }
    function seatedY() {
      var body = plugEl.querySelector(".body");
      var bodyBottom = body ? body.offsetTop + body.offsetHeight : plugSize().h - 22;
      var jackTop = jackEl.getBoundingClientRect().top - stageBox().top;
      return jackTop - bodyBottom + 1;
    }
    function narrow() {
      return window.matchMedia("(max-width: 719px)").matches;
    }
    function liveStatus() {
      return narrow() ? "Board live." : "Board live. Current is running to the pins.";
    }
    function standbyStatus() {
      return narrow() ? "Pull the plug down." : "Standby. Pull the plug down into the jack.";
    }

    function setStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }
    function setLive(text) {
      if (liveEl) liveEl.textContent = text;
    }

    function cableLength() {
      var a = anchorPoint();
      var rest = hangRest();
      var hang = Math.hypot(rest.x - a.x, rest.y + 5 - a.y);
      var shortStage = stageBox().height < 320;
      var extra = compact() ? 0 : (shortStage ? 18 : 72);
      return Math.max(compact() ? 34 : hang + extra, hang * (compact() ? 1.22 : (shortStage ? 1.12 : 1.32)));
    }

    function makeRope() {
      var a = anchorPoint();
      var b = plugBoot();
      var slack = Math.max(0, cableLength() - Math.hypot(b.x - a.x, b.y - a.y));
      rope = [];
      for (var i = 0; i < ROPE; i++) {
        var t = i / (ROPE - 1);
        var belly = compact() ? 0 : (stageBox().height < 320 ? -10 : -28);
        var x = a.x + (b.x - a.x) * t + Math.sin(t * Math.PI) * belly;
        var y = a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * (8 + slack * 0.18);
        rope.push({ x: x, y: y, px: x, py: y });
      }
    }

    function stepRope() {
      if (!rope.length) makeRope();
      var a = anchorPoint();
      var boot = plugBoot();
      var rest = cableLength() / (ROPE - 1);
      var i, p, vx, vy;
      for (i = 1; i < ROPE - 1; i++) {
        p = rope[i];
        vx = (p.x - p.px) * 0.94;
        vy = (p.y - p.py) * 0.94;
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy + (reduce ? 0 : 0.55);
        if (!reduce && !compact() && i < ROPE - 3) p.x -= 0.08;
        if (!reduce && i < ROPE - 3) p.x += Math.sin((performance.now() / 820) + i * 0.35) * 0.05;
      }
      rope[0].x = a.x;
      rope[0].y = a.y;
      rope[0].px = a.x;
      rope[0].py = a.y;
      rope[ROPE - 1].x = boot.x;
      rope[ROPE - 1].y = boot.y;
      rope[ROPE - 1].px = boot.x;
      rope[ROPE - 1].py = boot.y;
      for (var k = 1; k <= 4; k++) {
        var idx = ROPE - 1 - k;
        rope[idx].x = boot.x;
        rope[idx].y = Math.min(rope[idx].y, boot.y - k * 7);
      }
      for (var iter = 0; iter < 14; iter++) {
        rope[0].x = a.x;
        rope[0].y = a.y;
        rope[ROPE - 1].x = boot.x;
        rope[ROPE - 1].y = boot.y;
        for (i = 0; i < ROPE - 1; i++) {
          var n1 = rope[i];
          var n2 = rope[i + 1];
          var dx = n2.x - n1.x;
          var dy = n2.y - n1.y;
          var dist = Math.hypot(dx, dy) || 0.001;
          var diff = (dist - rest) / dist;
          var ox = dx * 0.5 * diff;
          var oy = dy * 0.5 * diff;
          if (i !== 0) {
            n1.x += ox;
            n1.y += oy;
          }
          if (i + 1 !== ROPE - 1) {
            n2.x -= ox;
            n2.y -= oy;
          }
        }
      }
    }

    function ensureCable() {
      if (cableReady) return;
      cableEl.innerHTML =
        '<path class="cable-shadow" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="16" stroke-linecap="round" transform="translate(0 6)"/>' +
        '<path class="cable-body" fill="none" stroke="#5c4dcc" stroke-width="10" stroke-linecap="round"/>' +
        '<path class="cable-core" fill="none" stroke="#d4cbff" stroke-width="2.6" stroke-linecap="round"/>';
      cableReady = true;
    }

    function drawCable() {
      var w = stage.clientWidth;
      var h = stage.clientHeight;
      cableEl.setAttribute("viewBox", "0 0 " + w + " " + h);
      if (!rope.length) makeRope();
      ensureCable();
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
      var shadow = cableEl.querySelector(".cable-shadow");
      var body = cableEl.querySelector(".cable-body");
      var core = cableEl.querySelector(".cable-core");
      if (shadow) shadow.setAttribute("d", d);
      if (body) {
        body.setAttribute("d", d);
        body.setAttribute("stroke", live ? "#9d90ff" : "#4a453c");
        body.setAttribute("stroke-width", dragging ? "11" : "10");
      }
      if (core) {
        core.setAttribute("d", d);
        core.setAttribute("stroke", live ? "#efeaff" : "#8a8478");
      }
    }

    function placePlug() {
      var size = plugSize();
      plugEl.style.transform = "translate(" + (plug.x - size.w / 2).toFixed(2) + "px," + plug.y.toFixed(2) + "px) rotate(" + plug.rot.toFixed(2) + "deg)";
    }

    function nearJack() {
      var j = jackPoint();
      var tip = plugTip();
      return Math.hypot(tip.x - j.x, tip.y - j.y) < (compact() ? 28 : 64);
    }

    function setHot(on) {
      jackEl.classList.toggle("hot", on && !locked);
      stage.classList.toggle("is-hot", on && !locked);
    }

    function clampPlug() {
      var w = stage.clientWidth;
      var h = stage.clientHeight;
      var size = plugSize();
      plug.x = clamp(plug.x, size.w / 2, Math.max(size.w / 2 + 4, w - size.w / 2));
      plug.y = clamp(plug.y, 1, Math.max(8, h - 8));
    }

    function stepPlug(now) {
      var size = plugSize();
      if (locked) {
        var j = jackPoint();
        plug.x += (j.x - plug.x) * 0.32;
        plug.y += (seatedY() - plug.y) * 0.32;
        plug.rot *= 0.7;
        plug.vx = 0;
        plug.vy = 0;
        return;
      }
      if (dragging) {
        plug.vx += (pointer.x - plug.x) * 0.2;
        plug.vy += (pointer.y - plug.y) * 0.2;
        plug.vx *= 0.72;
        plug.vy *= 0.72;
        plug.x += plug.vx;
        plug.y += plug.vy;
        plug.rot += (clamp(plug.vx * 1.6, -16, 16) - plug.rot) * 0.2;
      } else {
        var rest = hangRest();
        var a = anchorPoint();
        plug.vy += 0.28;
        plug.vx += (rest.x - plug.x) * 0.03;
        plug.vy += (rest.y - plug.y) * 0.038;
        if (!reduce) plug.vx += Math.sin(now / 740) * 0.16;
        var dx = plug.x - a.x;
        var dy = (plug.y + 8) - a.y;
        var dist = Math.hypot(dx, dy) || 0.001;
        var maxLen = cableLength() * 1.08;
        if (dist > maxLen) {
          plug.x = a.x + dx / dist * maxLen;
          plug.y = a.y + dy / dist * maxLen - 8;
          plug.vx *= 0.35;
          plug.vy *= 0.35;
        }
        plug.vx *= 0.94;
        plug.vy *= 0.94;
        plug.x += plug.vx;
        plug.y += plug.vy;
        plug.rot += plug.vx * 0.22;
        plug.rot *= 0.9;
      }
      if (!locked) {
        var jack = jackPoint();
        var tip = plugTip();
        var d = Math.hypot(tip.x - jack.x, tip.y - jack.y);
        var reach = compact() ? 40 : 96;
        if (dragging && d < reach) {
          var pull = (1 - d / reach) * (dragging ? 0.26 : 0.12);
          plug.x += (jack.x - plug.x) * pull;
          plug.y += (seatedY() - plug.y) * pull;
        }
      }
      clampPlug();
    }

    function boardPoint(el, ax, ay) {
      var br = board.getBoundingClientRect();
      var r = el.getBoundingClientRect();
      return {
        x: r.left - br.left + r.width * (ax == null ? 0.5 : ax),
        y: r.top - br.top + r.height * (ay == null ? 0.5 : ay)
      };
    }

    function visible(el) {
      if (!el) return false;
      var r = el.getBoundingClientRect();
      var br = board.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > br.top && r.top < br.bottom + 8;
    }

    function drawTraces(progress) {
      if (!tracesEl || !board) return;
      var br = board.getBoundingClientRect();
      tracesEl.setAttribute("viewBox", "0 0 " + br.width + " " + br.height);
      var docked = document.body.classList.contains("is-docked") || document.body.classList.contains("is-docking");
      var originEl = docked ? (document.getElementById("dock-state") || jackEl) : jackEl;
      var origin = boardPoint(originEl, 0.5, 0.55);
      if (docked) {
        origin.x = clamp(origin.x, 18, br.width - 18);
        origin.y = 12;
      }
      var on = document.body.classList.contains("is-live") || document.body.classList.contains("is-powering");
      var p = progress == null ? 1 : progress;
      var opacity = on ? (0.45 + 0.5 * p) : 0.28;
      var dash = on ? "none" : "5 8";
      var stroke = on ? "rgba(214,204,255," + opacity.toFixed(2) + ")" : "rgba(138,130,112," + opacity.toFixed(2) + ")";
      var targets = [];
      var stationEl = document.querySelector(".station.is-on");
      if (stationEl) {
        stationEl.querySelectorAll(".magnet").forEach(function (mag) {
          if (!visible(mag)) return;
          targets.push(boardPoint(mag));
        });
      }
      var menu = window.matchMedia("(min-width: 960px)").matches
        ? document.querySelector(".rail-nav button.on")
        : document.querySelector(".dock-nav button.on");
      if (menu) {
        var mr = menu.getBoundingClientRect();
        if (window.matchMedia("(min-width: 960px)").matches) {
          targets.push({ x: 8, y: clamp(mr.top - br.top + mr.height / 2, 16, br.height - 16) });
        } else {
          targets.push({ x: clamp(mr.left - br.left + mr.width / 2, 12, br.width - 12), y: br.height - 8 });
        }
      }
      if (!targets.length) {
        tracesEl.innerHTML = "";
        return;
      }
      var phone = window.matchMedia("(max-width: 959px)").matches;
      var spineX = docked ? (phone ? 11 : 16) : (compact() ? 12 : 18);
      var busY = clamp(origin.y + 18, 18, br.height - 20);
      var html = "";
      html += '<path d="M ' + origin.x.toFixed(1) + " " + origin.y.toFixed(1) +
        " L " + origin.x.toFixed(1) + " " + busY.toFixed(1) +
        " L " + spineX.toFixed(1) + " " + busY.toFixed(1) +
        " L " + spineX.toFixed(1) + " " + (br.height - 12).toFixed(1) +
        " M " + spineX.toFixed(1) + " " + busY.toFixed(1) +
        " L " + (br.width - 12).toFixed(1) + " " + busY.toFixed(1) +
        '" fill="none" stroke="' + stroke + '" stroke-width="' + (on ? 3.2 : 2) + '" stroke-dasharray="' + dash + '" stroke-linecap="round" stroke-linejoin="round"/>';
      targets.forEach(function (t, i) {
        if (on && p < (i + 0.4) / (targets.length + 0.6)) return;
        var y = clamp(t.y, 12, br.height - 12);
        var x = clamp(t.x, 12, br.width - 12);
        var reach = docked ? spineX + (phone ? 7 : 10) : Math.min(x, spineX + 16);
        html += '<path d="M ' + spineX.toFixed(1) + " " + y.toFixed(1) +
          " L " + reach.toFixed(1) + " " + y.toFixed(1) +
          '" fill="none" stroke="' + stroke + '" stroke-width="' + (on ? 2.2 : 1.5) + '" stroke-linecap="round"/>';
        if (!docked) {
          html += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (on ? 3.6 : 2.2) + '" fill="' + (on ? "rgba(239,234,255,0.95)" : "rgba(138,130,112,0.55)") + '"/>';
        }
      });
      if (on) {
        html += '<path class="trace-pulse" d="M ' + origin.x.toFixed(1) + " " + origin.y.toFixed(1) +
          " L " + origin.x.toFixed(1) + " " + busY.toFixed(1) +
          " L " + spineX.toFixed(1) + " " + busY.toFixed(1) +
          " L " + spineX.toFixed(1) + " " + (br.height - 12).toFixed(1) +
          '" fill="none" stroke="rgba(255,255,255,0.95)" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="28 180" />';
      }
      tracesEl.innerHTML = html;
    }

    function clearWakes() {
      wakeTimers.forEach(function (id) { clearTimeout(id); });
      wakeTimers = [];
      document.body.classList.remove("wake-1", "wake-2", "wake-3", "wake-4");
    }

    function powerUp() {
      document.body.classList.remove("is-standby");
      document.body.classList.add("is-powering");
      setPowerLabel("Powering");
      clearWakes();
      drawTraces(0.12);
      clearTimeout(powerTimer);
      if (reduce) {
        document.body.classList.remove("is-powering");
        document.body.classList.add("is-live", "wake-1", "wake-2", "wake-3", "wake-4");
        setPowerLabel("Live");
        document.body.classList.add("is-docked");
        syncOpen();
        stopLoop();
        drawTraces(1);
        fitPhotoScan();
        return;
      }
      var steps = [
        [220, "wake-1", 0.28],
        [560, "wake-2", 0.5],
        [920, "wake-3", 0.72],
        [1280, "wake-4", 0.9],
        [1680, "live", 1]
      ];
      steps.forEach(function (step) {
        wakeTimers.push(setTimeout(function () {
          if (step[1] === "live") {
            document.body.classList.remove("is-powering");
            document.body.classList.add("is-live");
            if (window.__boardMomentsLive) window.__boardMomentsLive();
            setPowerLabel("Live");
            document.body.classList.add("is-docking");
            syncOpen();
            drawTraces(1);
            window.clearTimeout(dockTimer);
            dockTimer = window.setTimeout(function () {
              document.body.classList.remove("is-docking");
              document.body.classList.add("is-docked");
              syncOpen();
              stopLoop();
              drawTraces(1);
              fitPhotoScan();
            }, 720);
          } else {
            document.body.classList.add(step[1]);
          }
          drawTraces(step[2]);
        }, step[0]));
      });
    }

    function powerDown() {
      clearWakes();
      window.clearTimeout(dockTimer);
      document.body.classList.remove("is-live", "is-powering", "is-docking", "is-docked");
      document.body.classList.add("is-standby");
      syncOpen();
      if (window.__boardMoments) window.__boardMoments(-1);
      setPowerLabel("Standby");
      drawTraces(0);
      fitPhotoScan();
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
      setStatus(liveStatus());
      setLive("The board is powered. Stations, stats, and links stay available either way.");
      if (seatBtn) seatBtn.hidden = true;
      if (unplugBtn) unplugBtn.hidden = false;
      settleUntil = performance.now() + 700;
      plug.vy = 2.8;
      powerUp();
      startLoop();
      if (fromUser && plugEl) plugEl.blur();
    }

    function unplug() {
      if (!locked) return;
      locked = false;
      plugEl.classList.remove("seated");
      jackEl.classList.remove("locked", "hot");
      setStatus(standbyStatus());
      setLive("The board is on standby. All content is still readable.");
      if (seatBtn) seatBtn.hidden = false;
      if (unplugBtn) unplugBtn.hidden = true;
      powerDown();
      if (station !== 0) go(0);
      requestAnimationFrame(function () {
        layoutPlug();
        var rest = hangRest();
        plug.vx = -1.8;
        plug.vy = -3.4;
        plug.x = rest.x + 10;
        plug.y = rest.y + 6;
        plug.rot = 0;
        makeRope();
        placePlug();
        startLoop();
        fitPhotoScan();
      });
    }

    function tick(now) {
      raf = 0;
      if (document.body.classList.contains("is-docked")) return;
      if (paused) {
        placePlug();
        stepRope();
        drawCable();
        return;
      }
      if (reduce) {
        placePlug();
        stepRope();
        drawCable();
        return;
      }
      stepPlug(now);
      stepRope();
      placePlug();
      drawCable();
      setHot(nearJack());
      if (dragging && nearJack()) setStatus("Close to the jack. Release to seat.");
      var keepGoing = dragging || !locked || now < settleUntil || now < idleUntil;
      if (!keepGoing && locked && !reduce) {
        idleUntil = now + 100000;
        keepGoing = true;
      }
      if (keepGoing) raf = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (raf || paused) return;
      if (document.body.classList.contains("is-docked")) return;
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
      var size = plugSize();
      pointer.x = clamp(e.clientX - s.left, size.w / 2, s.width - size.w / 2);
      pointer.y = clamp(e.clientY - s.top - 18, 2, s.height - 10);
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
      setStatus("Cable in hand. Drag the plug down into the jack.");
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
        setStatus(standbyStatus());
        plug.vy += 0.8;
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
          tile.style.setProperty("--ry", clamp(dx / 42, -4.2, 4.2).toFixed(2) + "deg");
          tile.style.setProperty("--rx", clamp(-dy / 48, -3.2, 3.2).toFixed(2) + "deg");
          tile.style.setProperty("--lift", "-3px");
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
      if (document.body.classList.contains("is-docked")) {
        drawTraces(document.body.classList.contains("is-live") ? 1 : 0);
        fitPhotoScan();
        return;
      }
      cableReady = false;
      if (locked) {
        var j = jackPoint();
        var size = plugSize();
        plug.x = j.x;
        plug.y = seatedY();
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
    var stationScrolls = document.querySelectorAll(".station-scroll");
    stationScrolls.forEach(function (sc) {
      sc.addEventListener("scroll", function () {
        drawTraces(document.body.classList.contains("is-live") ? 1 : 0);
      }, { passive: true });
    });

    window.__boardAlive = {
      onStation: function () {
        resetTiles();
        requestAnimationFrame(function () {
          layoutPlug();
          if (!document.body.classList.contains("is-docked")) startLoop();
          fitPhotoScan();
        });
      }
    };

    if (reduce) {
      document.body.classList.add("reduce-motion");
      seat(false);
      layoutPlug();
    } else {
      powerDown();
      setStatus(standbyStatus());
      layoutPlug();
      startLoop();
    }
  })();
})();

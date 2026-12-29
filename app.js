(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) document.body.classList.add("reduce-motion");

  var LAST = 7;
  var station = 0;
  var keyboardNav = false;
  var choice = "";
  var locked = false;
  var dragging = false;
  var pickedUp = false;
  var plugPos = { x: 0, y: 0 };
  var stations = Array.prototype.slice.call(document.querySelectorAll(".station"));
  var board = document.getElementById("board");
  var stage = document.getElementById("cable-stage");
  var plug = document.getElementById("plug");
  var jack = document.getElementById("jack");
  var dock = document.getElementById("dock");
  var pieceA = document.getElementById("piece-a");
  var pieceB = document.getElementById("piece-b");
  var cable = document.getElementById("cable");
  var label = document.getElementById("station-label");
  var announce = document.getElementById("station-announce");

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function stationFromHash() {
    var h = (location.hash || "").replace("#", "");
    if (h === "contact") return 7;
    var m = /^station-(\d+)$/.exec(h) || /^s(\d+)$/.exec(h);
    if (m) return clamp(Number(m[1]), 0, LAST);
    return null;
  }

  function setHash(n) {
    var next = n === 7 ? "#contact" : "#station-" + n;
    if (location.hash !== next) {
      try { history.replaceState(null, "", next); } catch (e) {}
    }
  }

  function go(n, opts) {
    opts = opts || {};
    station = clamp(Number(n), 0, LAST);
    stations.forEach(function (el) {
      var on = Number(el.getAttribute("data-s")) === station;
      el.classList.toggle("is-on", on);
      el.classList.remove("is-enter");
      if (on) {
        el.removeAttribute("hidden");
        if (!reduce && !opts.silent) {
          el.classList.add("is-enter");
          setTimeout(function () { el.classList.remove("is-enter"); }, 300);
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
    if (label) label.textContent = "Station " + String(station).padStart(2, "0");
    var heading = document.querySelector(".station.is-on h1, .station.is-on h2");
    if (announce && heading) {
      announce.textContent = "Station " + station + " of " + LAST + ". " + heading.textContent.replace(/\s+/g, " ").trim();
    }
    if (!opts.silent && heading && keyboardNav) {
      heading.setAttribute("tabindex", "-1");
      try { heading.focus({ preventScroll: true }); } catch (e) {}
    }
    if (!opts.keepHash) setHash(station);
    if (station === 0) requestAnimationFrame(drawPreviewCable);
    if (station === 2) {
      requestAnimationFrame(function () {
        if (!locked) resetPlug();
        else seatVisual();
        drawCable();
      });
    }
    if (station === 7) updateStill();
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
      go(7);
    });
  });

  // Choice
  document.querySelectorAll("[data-choice]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("[data-choice]").forEach(function (b) {
        b.classList.remove("on");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("on");
      btn.setAttribute("aria-pressed", "true");
      choice = btn.getAttribute("data-choice");
      var fb = document.getElementById("fb1");
      if (choice === "monday") {
        fb.textContent = "Yep. If they still need a hand the next morning, the course didn't do its job. That's the bar I hold myself to.";
      } else {
        fb.textContent = "Looks matter. I'm picky about polish too. But if nobody can do the job after, we just burned their time.";
      }
      updateStill();
    });
  });

  function updateStill() {
    var el = document.getElementById("still-on-board");
    if (!el) return;
    var bar = choice === "slides"
      ? "The bar: looks matter, and people still have to do the job."
      : "The bar: people who can do the job tomorrow.";
    el.textContent = bar + " SpaceX now. EA before that.";
  }

  // Cable helpers
  function stagePoint(el, ax, ay) {
    var s = stage.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    return { x: r.left - s.left + r.width * ax, y: r.top - s.top + r.height * ay };
  }
  function jackPoint() { return stagePoint(jack, 0.5, 0.18); }
  function restPoint() {
    var a = stagePoint(pieceA, 0.5, 1);
    var b = stagePoint(pieceB, 0.5, 1);
    var y = Math.max(a.y, b.y) + 36;
    var jackTop = stagePoint(jack, 0.5, 0).y;
    var maxY = jackTop - 76 - 36;
    if (y > maxY) y = Math.max(Math.max(a.y, b.y) + 16, maxY);
    return { x: (a.x + b.x) / 2, y: y };
  }
  function drawPreviewCable() {
    var svg = document.getElementById("preview-cable");
    var row = document.querySelector(".preview-row");
    var aEl = document.querySelector(".preview-piece.a");
    var bEl = document.querySelector(".preview-piece.b");
    if (!svg || !row || !aEl || !bEl) return;
    var rr = row.getBoundingClientRect();
    var ar = aEl.getBoundingClientRect();
    var br = bEl.getBoundingClientRect();
    var w = rr.width;
    var h = svg.clientHeight || 56;
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    var ax = ar.left - rr.left + ar.width / 2;
    var bx = br.left - rr.left + br.width / 2;
    var midX = (ax + bx) / 2;
    var midY = h - 12;
    svg.innerHTML =
      '<path d="M ' + ax + " 0 C " + ax + " 28, " + (midX - 18) + " " + midY + ", " + midX + " " + midY + '" fill="none" stroke="#8d7cff" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M ' + bx + " 0 C " + bx + " 28, " + (midX + 18) + " " + midY + ", " + midX + " " + midY + '" fill="none" stroke="#8d7cff" stroke-width="3.4" stroke-linecap="round"/>' +
      '<circle cx="' + midX + '" cy="' + midY + '" r="7" fill="#efeaff"/>';
  }
  function placePlug() {
    plug.style.left = (plugPos.x - 31) + "px";
    plug.style.top = plugPos.y + "px";
  }
  function cablePath(from, to, sag) {
    return "M " + from.x + " " + from.y +
      " C " + from.x + " " + (from.y + sag) + ", " + to.x + " " + (to.y + sag * 0.15) + ", " + to.x + " " + to.y;
  }
  function drawCable() {
    if (!cable || !stage) return;
    var w = stage.clientWidth;
    var h = stage.clientHeight;
    cable.setAttribute("viewBox", "0 0 " + w + " " + h);
    var a = stagePoint(pieceA, 0.5, 1);
    var b = stagePoint(pieceB, 0.5, 1);
    var p = { x: plugPos.x, y: plugPos.y + 8 };
    var dist = Math.hypot(p.x - (a.x + b.x) / 2, p.y - a.y);
    var sag = locked ? 10 : 34 + Math.min(70, dist * 0.22);
    var left = cablePath(a, p, sag);
    var right = cablePath(b, p, sag);
    cable.innerHTML =
      '<path d="' + left + '" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="16" stroke-linecap="round" transform="translate(0 6)"/>' +
      '<path d="' + right + '" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="16" stroke-linecap="round" transform="translate(0 6)"/>' +
      '<path d="' + left + '" fill="none" stroke="#5c4dcc" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="' + right + '" fill="none" stroke="#5c4dcc" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="' + left + '" fill="none" stroke="#d4cbff" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="' + right + '" fill="none" stroke="#d4cbff" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="' + a.x + '" cy="' + a.y + '" r="5" fill="#f4f0ff"/>' +
      '<circle cx="' + b.x + '" cy="' + b.y + '" r="5" fill="#f4f0ff"/>';
  }
  function nearJack() {
    var d = jackPoint();
    return Math.hypot(plugPos.x - d.x, plugPos.y - d.y) < 62;
  }
  function setHot(on) {
    stage.classList.toggle("is-hot", on && !locked);
    jack.classList.toggle("hot", on && !locked);
    dock.classList.toggle("hot", on && !locked);
  }
  function resetPlug() {
    plugPos = restPoint();
    placePlug();
    drawCable();
  }
  function seatVisual() {
    plugPos = jackPoint();
    placePlug();
  }
  function snap() {
    locked = true;
    pickedUp = false;
    dragging = false;
    stage.classList.add("is-parked");
    stage.classList.remove("is-hot");
    jack.classList.add("locked");
    jack.classList.remove("hot");
    plug.classList.add("seated");
    dock.classList.add("locked");
    dock.classList.remove("hot");
    dock.textContent = "Learning design + tool building";
    document.getElementById("cable-status").textContent = "Cable pulled · both pieces parked";
    document.getElementById("cable-live").textContent = "Cable seated. Learning design and tool building parked together.";
    document.getElementById("cable-note").hidden = true;
    document.getElementById("cable-result").hidden = false;
    document.getElementById("role-note").hidden = false;
    document.getElementById("role-extra").hidden = false;
    var seatBtn = document.getElementById("seat-cable");
    if (seatBtn) {
      seatBtn.disabled = true;
      seatBtn.textContent = "Cable seated";
    }
    var started = performance.now();
    function follow() {
      if (!locked) return;
      seatVisual();
      drawCable();
      if (!reduce && performance.now() - started < 320) requestAnimationFrame(follow);
    }
    requestAnimationFrame(follow);
    window.setTimeout(function () {
      var result = document.getElementById("cable-result");
      if (result && !result.hidden) {
        result.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
      }
    }, reduce ? 0 : 340);
  }

  function pointerOnStage(e) {
    var s = stage.getBoundingClientRect();
    plugPos = {
      x: clamp(e.clientX - s.left, 24, s.width - 24),
      y: clamp(e.clientY - s.top - 18, 8, s.height - 70)
    };
    placePlug();
    setHot(nearJack());
    drawCable();
  }

  plug.addEventListener("pointerdown", function (e) {
    if (locked) return;
    if (e.button != null && e.button !== 0) return;
    dragging = true;
    pickedUp = true;
    plug.setPointerCapture(e.pointerId);
    pointerOnStage(e);
  });
  plug.addEventListener("pointermove", function (e) {
    if (!dragging || locked) return;
    pointerOnStage(e);
  });
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    if (nearJack()) snap();
    else {
      setHot(false);
      resetPlug();
    }
  }
  plug.addEventListener("pointerup", endDrag);
  plug.addEventListener("pointercancel", endDrag);
  plug.addEventListener("click", function () {
    if (locked) return;
    pickedUp = true;
    document.getElementById("cable-status").textContent = "Plug picked up · tap the jack";
  });
  plug.addEventListener("keydown", function (e) {
    if (locked) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      snap();
    }
    var step = e.shiftKey ? 18 : 10;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "ArrowLeft") plugPos.x -= step;
      if (e.key === "ArrowRight") plugPos.x += step;
      if (e.key === "ArrowUp") plugPos.y -= step;
      if (e.key === "ArrowDown") plugPos.y += step;
      placePlug();
      setHot(nearJack());
      drawCable();
      if (nearJack()) document.getElementById("cable-status").textContent = "Close to the jack · press Enter to seat";
    }
  });
  jack.addEventListener("click", function () {
    if (locked) return;
    if (pickedUp || document.activeElement === jack) snap();
    else {
      pickedUp = true;
      document.getElementById("cable-status").textContent = "Tap the jack again, or drag the plug in";
    }
  });
  jack.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && !locked) {
      e.preventDefault();
      snap();
    }
  });
  var seatBtn = document.getElementById("seat-cable");
  if (seatBtn) seatBtn.addEventListener("click", function () { if (!locked) snap(); });

  // Workflow cut
  var trim = document.getElementById("trim");
  if (trim) {
    trim.addEventListener("click", function () {
      if (trim.disabled) return;
      var rows = document.querySelectorAll("#wf .cuttable");
      rows.forEach(function (row, i) {
        setTimeout(function () { row.classList.add("cut"); }, reduce ? 0 : 90 * i);
      });
      document.getElementById("kept").hidden = false;
      document.getElementById("fb3").textContent = "That's my favorite kind of win. I automate what should be automatic and delete what shouldn't exist, so people get fewer steps and the same result.";
      var note = document.getElementById("cut-note");
      note.querySelector("b").textContent = "What came off";
      note.querySelector("p").textContent = "Meetings about meetings, copied spreadsheets, and font approvals. Those steps are gone.";
      trim.disabled = true;
      trim.textContent = "Busywork cut";
    });
  }

  // Longer bio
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

  // Conversational contact
  (function initChat() {
    var form = document.getElementById("contact-form");
    if (!form) return;
    var chatStep = 0;
    var prompts = [
      "First up: what should I call you?",
      "Where can I email you back?",
      "Alright. What's on your mind?"
    ];
    var answers = ["", "", ""];
    var steps = form.querySelectorAll(".cq-step");
    var thread = document.getElementById("chat-thread");
    var nextBtn = document.getElementById("chat-next");
    var backBtn = document.getElementById("chat-back");
    var sendBtn = document.getElementById("send-btn");
    var speech = document.getElementById("speech");

    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
      });
    }
    function setNote(el, val, empty) {
      if (!el) return;
      if (val && val.trim()) el.textContent = val.trim();
      else el.innerHTML = '<span class="note-empty">' + empty + "</span>";
    }
    function updateNote() {
      setNote(document.getElementById("note-name"), answers[0], "name…");
      setNote(document.getElementById("note-email"), answers[1], "email…");
      setNote(document.getElementById("note-msg"), answers[2], "message…");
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
    function showStep(n) {
      chatStep = n;
      steps.forEach(function (el, i) {
        if (i === n) el.removeAttribute("hidden");
        else el.setAttribute("hidden", "");
      });
      if (backBtn) backBtn.hidden = n === 0;
      if (nextBtn) nextBtn.hidden = n >= steps.length - 1;
      if (sendBtn) sendBtn.hidden = n < steps.length - 1;
      if (speech) speech.textContent = n === 0
        ? "Hey. Tell me a little, one thing at a time. No giant form staring you down."
        : prompts[n];
      rebuildThread();
      updateNote();
      var focusEl = steps[n] && steps[n].querySelector("input, textarea");
      if (focusEl && station === 7) setTimeout(function () { focusEl.focus(); }, 40);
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
        sendBtn.textContent = "Pinning...";
      }
      fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      }).then(function (res) {
        if (res.ok) {
          if (status) status.textContent = "Got it. I will write back.";
          if (speech) speech.textContent = "Got it. I will write back.";
          var pin = document.getElementById("pinnote");
          var pinText = document.getElementById("pinnote-text");
          if (pin && pinText) {
            pin.hidden = false;
            pinText.textContent = (answers[0] || "Someone") + " · " + (answers[2] || "Left a note.");
          }
          form.querySelectorAll(".cq-step, .chat-actions").forEach(function (el) { el.hidden = true; });
          if (sendBtn) sendBtn.textContent = "Pinned";
        } else {
          if (status) {
            status.textContent = "That didn't go through. Try LinkedIn for now.";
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

  // Swipe between stations on the board, without fighting the plug or forms
  var touch = null;
  board.addEventListener("pointerdown", function (e) {
    if (e.target.closest(".plug, .jack, input, textarea, button, a")) return;
    touch = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  board.addEventListener("pointerup", function (e) {
    if (!touch || touch.id !== e.pointerId) return;
    var dx = e.clientX - touch.x;
    var dy = e.clientY - touch.y;
    touch = null;
    if (Math.abs(dy) < 56 || Math.abs(dy) < Math.abs(dx)) return;
    var sc = document.querySelector(".station.is-on .station-scroll");
    if (sc) {
      var atTop = sc.scrollTop <= 2;
      var atBot = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2;
      if (dy < 0 && !atBot) return;
      if (dy > 0 && !atTop) return;
    }
    go(station + (dy < 0 ? 1 : -1));
  });

  document.addEventListener("keydown", function () { keyboardNav = true; }, true);
  document.addEventListener("pointerdown", function () { keyboardNav = false; }, true);

  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.target === plug) return;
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
      go(7);
    } else if (/^[0-7]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      go(Number(e.key));
    }
  });

  window.addEventListener("resize", function () {
    if (station === 0) drawPreviewCable();
    if (station !== 2) return;
    if (!locked) resetPlug();
    else seatVisual();
    drawCable();
  });

  window.addEventListener("hashchange", function () {
    var n = stationFromHash();
    if (n != null && n !== station) go(n, { keepHash: true });
  });

  var start = stationFromHash();
  go(start == null ? 0 : start, { silent: true, keepHash: start != null });
  if (start == null) setHash(0);
  requestAnimationFrame(drawPreviewCable);
})();

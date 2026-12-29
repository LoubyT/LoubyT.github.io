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
          el.classList.add("is-enter");
          setTimeout(function () { el.classList.remove("is-enter", "from-back"); }, 360);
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
        fb.textContent = "That is the move I would choose. I watch one live handoff first, then I draft the course around the moment that broke.";
      } else {
        fb.textContent = "I would not start from the notes alone. A manager's request is useful. I still watch one live handoff before I draft, so the course covers what actually happened.";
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
          if (status) status.textContent = "Got it. I will write back.";
          if (speech) speech.textContent = "Got it. I will write back.";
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
    return target && target.closest && target.closest("input, textarea");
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
})();

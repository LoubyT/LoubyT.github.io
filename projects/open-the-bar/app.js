(function () {
  var stations = [
    { id: "power", name: "Power", n: "1", look: "Open the power panel. Look at the switch and the three lamps." },
    { id: "gauge", name: "Brew gauge", n: "2", look: "Open the brew gauge. Read the needle yourself." },
    { id: "group", name: "Group head", n: "3", look: "Open the group head. Look at the gasket and the metal around it." },
    { id: "wand", name: "Steam wand", n: "4", look: "Open the steam wand. Look at the steel and the tip." },
    { id: "tray", name: "Drip tray", n: "5", look: "Open the drip tray. Look at the grate and what is sitting in the tray." },
    { id: "grinder", name: "Grinder", n: "6", look: "Open the grinder station. Look at the hopper and the counter." }
  ];

  var standards = {
    power: "The machine is on and has finished heat-up.",
    gauge: "After heat-up, brew pressure sits between 8 and 10 bar.",
    group: "The group has been purged, and the gasket and rim are free of packed coffee oils and grounds.",
    wand: "The wand has been purged, and the steel is free of dried milk.",
    tray: "The drip tray is empty enough that the grate is visible.",
    grinder: "Beans stay in the hopper. The counter around the grinder is clear."
  };

  var state;
  var mode = "practice";
  var openId = null;
  var heatTimer = null;

  function freshFaults(randomize) {
    if (!randomize) {
      return { gauge: true, group: true, wand: false, tray: true, grinder: false };
    }
    var keys = ["gauge", "group", "wand", "tray", "grinder"];
    var faults = { gauge: false, group: false, wand: false, tray: false, grinder: false };
    var roll = Math.random();
    var count = roll < 0.12 ? 0 : roll < 0.34 ? 1 : roll < 0.62 ? 2 : roll < 0.86 ? 3 : 4;
    var pool = keys.slice();
    for (var i = 0; i < count; i++) {
      var idx = Math.floor(Math.random() * pool.length);
      faults[pool[idx]] = true;
      pool.splice(idx, 1);
    }
    return faults;
  }

  function reset(nextMode) {
    mode = nextMode;
    openId = null;
    if (heatTimer) window.clearTimeout(heatTimer);
    heatTimer = null;
    state = {
      powered: false,
      heating: false,
      heated: false,
      purged: false,
      steamed: false,
      trayEmptied: false,
      counterCleared: false,
      faults: freshFaults(nextMode === "assess"),
      seen: {},
      calls: {},
      practiceStep: 0
    };
  }

  function roomSrc() {
    if (!state.heated) return "art/bar-cold.webp";
    return state.faults.gauge ? "art/bar-low.webp" : "art/bar-ready.webp";
  }

  function gaugeSrc() {
    if (!state.heated) return "art/gauge-cold.webp";
    return state.faults.gauge ? "art/gauge-low.webp" : "art/gauge-ready.webp";
  }

  function powerSrc() {
    if (!state.powered) return "art/power-off.webp";
    if (!state.heated) return "art/power-warming.webp";
    return "art/power-ready.webp";
  }

  function imageFor(id) {
    if (id === "power") return powerSrc();
    if (id === "gauge") return gaugeSrc();
    if (id === "group") {
      if (!state.purged) return "art/group-unpurged.webp";
      return state.faults.group ? "art/group-dirty.webp" : "art/group-clean.webp";
    }
    if (id === "wand") {
      if (!state.steamed) return "art/wand-unpurged.webp";
      return state.faults.wand ? "art/wand-dirty.webp" : "art/wand-clean.webp";
    }
    if (id === "tray") {
      if (state.trayEmptied) return "art/tray-clean.webp";
      return state.faults.tray ? "art/tray-dirty.webp" : "art/tray-clean.webp";
    }
    if (id === "grinder") {
      if (state.counterCleared) return "art/grinder-clean.webp";
      return state.faults.grinder ? "art/grinder-spill.webp" : "art/grinder-clean.webp";
    }
    return roomSrc();
  }

  function stationReady(id) {
    if (id === "power") return state.powered && state.heated;
    if (id === "gauge") return state.heated && !state.faults.gauge;
    if (id === "group") return state.purged && !state.faults.group;
    if (id === "wand") return state.steamed && !state.faults.wand;
    if (id === "tray") return state.trayEmptied || !state.faults.tray;
    if (id === "grinder") return state.counterCleared || !state.faults.grinder;
    return false;
  }

  function paintWork() {
    document.getElementById("mode-label").textContent = mode === "practice" ? "Guided practice" : "Assessment";
    document.getElementById("step-title").textContent = mode === "practice" ? "Walk the bar with a coach" : "Open the bar on your own";
    var checked = stations.filter(function (s) { return state.calls[s.id]; }).length;
    document.getElementById("progress").textContent = checked + " of 6 stations checked";
    document.getElementById("final-call").disabled = checked < 6;
    var guide = document.getElementById("guide");
    if (mode === "practice") {
      var current = stations[Math.min(state.practiceStep, stations.length - 1)];
      guide.textContent = current.look;
    } else {
      guide.textContent = "Inspect every station. Operate the controls you need. Call each station from what you see. Faults change each time you open a new bar.";
    }
    var room = document.getElementById("room-photo");
    room.src = roomSrc();
    var stage = document.querySelector(".bar-stage");
    stage.classList.toggle("is-heating", !!state.heating);
    stage.classList.toggle("is-hot", !!state.heated);
    var dock = document.getElementById("power-dock");
    document.getElementById("power-dock-img").src = powerSrc();
    dock.classList.toggle("done", !!state.calls.power);
    var list = document.getElementById("station-list");
    list.innerHTML = "";
    stations.forEach(function (station) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "station-row";
      var call = state.calls[station.id];
      btn.innerHTML = "<span>" + station.n + " · " + station.name + "</span><span>" + (call ? call : "Not checked") + "</span>";
      btn.addEventListener("click", function () { openStation(station.id); });
      list.appendChild(btn);
    });
    document.querySelectorAll(".hot").forEach(function (hot) {
      hot.classList.toggle("done", !!state.calls[hot.dataset.station]);
      hot.classList.toggle("now", mode === "practice" && stations[state.practiceStep] && hot.dataset.station === stations[state.practiceStep].id);
    });
    dock.classList.toggle("now", mode === "practice" && stations[state.practiceStep] && stations[state.practiceStep].id === "power");
    list.querySelectorAll(".station-row").forEach(function (row, i) {
      row.classList.toggle("now", mode === "practice" && i === state.practiceStep);
    });
    paintControls();
  }

  function paintControls() {
    var map = {
      "act-power": state.powered,
      "act-heat": state.heated || state.heating,
      "act-purge": state.purged,
      "act-steam": state.steamed,
      "act-tray": state.trayEmptied,
      "act-clear": state.counterCleared
    };
    Object.keys(map).forEach(function (id) {
      var btn = document.getElementById(id);
      if (!btn) return;
      btn.classList.toggle("on", map[id]);
      btn.setAttribute("aria-pressed", map[id] ? "true" : "false");
    });
  }

  function inspectNote(id) {
    if (id === "gauge" && !state.heated) return "Zoom in and read the needle. Call the station from what you can see.";
    return "Zoom in. Call the station from what you can see.";
  }

  function renderInspectMedia(id) {
    var img = document.getElementById("inspect-img");
    var zoom = document.getElementById("zoom").value;
    img.src = imageFor(id);
    img.alt = stations.filter(function (s) { return s.id === id; })[0].name + " close-up";
    img.style.transform = "scale(" + zoom + ")";
  }

  function inspectActionsFor(id) {
    var actions = [];
    if (id === "power" || id === "gauge") {
      actions.push({ id: "power", label: state.powered ? "Power is on" : "Power on" });
      actions.push({ id: "heat", label: state.heated ? "Heat is up" : state.heating ? "Heating…" : "Wait for heat" });
    }
    if (id === "group") actions.push({ id: "purge", label: state.purged ? "Group purged" : "Purge the group" });
    if (id === "wand") actions.push({ id: "steam", label: state.steamed ? "Wand purged" : "Purge the wand" });
    if (id === "tray") actions.push({ id: "tray", label: state.trayEmptied ? "Tray emptied" : "Empty the tray" });
    if (id === "grinder") actions.push({ id: "clear", label: state.counterCleared ? "Counter cleared" : "Clear the counter" });
    return actions;
  }

  function openStation(id, keepZoom) {
    openId = id;
    state.seen[id] = true;
    var station = stations.filter(function (s) { return s.id === id; })[0];
    document.getElementById("work").hidden = true;
    document.getElementById("inspect").hidden = false;
    document.getElementById("inspect-title").textContent = station.name;
    if (!keepZoom) document.getElementById("zoom").value = "1";
    renderInspectMedia(id);
    document.getElementById("inspect-note").textContent = inspectNote(id);
    var actions = document.getElementById("inspect-actions");
    actions.innerHTML = "";
    inspectActionsFor(id).forEach(function (item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn";
      btn.textContent = item.label;
      btn.addEventListener("click", function () { operate(item.id); });
      actions.appendChild(btn);
    });
    ["Ready", "Not ready"].forEach(function (label) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn call";
      btn.textContent = label;
      btn.addEventListener("click", function () { recordCall(id, label); });
      actions.appendChild(btn);
    });
  }

  function refreshOpen() {
    paintControls();
    if (openId) openStation(openId, true);
    else if (!document.getElementById("work").hidden) paintWork();
  }

  function syncPracticeStep() {
    var idx = stations.length - 1;
    for (var i = 0; i < stations.length; i++) {
      if (!state.calls[stations[i].id]) {
        idx = i;
        break;
      }
    }
    state.practiceStep = idx;
  }

  function operate(kind) {
    if (kind === "power") state.powered = true;
    if (kind === "heat") {
      if (!state.powered) {
        var note = openId ? "inspect-note" : "guide";
        document.getElementById(note).textContent = "Power the machine before you wait for heat.";
        return;
      }
      if (state.heated || state.heating) return;
      state.heating = true;
      refreshOpen();
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      heatTimer = window.setTimeout(function () {
        heatTimer = null;
        state.heating = false;
        state.heated = true;
        refreshOpen();
      }, reduce ? 200 : 1400);
      return;
    }
    if (kind === "purge") {
      if (!state.heated) {
        document.getElementById(openId ? "inspect-note" : "guide").textContent = "Heat the machine before a group purge.";
        return;
      }
      state.purged = true;
    }
    if (kind === "steam") {
      if (!state.heated) {
        document.getElementById(openId ? "inspect-note" : "guide").textContent = "Heat the machine before a wand purge.";
        return;
      }
      state.steamed = true;
    }
    if (kind === "tray") state.trayEmptied = true;
    if (kind === "clear") state.counterCleared = true;
    refreshOpen();
  }

  function recordCall(id, label) {
    state.calls[id] = label;
    if (mode === "practice") {
      var correct = (label === "Ready") === stationReady(id);
      document.getElementById("inspect-note").textContent = correct
        ? "That call matches the close-up."
        : "Look again at the close-up, then call it again.";
      var actions = document.getElementById("inspect-actions");
      if (!correct) {
        actions.querySelectorAll(".call").forEach(function (btn) {
          btn.classList.toggle("miss", btn.textContent === label);
        });
        return;
      }
      syncPracticeStep();
      actions.innerHTML = "";
      var back = document.createElement("button");
      back.type = "button";
      back.className = "btn primary";
      back.textContent = "Back to the bar";
      back.addEventListener("click", closeInspect);
      actions.appendChild(back);
      return;
    }
    closeInspect();
  }

  function closeInspect() {
    openId = null;
    document.getElementById("inspect").hidden = true;
    document.getElementById("work").hidden = false;
    paintWork();
  }

  function showResult(openCall) {
    var misses = [];
    var falseAlarms = [];
    stations.forEach(function (station) {
      var shouldReady = stationReady(station.id);
      var saidReady = state.calls[station.id] === "Ready";
      if (shouldReady && !saidReady) falseAlarms.push(station);
      if (!shouldReady && saidReady) misses.push(station);
    });
    var barReady = stations.every(function (s) { return stationReady(s.id); });
    var callCorrect = (openCall === "Open") === barReady;
    var score = Math.max(0, 100 - misses.length * 18 - falseAlarms.length * 10 - (callCorrect ? 0 : 20));

    document.getElementById("work").hidden = true;
    document.getElementById("result").hidden = false;
    document.getElementById("result-kicker").textContent = mode === "practice" ? "Practice debrief" : "Assessment result";
    document.getElementById("result-title").textContent = callCorrect
      ? (barReady ? "The bar can open." : "You held the bar. That was the right call.")
      : (barReady ? "The bar was ready. The hold was a false alarm." : "The bar was not ready. Opening it would have served a fault.");
    document.getElementById("result-lede").textContent = "Score " + score + ". A missed fault costs more than a cautious hold.";
    document.getElementById("score").innerHTML =
      "<span>Missed faults: " + misses.length + "</span>" +
      "<span>False alarms: " + falseAlarms.length + "</span>" +
      "<span>Opening call: " + openCall + "</span>";
    var findings = document.getElementById("findings");
    findings.innerHTML = "";
    stations.forEach(function (station) {
      var li = document.createElement("li");
      var ready = stationReady(station.id);
      li.innerHTML = '<div class="finding-media"><img src="' + imageFor(station.id) + '" alt=""></div><div><strong>' + station.name + "</strong> You called " +
        state.calls[station.id] + ". The station was " + (ready ? "ready" : "not ready") + ". " + standards[station.id] + "</div>";
      findings.appendChild(li);
    });
  }

  function start(nextMode) {
    reset(nextMode);
    document.getElementById("intro").hidden = true;
    document.getElementById("result").hidden = true;
    document.getElementById("inspect").hidden = true;
    document.getElementById("work").hidden = false;
    document.getElementById("final-choices").hidden = true;
    paintWork();
  }

  document.getElementById("start-practice").addEventListener("click", function () { start("practice"); });
  document.getElementById("start-assess").addEventListener("click", function () { start("assess"); });
  document.getElementById("again").addEventListener("click", function () {
    document.getElementById("result").hidden = true;
    document.getElementById("intro").hidden = false;
  });
  document.querySelectorAll(".hot").forEach(function (hot) {
    hot.addEventListener("click", function () { openStation(hot.dataset.station); });
  });
  document.getElementById("close-inspect").addEventListener("click", closeInspect);
  document.getElementById("zoom").addEventListener("input", function () {
    document.getElementById("inspect-img").style.transform = "scale(" + this.value + ")";
  });
  document.getElementById("power-dock").addEventListener("click", function () { openStation("power"); });
  document.getElementById("act-power").addEventListener("click", function () { operate("power"); });
  document.getElementById("act-heat").addEventListener("click", function () { operate("heat"); });
  document.getElementById("act-purge").addEventListener("click", function () { operate("purge"); });
  document.getElementById("act-steam").addEventListener("click", function () { operate("steam"); });
  document.getElementById("act-tray").addEventListener("click", function () { operate("tray"); });
  document.getElementById("act-clear").addEventListener("click", function () { operate("clear"); });
  document.getElementById("final-call").addEventListener("click", function () {
    document.getElementById("final-choices").hidden = false;
  });
  document.getElementById("call-open").addEventListener("click", function () { showResult("Open"); });
  document.getElementById("call-hold").addEventListener("click", function () { showResult("Hold"); });
  function openAbout() { document.getElementById("about").showModal(); }
  document.getElementById("open-about").addEventListener("click", openAbout);
  document.getElementById("open-about-2").addEventListener("click", openAbout);
})();

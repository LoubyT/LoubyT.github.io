(function () {
  var stations = [
    { id: "power", name: "Power", n: "1", look: "Open the power panel. Switch the machine on, then wait for heat." },
    { id: "gauge", name: "Gauges", n: "2", look: "Open the gauges. Read the boiler dial after heat-up, then flush the group and read the brew dial." },
    { id: "group", name: "Group head", n: "3", look: "Open the group head. Purge it, then look at the gasket and the metal around it." },
    { id: "wand", name: "Steam wand", n: "4", look: "Open the steam wand. Purge it, then look at the steel and the tip." },
    { id: "tray", name: "Drip tray", n: "5", look: "Open the drip tray. Look at the grate and what is sitting in the tray." },
    { id: "grinder", name: "Grinder", n: "6", look: "Open the grinder station. Look at the hopper and the counter." }
  ];

  var standards = {
    power: "Ready means the machine is on, the HEAT lamp is dark, and the READY lamp is lit.",
    gauge: "After heat-up, the boiler dial sits at 1.0 to 1.5 bar. After a group flush, the brew dial sits at 8 to 10 bar.",
    group: "The group has been purged, and the gasket and rim are free of packed coffee oils and grounds.",
    wand: "The wand has been purged, and the steel is free of dried milk.",
    tray: "The drip tray is empty enough that the grate is visible.",
    grinder: "Beans stay in the hopper. The counter around the grinder is clear."
  };

  var state;
  var mode = "practice";
  var openId = null;
  var heatTimer = null;
  var lastFocus = null;

  function freshFaults(randomize) {
    if (!randomize) {
      return { boiler: true, brew: false, group: true, wand: false, tray: true, grinder: false };
    }
    var keys = ["boiler", "brew", "group", "wand", "tray", "grinder"];
    var faults = { boiler: false, brew: false, group: false, wand: false, tray: false, grinder: false };
    if (Math.random() < 0.14) return faults;
    var count = Math.random() < 0.45 ? 1 : Math.random() < 0.75 ? 2 : 3;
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

  function gaugeState() {
    if (!state.powered || (!state.heating && !state.heated)) return "cold";
    if (state.heating) return "heating";
    if (!state.purged) return state.faults.boiler ? "boiler-low" : "heated";
    if (state.faults.boiler && state.faults.brew) return "both-low";
    if (state.faults.boiler) return "boiler-low-flush";
    if (state.faults.brew) return "brew-low";
    return "ready";
  }

  function roomSrc() {
    return "art/bar-" + gaugeState() + ".webp";
  }

  function gaugeSrc() {
    return "art/gauge-" + gaugeState() + ".webp";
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
    if (id === "gauge") return state.heated && state.purged && !state.faults.boiler && !state.faults.brew;
    if (id === "group") return state.purged && !state.faults.group;
    if (id === "wand") return state.steamed && !state.faults.wand;
    if (id === "tray") return state.trayEmptied || !state.faults.tray;
    if (id === "grinder") return state.counterCleared || !state.faults.grinder;
    return false;
  }

  function machineStateText() {
    if (!state.powered) return "The machine is cold. Both needles sit at 0.";
    if (state.heating) return "Heat-up is underway. Watch the boiler needle rise. Brew stays at 0 until a flush.";
    if (!state.heated) return "Power is on. Wait for heat before you read the gauges.";
    if (!state.purged) return "Heat is up. Read the boiler dial. Brew stays at 0 until the group is flushed.";
    return "The group has been flushed. Read both dials against the green bands.";
  }

  function practiceGuide() {
    var current = stations[Math.min(state.practiceStep, stations.length - 1)];
    if (current.id === "power") {
      if (!state.powered) return "Open the power panel. Switch the machine on, then wait for heat.";
      if (state.heating) return "Heat-up is underway. Wait until HEAT goes dark and READY lights.";
      if (!state.heated) return "Power is on. Wait for heat. Ready means HEAT is dark and READY is lit.";
      return "Heat is up. Call the power panel from the lamps.";
    }
    if (current.id === "gauge") {
      if (!state.heated) return "Finish heat-up before you call the gauges.";
      if (!state.purged) return "Read the boiler dial. Then purge the group and read the brew dial. Call the station after both readings.";
      return "Read both dials. Boiler belongs in the green band, 1.0 to 1.5 bar. Brew belongs in the green band, 8 to 10 bar.";
    }
    if (current.id === "group") {
      if (!state.heated) return "Heat the machine before you purge the group.";
      if (!state.purged) return "Purge the group, then look at the gasket and the rim.";
      return "Look at the gasket and the rim. Call the group from what you see.";
    }
    if (current.id === "wand") {
      if (!state.heated) return "Heat the machine before you purge the wand.";
      if (!state.steamed) return "Purge the wand, then look at the steel and the tip.";
      return "Look at the steel and the tip. Call the wand from what you see.";
    }
    return current.look;
  }

  function paintControls() {
    var labels = {
      "act-power": state.powered ? "Power is on" : "Power on",
      "act-heat": state.heated ? "Heat is up" : state.heating ? "Heating…" : "Wait for heat",
      "act-purge": state.purged ? "Group purged" : "Purge the group",
      "act-steam": state.steamed ? "Wand purged" : "Purge the wand",
      "act-tray": state.trayEmptied ? "Tray emptied" : "Empty the tray",
      "act-clear": state.counterCleared ? "Counter cleared" : "Clear the counter"
    };
    var on = {
      "act-power": state.powered,
      "act-heat": state.heated || state.heating,
      "act-purge": state.purged,
      "act-steam": state.steamed,
      "act-tray": state.trayEmptied,
      "act-clear": state.counterCleared
    };
    Object.keys(labels).forEach(function (id) {
      var btn = document.getElementById(id);
      if (!btn) return;
      btn.textContent = labels[id];
      btn.classList.toggle("on", on[id]);
      btn.setAttribute("aria-pressed", on[id] ? "true" : "false");
    });
  }

  function paintWork() {
    document.getElementById("mode-label").textContent = mode === "practice" ? "Guided practice" : "Assessment";
    document.getElementById("step-title").textContent = mode === "practice" ? "Walk the bar with a coach" : "Open the bar on your own";
    var checked = stations.filter(function (s) { return state.calls[s.id]; }).length;
    document.getElementById("progress").textContent = checked + " of 6 stations checked";
    document.getElementById("final-call").disabled = checked < 6;
    var guide = document.getElementById("guide");
    if (mode === "practice") guide.textContent = practiceGuide();
    else guide.textContent = "Inspect every station. Operate the machine where the standard requires it. Call each station from the close-up. Faults change on each new bar.";
    document.getElementById("machine-state").textContent = machineStateText();
    document.getElementById("room-photo").src = roomSrc();
    document.getElementById("room-photo").alt = "Espresso bar with a grinder, group heads, steam wands, drip tray, and brew and boiler gauges. Choose a station to inspect.";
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

  function inspectNote(id) {
    if (id === "power") {
      if (!state.powered) return "Look at the switch and the three lamps. Power the machine on, then wait for heat.";
      if (!state.heated) return "HEAT should go dark and READY should light before this panel is ready.";
      return "Call the panel from the switch and the lamps.";
    }
    if (id === "gauge") {
      if (!state.heated) return "Both needles sit at 0 until the machine has heated.";
      if (!state.purged) return "Read the boiler dial now. Brew stays at 0 until you purge the group.";
      return "Read both dials against the green bands, then call the station.";
    }
    if (id === "group" && !state.purged) return "Purge the group, then look at the gasket and the rim.";
    if (id === "wand" && !state.steamed) return "Purge the wand, then look at the steel and the tip.";
    return "Call the station from what you can see.";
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
    if (id === "gauge" || id === "group") {
      actions.push({ id: "purge", label: state.purged ? "Group purged" : "Purge the group" });
    }
    if (id === "wand") actions.push({ id: "steam", label: state.steamed ? "Wand purged" : "Purge the wand" });
    if (id === "tray") actions.push({ id: "tray", label: state.trayEmptied ? "Tray emptied" : "Empty the tray" });
    if (id === "grinder") actions.push({ id: "clear", label: state.counterCleared ? "Counter cleared" : "Clear the counter" });
    return actions;
  }

  function openStation(id, keepZoom) {
    if (!openId) lastFocus = document.activeElement;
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
      btn.setAttribute("aria-pressed", state.calls[id] === label ? "true" : "false");
      btn.addEventListener("click", function () { recordCall(id, label); });
      actions.appendChild(btn);
    });
    if (!keepZoom) document.getElementById("close-inspect").focus();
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

  function clearCalls(ids) {
    ids.forEach(function (id) { delete state.calls[id]; });
  }

  function setNote(text) {
    document.getElementById(openId ? "inspect-note" : "guide").textContent = text;
  }

  function operate(kind) {
    if (kind === "power") {
      state.powered = true;
      clearCalls(["power"]);
    }
    if (kind === "heat") {
      if (!state.powered) {
        setNote("Power the machine before you wait for heat.");
        return;
      }
      if (state.heated || state.heating) return;
      state.heating = true;
      clearCalls(["power", "gauge"]);
      refreshOpen();
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      heatTimer = window.setTimeout(function () {
        heatTimer = null;
        state.heating = false;
        state.heated = true;
        refreshOpen();
        if (openId === "gauge" || openId === "power") {
          setNote(inspectNote(openId));
        }
      }, reduce ? 200 : 1600);
      return;
    }
    if (kind === "purge") {
      if (!state.heated) {
        setNote("Heat the machine before a group purge.");
        return;
      }
      state.purged = true;
      clearCalls(["group", "gauge"]);
    }
    if (kind === "steam") {
      if (!state.heated) {
        setNote("Heat the machine before a wand purge.");
        return;
      }
      state.steamed = true;
      clearCalls(["wand"]);
    }
    if (kind === "tray") {
      state.trayEmptied = true;
      clearCalls(["tray"]);
    }
    if (kind === "clear") {
      state.counterCleared = true;
      clearCalls(["grinder"]);
    }
    refreshOpen();
  }

  function procedureHold(id) {
    if (id === "power" && !(state.powered && state.heated)) {
      if (!state.powered) return "Power the machine on, then wait for heat. Call the panel from the lamps.";
      return "Wait for heat. Call the panel when HEAT is dark and READY is lit.";
    }
    if (id === "gauge") {
      if (!state.heated) return "Heat the machine before you call the gauges.";
      if (!state.purged) return "Read the boiler dial, then purge the group and read the brew dial. Call the station after both readings.";
    }
    if (id === "group" && !state.purged) return "Purge the group, then look at the gasket and the rim.";
    if (id === "wand" && !state.steamed) return "Purge the wand, then look at the steel and the tip.";
    return "";
  }

  function missCoach(id) {
    if (id === "power") return "Look again at the switch and the lamps. Ready means POWER and READY are lit, and HEAT is dark.";
    if (id === "gauge") {
      if (state.faults.boiler && state.faults.brew) return "Both needles are outside the green bands. Boiler should sit at 1.0 to 1.5 bar. Brew should sit at 8 to 10 bar after the flush.";
      if (state.faults.boiler) return "The boiler needle is outside the green band. After heat-up it should sit at 1.0 to 1.5 bar.";
      if (state.faults.brew) return "The brew needle is outside the green band. After the flush it should sit at 8 to 10 bar.";
      if (!state.purged) return "The brew dial has not been tested yet. Purge the group, then read both dials.";
      return "Both needles are in the green bands. Boiler is at 1.0 to 1.5 bar, and brew is at 8 to 10 bar after the flush.";
    }
    if (id === "group") {
      if (!state.purged) return "The group has not been purged. Purge it, then look at the gasket and the rim.";
      if (state.faults.group) return "Coffee oils and grounds are still packed on the gasket or rim. That group is not ready.";
      return "The gasket and rim are clear after the purge. That group is ready.";
    }
    if (id === "wand") {
      if (!state.steamed) return "The wand has not been purged. Purge it, then look at the steel and the tip.";
      if (state.faults.wand) return "Dried milk is still on the wand. That wand is not ready.";
      return "The steel is clear after the purge. That wand is ready.";
    }
    if (id === "tray") {
      if (state.faults.tray && !state.trayEmptied) return "The grate is sitting in old coffee. Empty the tray, then call it again.";
      return "The grate is visible. That tray is ready.";
    }
    if (id === "grinder") {
      if (state.faults.grinder && !state.counterCleared) return "Beans are on the counter around the grinder. Clear the counter, then call it again.";
      return "The hopper is holding the beans, and the counter is clear.";
    }
    return "Look again at the close-up, then call it again.";
  }

  function recordCall(id, label) {
    var held = procedureHold(id);
    if (held) {
      document.getElementById("inspect-note").textContent = held;
      return;
    }
    state.calls[id] = label;
    if (mode === "practice") {
      var correct = (label === "Ready") === stationReady(id);
      var actions = document.getElementById("inspect-actions");
      if (!correct) {
        delete state.calls[id];
        document.getElementById("inspect-note").textContent = missCoach(id);
        actions.querySelectorAll(".call").forEach(function (btn) {
          btn.classList.toggle("miss", btn.textContent === label);
        });
        return;
      }
      document.getElementById("inspect-note").textContent = stationReady(id)
        ? "That call matches the close-up. This station meets the standard."
        : "That hold matches the close-up. This station does not meet the standard.";
      syncPracticeStep();
      actions.innerHTML = "";
      var back = document.createElement("button");
      back.type = "button";
      back.className = "btn primary";
      back.textContent = "Back to the bar";
      back.addEventListener("click", closeInspect);
      actions.appendChild(back);
      back.focus();
      return;
    }
    closeInspect();
  }

  function closeInspect() {
    openId = null;
    document.getElementById("inspect").hidden = true;
    document.getElementById("work").hidden = false;
    paintWork();
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function findingText(station) {
    var ready = stationReady(station.id);
    var text = "You called " + state.calls[station.id] + ". The station was " + (ready ? "ready" : "not ready") + ". " + standards[station.id];
    if (station.id === "gauge" && !state.purged) text += " The group was not flushed, so brew pressure was never tested.";
    if (station.id === "group" && !state.purged) text += " The group was not purged.";
    if (station.id === "wand" && !state.steamed) text += " The wand was not purged.";
    if (station.id === "power" && !state.heated) text += " Heat-up was not finished.";
    return text;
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
    document.getElementById("inspect").hidden = true;
    document.getElementById("result").hidden = false;
    document.getElementById("result-kicker").textContent = mode === "practice" ? "Practice debrief" : "Assessment result";
    document.getElementById("result-title").textContent = callCorrect
      ? (barReady ? "The bar can open." : "You held the bar. That was the right call.")
      : (barReady ? "The bar was ready. The hold was a false alarm." : "The bar was not ready. Opening it would have served a fault.");
    document.getElementById("result-lede").textContent = "Score " + score + ". A missed fault costs more than a cautious hold, because opening on a bad station is the error that reaches the guest.";
    document.getElementById("score").innerHTML =
      "<span>Missed faults: " + misses.length + "</span>" +
      "<span>False alarms: " + falseAlarms.length + "</span>" +
      "<span>Opening call: " + openCall + "</span>";
    var findings = document.getElementById("findings");
    findings.innerHTML = "";
    stations.forEach(function (station) {
      var li = document.createElement("li");
      var media = document.createElement("div");
      media.className = "finding-media";
      var img = document.createElement("img");
      img.src = imageFor(station.id);
      img.alt = "";
      media.appendChild(img);
      var copy = document.createElement("div");
      var strong = document.createElement("strong");
      strong.textContent = station.name;
      copy.appendChild(strong);
      copy.appendChild(document.createTextNode(" " + findingText(station)));
      li.appendChild(media);
      li.appendChild(copy);
      findings.appendChild(li);
    });
    document.getElementById("result-title").focus();
  }

  function start(nextMode) {
    reset(nextMode);
    document.getElementById("intro").hidden = true;
    document.getElementById("result").hidden = true;
    document.getElementById("inspect").hidden = true;
    document.getElementById("work").hidden = false;
    document.getElementById("final-choices").hidden = true;
    paintWork();
    document.getElementById("step-title").focus();
  }

  document.getElementById("start-practice").addEventListener("click", function () { start("practice"); });
  document.getElementById("start-assess").addEventListener("click", function () { start("assess"); });
  document.getElementById("again").addEventListener("click", function () {
    document.getElementById("result").hidden = true;
    document.getElementById("intro").hidden = false;
    document.getElementById("start-practice").focus();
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
    document.getElementById("call-open").focus();
  });
  document.getElementById("call-open").addEventListener("click", function () { showResult("Open"); });
  document.getElementById("call-hold").addEventListener("click", function () { showResult("Hold"); });
  function openAbout() {
    var dlg = document.getElementById("about");
    dlg.showModal();
    dlg.scrollTop = 0;
    document.getElementById("about-title").focus();
  }
  document.getElementById("open-about").addEventListener("click", openAbout);
  document.getElementById("open-about-2").addEventListener("click", openAbout);
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (document.getElementById("about").open) return;
    if (!document.getElementById("inspect").hidden) {
      event.preventDefault();
      closeInspect();
    }
  });
})();

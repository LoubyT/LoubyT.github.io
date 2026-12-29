(function () {
  var stations = [
    { id: "power", name: "Power", n: "1" },
    { id: "gauge", name: "Gauges", n: "2" },
    { id: "group", name: "Group head", n: "3" },
    { id: "wand", name: "Steam wand", n: "4" },
    { id: "tray", name: "Drip tray", n: "5" },
    { id: "grinder", name: "Grinder", n: "6" }
  ];

  var art = [
    "art/bar-cold.webp", "art/bar-heating.webp", "art/bar-heated.webp", "art/bar-boiler-low.webp",
    "art/bar-ready.webp", "art/bar-boiler-low-flush.webp", "art/bar-brew-low.webp", "art/bar-both-low.webp",
    "art/gauge-cold.webp", "art/gauge-heating.webp", "art/gauge-heated.webp", "art/gauge-boiler-low.webp",
    "art/gauge-ready.webp", "art/gauge-boiler-low-flush.webp", "art/gauge-brew-low.webp", "art/gauge-both-low.webp",
    "art/power-off.webp", "art/power-warming.webp", "art/power-ready.webp",
    "art/group-unpurged.webp", "art/group-clean.webp", "art/group-dirty.webp",
    "art/wand-unpurged.webp", "art/wand-clean.webp", "art/wand-dirty.webp",
    "art/tray-clean.webp", "art/tray-dirty.webp",
    "art/grinder-clean.webp", "art/grinder-spill.webp",
    "art/overlay-tray.webp", "art/overlay-beans.webp"
  ];

  var state;
  var mode = "practice";
  var openId = null;
  var heatTimer = null;
  var lastFocus = null;
  var imageToken = 0;

  function preload() {
    art.forEach(function (src) {
      var img = new Image();
      img.src = src;
    });
  }

  function freshFaults(randomize) {
    if (!randomize) {
      return { boiler: true, brew: false, group: true, wand: false, tray: true, grinder: false };
    }
    var keys = ["boiler", "brew", "group", "wand", "tray", "grinder"];
    var faults = { boiler: false, brew: false, group: false, wand: false, tray: false, grinder: false };
    if (Math.random() < 0.16) return faults;
    var count = Math.random() < 0.4 ? 1 : Math.random() < 0.75 ? 2 : 3;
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
      calls: {},
      records: {},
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

  function powerSrc() {
    if (!state.powered) return "art/power-off.webp";
    if (!state.heated) return "art/power-warming.webp";
    return "art/power-ready.webp";
  }

  function imageFor(id) {
    if (id === "power") return powerSrc();
    if (id === "gauge") return "art/gauge-" + gaugeState() + ".webp";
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

  function barReady() {
    return stations.every(function (station) { return stationReady(station.id); });
  }

  function skippedOperations() {
    var skipped = [];
    if (!state.powered || !state.heated) skipped.push("Heat-up was not finished.");
    if (!state.purged) skipped.push("The group was not flushed, so brew pressure and the group were not fully checked.");
    if (!state.steamed) skipped.push("The wand was not purged.");
    return skipped;
  }

  function machineStateText() {
    if (!state.powered) return "The machine is cold. Both needles sit at 0.";
    if (state.heating) return "Heat-up is underway. The boiler needle is rising. Brew stays at 0 until a flush.";
    if (!state.heated) return "Power is on. Wait for heat before you read the gauges.";
    if (!state.purged) return "Heat is up. Read the boiler dial. Brew stays at 0 until the group is flushed.";
    return "The group has been flushed. Read both dials against the green bands.";
  }

  function powerDockState() {
    if (!state.powered) return "Machine is off";
    if (state.heating) return "Heating";
    if (!state.heated) return "Power is on";
    return "Heat is up";
  }

  function practiceGuide() {
    var checked = stations.filter(function (s) { return state.calls[s.id]; }).length;
    if (checked === 6) return "All six stations are called. Make the opening call from those calls.";
    var current = stations[state.practiceStep];
    if (current.id === "power") {
      if (!state.powered) return "Open the power panel. Switch the machine on, then wait for heat.";
      if (state.heating) return "Heat-up is underway. Wait until HEAT goes dark and READY lights.";
      if (!state.heated) return "Power is on. Wait for heat, then call the panel from the lamps.";
      return "HEAT is dark and READY is lit. Call the power panel.";
    }
    if (current.id === "gauge") {
      if (!state.heated) return "Finish heat-up before you call the gauges.";
      if (!state.purged) return "Read the boiler dial. Then purge the group and read the brew dial.";
      return "Read both dials against the green bands, then call the gauges.";
    }
    if (current.id === "group") {
      if (!state.purged) return "Purge the group, then look at the gasket and the rim.";
      return "Look at the gasket and the rim, then call the group.";
    }
    if (current.id === "wand") {
      if (!state.heated) return "Heat the machine before you purge the wand.";
      if (!state.steamed) return "Purge the wand, then look at the steel and the tip.";
      return "Look at the steel and the tip, then call the wand.";
    }
    if (current.id === "tray") return "Look at the grate, then call the tray from what you see.";
    return "Look at the hopper and the counter, then call the station from what you see.";
  }

  function stepTitle() {
    var checked = stations.filter(function (s) { return state.calls[s.id]; }).length;
    if (mode === "assess") return "Call each station";
    if (checked === 6) return "Opening call";
    var current = stations[state.practiceStep];
    return "Step " + (state.practiceStep + 1) + " of 6 · " + current.name;
  }

  function setHeatProgress(running) {
    ["heat-track", "inspect-heat"].forEach(function (id) {
      var track = document.getElementById(id);
      if (!track) return;
      track.hidden = !running && !state.heated;
      track.classList.toggle("is-running", !!running || !!state.heated);
      if (state.heated) track.hidden = true;
    });
  }

  function paintWork() {
    document.getElementById("mode-label").textContent = mode === "practice" ? "Guided practice" : "Assessment";
    document.getElementById("step-title").textContent = stepTitle();
    var checked = stations.filter(function (s) { return state.calls[s.id]; }).length;
    document.getElementById("progress").textContent = checked + " of 6 called";
    document.getElementById("final-call").disabled = checked < 6;
    var guide = document.getElementById("guide");
    if (mode === "practice") guide.textContent = practiceGuide();
    else guide.textContent = "Call each station from the close-up. Heat, a group flush, and a wand purge are still required before those stations can be ready.";
    document.getElementById("machine-state").textContent = machineStateText();
    document.getElementById("room-photo").src = roomSrc();
    var trayFault = state.faults.tray && !state.trayEmptied;
    var beanFault = state.faults.grinder && !state.counterCleared;
    document.getElementById("overlay-tray").hidden = !trayFault;
    document.getElementById("overlay-beans").hidden = !beanFault;
    var roomAlt = "Espresso bar with a grinder, a group head, steam wands, drip tray, and brew and boiler gauges.";
    if (trayFault) roomAlt += " Old coffee is covering the drip tray grate.";
    if (beanFault) roomAlt += " Beans are spilled on the counter by the grinder.";
    roomAlt += " Choose a station to inspect.";
    document.getElementById("room-photo").alt = roomAlt;
    var stage = document.querySelector(".bar-stage");
    stage.classList.toggle("is-heating", !!state.heating);
    stage.classList.toggle("is-hot", !!state.heated);
    document.getElementById("power-dock-img").src = powerSrc();
    document.getElementById("power-dock-state").textContent = powerDockState();
    var dock = document.getElementById("power-dock");
    dock.classList.toggle("done", !!state.calls.power);
    dock.classList.toggle("now", mode === "practice" && stations[state.practiceStep] && stations[state.practiceStep].id === "power" && checked < 6);

    var list = document.getElementById("station-list");
    var chips = document.getElementById("station-chips");
    list.innerHTML = "";
    chips.innerHTML = "";
    stations.forEach(function (station, index) {
      var call = state.calls[station.id];
      var row = document.createElement("button");
      row.type = "button";
      row.className = "station-row";
      row.innerHTML = "<span>" + station.n + " · " + station.name + "</span><span>" + (call || "Not called") + "</span>";
      row.addEventListener("click", function () { openStation(station.id); });
      if (call) row.classList.add("done");
      if (mode === "practice" && index === state.practiceStep && checked < 6) row.classList.add("now");
      list.appendChild(row);

      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.innerHTML = "<span>" + station.n + " · " + ({ power: "Power", gauge: "Gauges", group: "Group", wand: "Wand", tray: "Tray", grinder: "Grinder" })[station.id] + "</span>" +
        (call ? "<small>" + call + "</small>" : "<small>Not called</small>");
      chip.setAttribute("aria-label", station.name + (call ? ", " + call : ", not called"));
      chip.addEventListener("click", function () { openStation(station.id); });
      if (call) chip.classList.add("done");
      if (mode === "practice" && index === state.practiceStep && checked < 6) chip.classList.add("now");
      chips.appendChild(chip);
    });

    document.querySelectorAll(".hot").forEach(function (hot) {
      hot.classList.toggle("done", !!state.calls[hot.dataset.station]);
      hot.classList.toggle("now", mode === "practice" && stations[state.practiceStep] && hot.dataset.station === stations[state.practiceStep].id && checked < 6);
    });
    setHeatProgress(!!state.heating);
  }

  function inspectStandard(id) {
    if (id === "power") return "Standard: power on, then wait for heat. Ready means POWER and READY are lit, and HEAT is dark. Call this station from the lamps in the close-up.";
    if (id === "gauge") return "Standard: after heat-up, the boiler dial sits in the green band, 1.0 to 1.5 bar. During the flush, brew sits in 8 to 10 bar. At rest, brew sits at 0. Call this station from both needles.";
    if (id === "group") return "Standard: purge the group first. The gasket and rim are then free of packed coffee oils and grounds. Call this station from the close-up, not from habit.";
    if (id === "wand") return "Standard: purge the wand first. The steel is then free of milk film, drips, and dried milk. Call this station from the steel and the tip.";
    if (id === "tray") return "Standard: the drip tray grate is visible. Empty the tray if old coffee covers it. Call this station from the grate.";
    return "Standard: beans stay in the hopper. Clear the counter if beans have spilled. Call this station from the hopper and the counter.";
  }

  function inspectNote(id) {
    if (mode === "assess") {
      if (id === "power") return "Look at the switch and the lamps, then call the panel.";
      if (id === "gauge") {
        if (!state.heated) return "The dials are not ready to read until heat-up is finished.";
        if (!state.purged) return "Read the boiler dial. Brew pressure is read during a group flush.";
        return "Read both dials against the green bands, then call the station.";
      }
      if (id === "group") {
        if (!state.purged) return "The group has not been purged yet. Look at the group, then call the station.";
        return "Look at the gasket and the rim, then call the station.";
      }
      if (id === "wand") {
        if (!state.steamed) return "The wand has not been purged yet. Look at the steel and the tip.";
        return "Look at the steel and the tip, then call the station.";
      }
      if (id === "tray") return "Look at the grate, then call the station.";
      return "Look at the hopper and the counter, then call the station.";
    }
    if (id === "power") {
      if (!state.powered) return "The switch is off. POWER, HEAT, and READY are dark.";
      if (state.heating) return "POWER and HEAT are lit. Wait until HEAT goes dark and READY lights.";
      if (!state.heated) return "Power is on. Wait for heat before you call this panel.";
      return "POWER and READY are lit. HEAT is dark.";
    }
    if (id === "gauge") {
      if (!state.powered || (!state.heating && !state.heated)) return "Both needles sit at 0. The machine is cold.";
      if (state.heating) return "The boiler needle is rising. Brew stays at 0 until the machine has heated and the group is flushed.";
      if (!state.purged) return "Read the boiler dial now. Brew stays at 0 until you purge the group.";
      return "Read both dials against the green bands, then call the station.";
    }
    if (id === "group") {
      if (!state.purged) return "The portafilter is still locked and the group has not been purged.";
      return "Look at the gasket and the rim, then call the station.";
    }
    if (id === "wand") {
      if (!state.steamed) return "The wand has not been purged yet. Look at the steel and the tip.";
      return "Look at the steel and the tip, then call the station.";
    }
    if (id === "tray") return "Look at the grate, then call the station.";
    return "Look at the hopper and the counter, then call the station.";
  }

  function showInspectImage(src, alt) {
    var img = document.getElementById("inspect-img");
    var token = ++imageToken;
    img.alt = alt;
    if (img.getAttribute("src") === src && img.complete) {
      img.style.opacity = "1";
      return;
    }
    img.style.opacity = "0";
    img.onload = function () {
      if (token !== imageToken) return;
      img.style.opacity = "1";
    };
    img.src = src;
    if (img.complete) img.style.opacity = "1";
  }

  function inspectActionsFor(id) {
    var actions = [];
    if (id === "power" || id === "gauge") {
      actions.push({ id: "power", label: state.powered ? "Power is on" : "Power on", done: state.powered });
      actions.push({ id: "heat", label: state.heated ? "Heat is up" : state.heating ? "Heating…" : "Wait for heat", done: state.heated || state.heating });
    }
    if (id === "gauge" || id === "group") {
      actions.push({ id: "purge", label: state.purged ? "Group purged" : "Purge the group", done: state.purged });
    }
    if (id === "wand") actions.push({ id: "steam", label: state.steamed ? "Wand purged" : "Purge the wand", done: state.steamed });
    if (id === "tray") actions.push({ id: "tray", label: state.trayEmptied ? "Tray emptied" : "Empty the tray", done: state.trayEmptied });
    if (id === "grinder") actions.push({ id: "clear", label: state.counterCleared ? "Counter cleared" : "Clear the counter", done: state.counterCleared });
    return actions;
  }

  function openStation(id, keepZoom) {
    if (!openId) lastFocus = document.activeElement;
    openId = id;
    var station = stations.filter(function (s) { return s.id === id; })[0];
    document.getElementById("work").hidden = true;
    document.getElementById("inspect").hidden = false;
    document.getElementById("inspect-title").textContent = station.n + " · " + station.name;
    if (!keepZoom) {
      document.getElementById("zoom").value = "1";
    }
    showInspectImage(imageFor(id), station.name + " close-up");
    document.getElementById("inspect-img").style.transform = "scale(" + document.getElementById("zoom").value + ")";
    setInspectNote(inspectNote(id));
    document.getElementById("inspect-standard-text").textContent = inspectStandard(id);
    setHeatProgress(!!state.heating);
    var actions = document.getElementById("inspect-actions");
    actions.innerHTML = "";
    inspectActionsFor(id).forEach(function (item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn" + (item.done ? " on" : "");
      btn.textContent = item.label;
      btn.addEventListener("click", function () { operate(item.id); });
      actions.appendChild(btn);
    });
    var locked = mode === "assess" && !!state.records[id];
    ["Ready", "Not ready"].forEach(function (label) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn call";
      btn.textContent = label;
      btn.disabled = locked;
      btn.setAttribute("aria-pressed", state.calls[id] === label ? "true" : "false");
      btn.addEventListener("click", function () { recordCall(id, label); });
      actions.appendChild(btn);
    });
    if (locked) {
      setInspectNote("Recorded call: " + state.records[id].label + ". Assessment keeps the first call.");
    }
    if (!keepZoom) document.getElementById("close-inspect").focus();
  }

  function refreshOpen() {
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

  function setInspectNote(text) {
    document.getElementById("inspect-note").textContent = text;
    var status = document.getElementById("inspect-status");
    if (status) status.textContent = text;
  }

  function setNote(text) {
    if (openId) setInspectNote(text);
    else document.getElementById("guide").textContent = text;
  }

  function operate(kind) {
    if (kind === "power") {
      if (state.powered) return;
      state.powered = true;
      if (mode === "practice") clearCalls(["power"]);
    }
    if (kind === "heat") {
      if (!state.powered) {
        setNote("Power the machine before you wait for heat.");
        return;
      }
      if (state.heated || state.heating) return;
      state.heating = true;
      if (mode === "practice") clearCalls(["power", "gauge"]);
      refreshOpen();
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      heatTimer = window.setTimeout(function () {
        heatTimer = null;
        state.heating = false;
        state.heated = true;
        refreshOpen();
        if (openId === "gauge" || openId === "power") setNote(inspectNote(openId));
      }, reduce ? 200 : 1600);
      return;
    }
    if (kind === "purge") {
      if (!state.heated) {
        setNote("Heat the machine before a group purge.");
        return;
      }
      if (state.purged) return;
      state.purged = true;
      if (mode === "practice") clearCalls(["group", "gauge"]);
    }
    if (kind === "steam") {
      if (!state.heated) {
        setNote("Heat the machine before a wand purge.");
        return;
      }
      if (state.steamed) return;
      state.steamed = true;
      if (mode === "practice") clearCalls(["wand"]);
    }
    if (kind === "tray") {
      if (state.trayEmptied) return;
      state.trayEmptied = true;
      if (mode === "practice") clearCalls(["tray"]);
    }
    if (kind === "clear") {
      if (state.counterCleared) return;
      state.counterCleared = true;
      if (mode === "practice") clearCalls(["grinder"]);
    }
    refreshOpen();
    if (!openId) paintWork();
  }

  function procedureHold(id) {
    if (mode !== "practice") return "";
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

  function gaugeEvidence() {
    if (!state.heated) return "The machine had not finished heating, so the dials were not ready to read.";
    if (!state.purged) {
      return state.faults.boiler
        ? "The boiler needle sat near 0.4 bar, below the 1.0 to 1.5 band. Brew was still at 0 because the group had not been flushed."
        : "The boiler needle was in the 1.0 to 1.5 band. Brew was still at 0 because the group had not been flushed.";
    }
    if (state.faults.boiler && state.faults.brew) return "After the flush, the boiler needle sat near 0.4 bar and the brew needle sat near 4 bar. Both were outside the green bands.";
    if (state.faults.boiler) return "After the flush, the brew needle sat near 9 bar. The boiler needle sat near 0.4 bar, below the 1.0 to 1.5 band.";
    if (state.faults.brew) return "After the flush, the boiler needle was in band. The brew needle sat near 4 bar, below the 8 to 10 band.";
    return "After the flush, the boiler needle sat near 1.2 bar and the brew needle sat near 9 bar. Both were in the green bands.";
  }

  function stationEvidence(id) {
    if (id === "power") {
      if (!state.powered) return "The machine was still off.";
      if (!state.heated) return "Heat-up was not finished. READY was not lit.";
      return "POWER and READY were lit, and HEAT was dark.";
    }
    if (id === "gauge") return gaugeEvidence();
    if (id === "group") {
      if (!state.purged) return "The group had not been purged.";
      if (state.faults.group) return "Coffee oils and grounds were still packed on the gasket or rim.";
      return "The gasket and rim were clear after the purge.";
    }
    if (id === "wand") {
      if (!state.steamed) return "The wand had not been purged.";
      if (state.faults.wand) return "Dried milk was still on the wand.";
      return "The steel was clear after the purge.";
    }
    if (id === "tray") {
      if (state.faults.tray && !state.trayEmptied) return "Old coffee was covering the grate.";
      return "The grate was visible.";
    }
    if (state.faults.grinder && !state.counterCleared) return "Beans were on the counter around the grinder.";
    return "The hopper held the beans, and the counter was clear.";
  }

  function incompleteCheck(id) {
    if (id === "power" && !(state.powered && state.heated)) return "Heat-up was not finished.";
    if (id === "gauge" && !state.heated) return "The gauges were called before heat-up.";
    if (id === "gauge" && !state.purged) return "The gauges were called before the group flush.";
    if (id === "group" && !state.purged) return "The group was called before the purge.";
    if (id === "wand" && !state.steamed) return "The wand was called before the purge.";
    return "";
  }

  function missCoach(id) {
    if (id === "power") return "Look again at the lamps. Ready means POWER and READY are lit, and HEAT is dark.";
    if (id === "gauge") return gaugeEvidence() + " Read both needles against the green bands.";
    if (id === "group") {
      if (state.faults.group) return "Coffee oils and grounds are still on the gasket or rim. That group is not ready.";
      return "The gasket and rim are clear after the purge. That group is ready.";
    }
    if (id === "wand") {
      if (state.faults.wand) return "Dried milk is still on the wand. That wand is not ready.";
      return "The steel is clear after the purge. That wand is ready.";
    }
    if (id === "tray") {
      if (state.faults.tray && !state.trayEmptied) return "Old coffee is covering the grate. That tray is not ready.";
      return "The grate is visible. That tray is ready.";
    }
    if (state.faults.grinder && !state.counterCleared) return "Beans are on the counter. That station is not ready.";
    return "The hopper is holding the beans, and the counter is clear. That station is ready.";
  }

  function recordCall(id, label) {
    if (mode === "assess" && state.records[id]) {
      setInspectNote("This station is already called. Assessment records the first call.");
      return;
    }
    var held = procedureHold(id);
    if (held) {
      setInspectNote(held);
      return;
    }
    state.calls[id] = label;
    if (mode === "practice") {
      var correct = (label === "Ready") === stationReady(id);
      var actions = document.getElementById("inspect-actions");
      if (!correct) {
        delete state.calls[id];
        setInspectNote(missCoach(id));
        actions.querySelectorAll(".call").forEach(function (btn) {
          btn.classList.toggle("miss", btn.textContent === label);
        });
        return;
      }
      setInspectNote(stationReady(id)
        ? "Ready. The close-up meets the standard."
        : "Hold. The close-up does not meet the standard.");
      syncPracticeStep();
      actions.innerHTML = "";
      var back = document.createElement("button");
      back.type = "button";
      back.className = "btn primary";
      back.textContent = stations.every(function (s) { return state.calls[s.id]; })
        ? "Back to the opening call"
        : "Next station";
      back.addEventListener("click", closeInspect);
      actions.appendChild(back);
      back.focus();
      return;
    }
    state.records[id] = {
      label: label,
      ready: stationReady(id),
      evidence: stationEvidence(id),
      incomplete: incompleteCheck(id),
      src: imageFor(id)
    };
    closeInspect();
  }

  function closeInspect() {
    openId = null;
    document.getElementById("inspect").hidden = true;
    document.getElementById("work").hidden = false;
    paintWork();
    if (mode === "practice") {
      var phone = window.matchMedia("(max-width: 860px)").matches;
      var next = document.querySelector(phone ? ".chip.now" : ".station-row.now, .power-dock.now");
      if (next) next.focus();
      else document.getElementById("final-call").focus();
    } else if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus();
    }
  }

  function callRecord(station) {
    if (mode === "assess" && state.records[station.id]) return state.records[station.id];
    return {
      label: state.calls[station.id],
      ready: stationReady(station.id),
      evidence: stationEvidence(station.id),
      incomplete: incompleteCheck(station.id)
    };
  }

  function findingText(station) {
    var record = callRecord(station);
    var matched = (record.label === "Ready") === record.ready;
    var lead = matched
      ? "You called " + record.label + ". That matched the station at the time of the call."
      : "You called " + record.label + ". The station was " + (record.ready ? "ready" : "not ready") + ".";
    var extra = record.incomplete ? " " + record.incomplete : "";
    return lead + " " + record.evidence + extra;
  }

  function competencyCard(title, pass, detail) {
    var article = document.createElement("article");
    article.className = "comp " + (pass ? "pass" : "hold");
    var strong = document.createElement("strong");
    strong.textContent = title + " · " + (pass ? "Pass" : "Needs practice");
    var p = document.createElement("p");
    p.textContent = detail;
    article.appendChild(strong);
    article.appendChild(p);
    return article;
  }

  function showResult(openCall) {
    var misses = [];
    var falseAlarms = [];
    var incomplete = [];
    stations.forEach(function (station) {
      var record = callRecord(station);
      var saidReady = record.label === "Ready";
      if (record.ready && !saidReady) falseAlarms.push(station);
      if (!record.ready && saidReady && record.incomplete) incomplete.push(station);
      else if (!record.ready && saidReady) misses.push(station);
    });
    var skipped = skippedOperations();
    var ready = barReady();
    var callCorrect = (openCall === "Open") === ready;
    var operationPass = skipped.length === 0;
    var judgmentPass = misses.length === 0 && falseAlarms.length === 0 && incomplete.length === 0;
    var openingPass = callCorrect;
    var competent = operationPass && misses.length === 0 && incomplete.length === 0 && openingPass;

    document.getElementById("work").hidden = true;
    document.getElementById("inspect").hidden = true;
    document.getElementById("result").hidden = false;
    document.getElementById("result-kicker").textContent = mode === "practice" ? "Practice debrief" : "Assessment result";

    if (mode === "practice") {
      document.getElementById("result-title").textContent = callCorrect
        ? (ready ? "The bar can open." : "You held the bar. That was the right call.")
        : (ready ? "The bar was ready. The hold was a false alarm." : "The bar was not ready.");
      document.getElementById("result-lede").textContent = "Practice used one teaching bar: low boiler pressure, a dirty group, and a flooded tray. The coach let you retry a miss, so this debrief records the calls you finished with.";
    } else if (competent && falseAlarms.length === 0) {
      document.getElementById("result-title").textContent = "Competent on this bar.";
      document.getElementById("result-lede").textContent = callCorrect
        ? (ready ? "The stations met the standard, and the opening call matched the bar." : "A station failed the standard, and the hold kept that fault off the bar.")
        : "";
    } else if (competent) {
      document.getElementById("result-title").textContent = "The opening call was sound. One station call was cautious.";
      document.getElementById("result-lede").textContent = "No fault was released. A hold on a ready station is safer than a miss, and it still slows the open.";
    } else {
      document.getElementById("result-title").textContent = "Not yet competent on this bar.";
      document.getElementById("result-lede").textContent = misses.length
        ? "A station that failed the standard was called ready. That is the error that reaches the guest."
        : (incomplete.length
          ? "A station was called ready before the required check. The bar was not fully inspected."
          : (!openingPass
            ? (ready ? "The bar was ready, and the hold was a false alarm." : "The bar was not ready. Opening it would have served a fault.")
            : "A required operation was skipped, so the bar was not fully checked."));
    }

    var competencies = document.getElementById("competencies");
    competencies.innerHTML = "";
    competencies.appendChild(competencyCard(
      "Equipment operation",
      operationPass,
      operationPass
        ? "Heat-up, the group flush, and the wand purge were completed."
        : skipped.join(" ")
    ));
    competencies.appendChild(competencyCard(
      "Station judgment",
      judgmentPass,
      judgmentPass
        ? "Each station call matched what the close-up showed."
        : (incomplete.length ? (incomplete.length === 1 ? "One station was called before the required check. " : incomplete.length + " stations were called before the required check. ") : "") +
          (misses.length ? (misses.length === 1 ? "One fault was missed. " : misses.length + " faults were missed. ") : "") +
          (falseAlarms.length ? (falseAlarms.length === 1 ? "One ready station was held. " : falseAlarms.length + " ready stations were held.") : "")
    ));
    competencies.appendChild(competencyCard(
      "Opening decision",
      openingPass,
      openingPass
        ? (ready ? "You opened a bar that met the standard." : "You held a bar that did not meet the standard.")
        : (ready ? "The bar met the standard. The hold was a false alarm." : "The bar did not meet the standard. Opening it would have served a fault.")
    ));

    document.getElementById("score").innerHTML =
      "<span>Missed faults: " + misses.length + "</span>" +
      "<span>Early ready calls: " + incomplete.length + "</span>" +
      "<span>False alarms: " + falseAlarms.length + "</span>" +
      "<span>Opening call: " + openCall + "</span>";

    var next = "";
    if (!operationPass) next = "Next: finish heat-up, the group flush, and the wand purge before you call those stations.";
    else if (incomplete.length) next = "Next: call a station only after the close-up shows the required check.";
    else if (misses.length) {
      var missLabel = { Power: "power panel", Gauges: "gauges", "Group head": "group head", "Steam wand": "steam wand", "Drip tray": "drip tray", Grinder: "grinder" }[misses[0].name] || misses[0].name.toLowerCase();
      next = "Next: look at the " + missLabel + " again and call that station from the close-up.";
    }
    else if (!openingPass) next = "Next: make the opening call from the six station calls.";
    else if (falseAlarms.length) next = "Next: if the close-up meets the standard, call the station ready.";
    else if (mode === "practice") next = "This teaching bar is complete. Assessment changes the faults and scores the first call.";
    else next = "The calls matched this bar. Another assessment will change the faults.";
    document.getElementById("next-practice").textContent = next;

    var signoff = document.getElementById("signoff");
    if (mode === "practice") {
      signoff.innerHTML = "<strong>Practice note for the coach</strong><p>This teaching bar is for learning the standard. Use assessment when you need a sign-off a manager can act on.</p>";
    } else if (competent && falseAlarms.length === 0) {
      signoff.innerHTML = "<strong>Sign-off: ready to open this bar without a coach</strong><p>Equipment operation, station judgment, and the opening decision all passed. The next check is another assessment with different faults, then a coached live open.</p>";
    } else if (competent) {
      signoff.innerHTML = "<strong>Sign-off: opening call accepted, with one cautious hold</strong><p>No fault was released. Before a solo open, replay the held station and confirm the close-up met the standard.</p>";
    } else {
      var hold = "Keep this opener on coached practice. Do not schedule a solo open from this run.";
      if (misses.length) hold = "Do not sign this opener off. A failed station was called ready. The next observed open should start with that close-up.";
      else if (incomplete.length) hold = "Do not sign this opener off. A station was called ready before the required check. The next practice should finish the operation before the call.";
      else if (!operationPass) hold = "Do not sign this opener off. A required operation was skipped. The next practice should finish heat-up, the group flush, and the wand purge before those stations are called.";
      else if (!openingPass) hold = "Do not sign this opener off. The station calls and the opening call did not agree. The next practice should make the opening call from the six station calls.";
      signoff.innerHTML = "<strong>Sign-off: not ready to open alone</strong><p>" + hold + "</p>";
    }

    var findings = document.getElementById("findings");
    findings.innerHTML = "";
    stations.forEach(function (station) {
      var li = document.createElement("li");
      var media = document.createElement("div");
      media.className = "finding-media";
      var img = document.createElement("img");
      img.src = (mode === "assess" && state.records[station.id] && state.records[station.id].src) || imageFor(station.id);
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

  function showIntro() {
    document.getElementById("result").hidden = true;
    document.getElementById("work").hidden = true;
    document.getElementById("inspect").hidden = true;
    document.getElementById("intro").hidden = false;
    document.getElementById("start-practice").focus();
  }

  document.getElementById("start-practice").addEventListener("click", function () { start("practice"); });
  document.getElementById("start-assess").addEventListener("click", function () { start("assess"); });
  document.getElementById("again").addEventListener("click", function () { start(mode); });
  document.getElementById("change-mode").addEventListener("click", showIntro);
  document.querySelectorAll(".hot").forEach(function (hot) {
    hot.addEventListener("click", function () { openStation(hot.dataset.station); });
  });
  document.getElementById("close-inspect").addEventListener("click", closeInspect);
  document.getElementById("zoom").addEventListener("input", function () {
    document.getElementById("inspect-img").style.transform = "scale(" + this.value + ")";
  });
  document.getElementById("power-dock").addEventListener("click", function () { openStation("power"); });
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
    if (document.getElementById("about").open) return;
    if (event.key === "Escape" && !document.getElementById("inspect").hidden) {
      event.preventDefault();
      closeInspect();
      return;
    }
    if (document.getElementById("work").hidden) return;
    if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) return;
    var num = Number(event.key);
    if (num >= 1 && num <= 6) {
      event.preventDefault();
      openStation(stations[num - 1].id);
    }
  });

  preload();
})();

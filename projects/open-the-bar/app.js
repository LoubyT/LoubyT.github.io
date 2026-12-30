(function () {
  var stations = [
    { id: "power", name: "Power", n: "1" },
    { id: "gauge", name: "Gauges", n: "2" },
    { id: "group", name: "Group head", n: "3" },
    { id: "wand", name: "Steam wand", n: "4" },
    { id: "tray", name: "Drip tray", n: "5" },
    { id: "grinder", name: "Grinder", n: "6" }
  ];

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var soundOn = false;
  var audioCtx = null;
  var state;
  var mode = "practice";
  var leanId = null;
  var lastFocus = null;
  var raf = 0;
  var lastTs = 0;
  var holdKind = null;
  var holdMs = 0;
  var particles = [];
  var clockMin = 5 * 60 + 52;
  var pendingOpen = null;

  function $(id) { return document.getElementById(id); }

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
    leanId = null;
    holdKind = null;
    holdMs = 0;
    particles = [];
    clockMin = 5 * 60 + 52;
    pendingOpen = null;
    state = {
      powered: false,
      heating: false,
      heated: false,
      heatT: 0,
      purged: false,
      flushing: false,
      lastBrew: 0,
      steamed: false,
      steaming: false,
      trayPulled: false,
      trayEmptied: false,
      counterCleared: false,
      sweep: 0,
      boilerBar: 0,
      brewBar: 0,
      boilerTarget: 0,
      brewTarget: 0,
      faults: freshFaults(nextMode === "assess"),
      calls: {},
      records: {},
      looked: {}
    };
  }

  function boilerReadyValue() {
    return state.faults.boiler ? 0.4 : 1.2;
  }

  function brewFlushValue() {
    return state.faults.brew ? 4 : 9;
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

  function calledCount() {
    return stations.filter(function (s) { return state.calls[s.id]; }).length;
  }

  function skippedOperations() {
    var skipped = [];
    if (!state.powered || !state.heated) skipped.push("Heat-up was not finished.");
    if (!state.purged) skipped.push("The group was not flushed, so brew pressure and the group were not fully checked.");
    if (!state.steamed) skipped.push("The wand was not purged.");
    return skipped;
  }

  function powerSrc() {
    if (!state.powered) return "art/power-off.webp";
    if (!state.heated) return "art/power-warming.webp";
    return "art/power-ready.webp";
  }

  function imageFor(id) {
    if (id === "power") return powerSrc();
    if (id === "gauge") {
      if (!state.powered || (!state.heating && !state.heated)) return "art/gauge-cold.webp";
      if (state.heating) return "art/gauge-heating.webp";
      if (!state.purged) return state.faults.boiler ? "art/gauge-boiler-low.webp" : "art/gauge-heated.webp";
      if (state.faults.boiler && state.faults.brew) return "art/gauge-both-low.webp";
      if (state.faults.boiler) return "art/gauge-boiler-low-flush.webp";
      if (state.faults.brew) return "art/gauge-brew-low.webp";
      return "art/gauge-ready.webp";
    }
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
    return "art/bar-cold.webp";
  }

  function gaugeSvg(kind, value) {
    var max = kind === "brew" ? 16 : 3;
    var angle = -135 + (Math.max(0, Math.min(max, value)) / max) * 270;
    var label = kind === "brew" ? "BREW" : "BOILER";
    var ticks = kind === "brew"
      ? [[0, "0"], [8, "8"], [10, "10"], [16, "16"]]
      : [[0, "0"], [1, "1"], [1.5, "1.5"], [3, "3"]];
    var bandStart = kind === "brew" ? 8 : 1;
    var bandEnd = kind === "brew" ? 10 : 1.5;
    function polar(v, r) {
      var a = (-135 + (v / max) * 270) * Math.PI / 180;
      return [60 + Math.sin(a) * r, 60 - Math.cos(a) * r];
    }
    var b1 = polar(bandStart, 46);
    var b2 = polar(bandEnd, 46);
    var large = ((bandEnd - bandStart) / max) * 270 > 180 ? 1 : 0;
    var tickMarks = ticks.map(function (tick) {
      var p = polar(tick[0], 40);
      var t = polar(tick[0], 50);
      return '<line x1="' + p[0].toFixed(1) + '" y1="' + p[1].toFixed(1) + '" x2="' + t[0].toFixed(1) + '" y2="' + t[1].toFixed(1) + '" stroke="#2a241c" stroke-width="1.4"/>' +
        '<text x="' + polar(tick[0], 30)[0].toFixed(1) + '" y="' + (polar(tick[0], 30)[1] + 3).toFixed(1) + '" text-anchor="middle" font-size="7" fill="#2a241c" font-family="Outfit, sans-serif">' + tick[1] + "</text>";
    }).join("");
    return '<svg viewBox="0 0 120 120" role="img" aria-label="' + label + " " + value.toFixed(1) + ' bar">' +
      '<circle cx="60" cy="60" r="58" fill="#8d8478"/>' +
      '<circle cx="60" cy="60" r="54" fill="#d9d0c2"/>' +
      '<circle cx="60" cy="60" r="50" fill="#f3eee4"/>' +
      '<path d="M ' + b1[0].toFixed(1) + " " + b1[1].toFixed(1) + " A 46 46 0 " + large + " 1 " + b2[0].toFixed(1) + " " + b2[1].toFixed(1) + '" fill="none" stroke="#6f9a58" stroke-width="5"/>' +
      tickMarks +
      '<text x="60" y="78" text-anchor="middle" font-size="7" fill="#5a5146" font-family="Outfit, sans-serif">' + label + "</text>" +
      '<text x="60" y="88" text-anchor="middle" font-size="6" fill="#5a5146" font-family="Outfit, sans-serif">BAR</text>' +
      '<g transform="rotate(' + angle.toFixed(2) + ' 60 60)">' +
      '<line x1="60" y1="60" x2="60" y2="22" stroke="#1c1814" stroke-width="2.2" stroke-linecap="round"/>' +
      "</g>" +
      '<circle cx="60" cy="60" r="4.2" fill="#8d8478"/>' +
      '<circle cx="60" cy="60" r="2.2" fill="#d9d0c2"/>' +
      "</svg>";
  }

  function paintGauges() {
    $("brew-gauge").innerHTML = gaugeSvg("brew", state.brewBar);
    $("boiler-gauge").innerHTML = gaugeSvg("boiler", state.boilerBar);
    if (!$("lean-gauges").hidden) {
      $("lean-brew").innerHTML = gaugeSvg("brew", state.brewBar);
      $("lean-boiler").innerHTML = gaugeSvg("boiler", state.boilerBar);
    }
  }

  function formatClock() {
    var h = Math.floor(clockMin / 60);
    var m = Math.floor(clockMin % 60);
    return h + ":" + (m < 10 ? "0" : "") + m;
  }

  function coachText() {
    if (state.flushing) return "Water is running. Read the brew needle now, while it is under load.";
    if (state.steaming) return "Steam is clearing the wand. Keep holding until the steel is readable.";
    if (mode === "assess") {
      if (!state.powered) return "Assessment. Throw the switch, then work the bar. The first call on each station stands.";
      if (state.heating) return "Heat-up is underway. Watch the boiler needle.";
      if (calledCount() === 6) return "All six stations are called. Make the opening call.";
      return "Call each station from the close-up. Heat, a group flush, and a wand purge are still required.";
    }
    if (!state.powered) return "5:52. The machine is cold. Throw the switch.";
    if (state.heating) return "The boiler is climbing. Wait until HEAT goes dark and READY lights.";
    if (!state.heated) return "Power is on. Wait for heat.";
    if (!state.calls.power) return "HEAT is dark and READY is lit. Read the lamps, then call the panel.";
    if (!state.purged) return "Read the boiler dial. Then hold the brew lever and read brew pressure under the flush.";
    if (!state.calls.gauge) return "The last flush put brew near " + state.lastBrew.toFixed(0) + " bar. Read both dials, then call the gauges.";
    if (!state.calls.group) return "Look at the gasket and the rim, then call the group.";
    if (!state.steamed) return "Hold the steam lever, then look at the steel and the tip.";
    if (!state.calls.wand) return "Look at the steel and the tip, then call the wand.";
    if (!state.calls.tray) return "Pull the tray. Call it from the grate.";
    if (!state.calls.grinder) return "Look at the hopper and the counter, then call the grinder.";
    return "All six stations are called. Make the opening call from those calls.";
  }

  function wakeLevel() {
    var n = 0;
    if (state.heated) n += 1;
    if (state.purged && state.steamed) n += 1;
    if (calledCount() >= 4) n += 1;
    return n;
  }

  function paintWorld() {
    var wrap = $("photo-wrap");
    wrap.classList.toggle("is-heating", !!state.heating);
    wrap.classList.toggle("is-hot", !!state.heated);
    wrap.classList.toggle("is-steaming", !!state.steaming);
    wrap.classList.remove("wake-1", "wake-2", "wake-3");
    var wake = wakeLevel();
    if (wake) wrap.classList.add("wake-" + wake);
    $("overlay-tray").hidden = !(state.faults.tray && !state.trayEmptied);
    $("overlay-beans").hidden = !(state.faults.grinder && !state.counterCleared);
    if (state.faults.grinder && !state.counterCleared) {
      $("overlay-beans").style.opacity = String(Math.max(0.15, 1 - state.sweep));
    } else {
      $("overlay-beans").style.opacity = "1";
    }
    $("steam-veil").hidden = !(state.heated || state.steaming);
    $("water-stream").hidden = !state.flushing;
    $("power-img").src = powerSrc();
    $("power-img").alt = !state.powered
      ? "Power panel. The switch is off and the lamps are dark."
      : (!state.heated
        ? "Power panel. POWER and HEAT are lit. READY is dark."
        : "Power panel. POWER and READY are lit. HEAT is dark.");
    $("power-switch").setAttribute("aria-pressed", state.powered ? "true" : "false");
    $("power-switch").querySelector(".switch-label").textContent = state.powered ? "Switch is on" : "Throw the switch";
    $("clock").textContent = formatClock();
    $("mode-label").textContent = mode === "practice" ? "Guided practice" : "Assessment";
    $("coach").textContent = coachText();
    $("mode-practice").classList.toggle("is-on", mode === "practice");
    $("mode-assess").classList.toggle("is-on", mode === "assess");
    $("mode-practice").setAttribute("aria-pressed", mode === "practice" ? "true" : "false");
    $("mode-assess").setAttribute("aria-pressed", mode === "assess" ? "true" : "false");
    paintGauges();
    paintLamps();
    var allCalled = calledCount() === 6;
    $("open-box").hidden = !allCalled || !!leanId;
    if (!leanId && !state.calls[currentStation()] && currentStation()) {
      $("call-box").hidden = true;
    }
    if (allCalled) $("call-box").hidden = true;
  }

  function currentStation() {
    for (var i = 0; i < stations.length; i++) {
      if (!state.calls[stations[i].id]) return stations[i].id;
    }
    return null;
  }

  function paintLamps() {
    var lamps = $("lamps");
    lamps.innerHTML = "";
    var now = currentStation();
    stations.forEach(function (station) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lamp";
      btn.innerHTML = station.n + " · " + station.name + "<small>" + (state.calls[station.id] || "Not called") + "</small>";
      if (state.calls[station.id] === "Ready") btn.classList.add("done");
      if (state.calls[station.id] === "Hold") btn.classList.add("hold");
      if (mode === "practice" && station.id === now) btn.classList.add("now");
      btn.addEventListener("click", function () { openLean(station.id); });
      lamps.appendChild(btn);
    });
  }

  function inspectStandard(id) {
    if (id === "power") return "Standard: power on, then wait for heat. Ready means POWER and READY are lit, and HEAT is dark.";
    if (id === "gauge") return "Standard: after heat-up, the boiler dial sits in 1.0 to 1.5 bar. During the flush, brew sits in 8 to 10 bar. At rest, brew sits at 0.";
    if (id === "group") return "Standard: flush the group first. The gasket and rim are then free of packed coffee oils and grounds.";
    if (id === "wand") return "Standard: purge the wand first. The steel is then free of milk film, drips, and dried milk.";
    if (id === "tray") return "Standard: the drip tray grate is visible. Empty the tray if old coffee covers it.";
    return "Standard: beans stay in the hopper. Clear the counter if beans have spilled.";
  }

  function inspectNote(id) {
    if (id === "power") {
      if (!state.powered) return "The switch is off. POWER, HEAT, and READY are dark.";
      if (state.heating) return "POWER and HEAT are lit. Wait until HEAT goes dark and READY lights.";
      return "POWER and READY are lit. HEAT is dark.";
    }
    if (id === "gauge") {
      if (!state.powered) return "Both needles sit at 0. The machine is cold.";
      if (state.heating) return "The boiler needle is rising. Brew stays at 0 until the group is flushed.";
      if (state.flushing) return "The group is flushing. Read the brew needle now, while it is under load.";
      if (!state.purged) {
        return state.boilerBar < 1
          ? "The boiler needle is below the 1.0 to 1.5 band. Brew stays at 0 until you flush the group."
          : "The boiler needle is in the 1.0 to 1.5 band. Brew stays at 0 until you flush the group.";
      }
      if (state.brewBar > 1) return "The flush just finished. Brew is still showing the loaded reading, near " + state.lastBrew.toFixed(0) + " bar.";
      return "The flush is done. Brew has fallen back to 0. Under load it sat near " + state.lastBrew.toFixed(0) + " bar.";
    }
    if (id === "group") {
      if (!state.purged) return "The portafilter is still locked. Hold the brew lever to flush the group.";
      return state.faults.group
        ? "Look at the gasket and the rim."
        : "Look at the gasket and the rim.";
    }
    if (id === "wand") {
      if (!state.steamed) return "The wand has not been purged. Hold the steam lever.";
      return "Look at the steel and the tip.";
    }
    if (id === "tray") {
      if (state.faults.tray && !state.trayEmptied) return "Look at the grate. Old coffee is covering it.";
      return "The grate is visible.";
    }
    if (state.faults.grinder && !state.counterCleared) return "Beans are on the counter. Drag across them to clear it.";
    return "The hopper is holding the beans, and the counter is clear.";
  }

  function leanActions(id) {
    var actions = [];
    if (id === "power") {
      actions.push({ hold: false, id: "power", label: state.powered ? "Switch is on" : "Throw the switch", done: state.powered });
    }
    if (id === "gauge" || id === "group") {
      actions.push({ hold: true, id: "flush", label: state.flushing ? "Flushing…" : (state.purged ? "Flush again" : "Hold to flush"), done: false });
    }
    if (id === "wand") {
      actions.push({ hold: true, id: "steam", label: state.steaming ? "Purging…" : (state.steamed ? "Purge again" : "Hold to purge"), done: false });
    }
    if (id === "tray" && state.faults.tray && !state.trayEmptied) {
      actions.push({ hold: false, id: "empty", label: "Empty the tray", done: false });
    }
    if (id === "grinder" && state.faults.grinder && !state.counterCleared) {
      actions.push({ hold: false, id: "clear", label: "Clear the counter", done: false });
    }
    return actions;
  }

  function openLean(id) {
    if (!leanId) lastFocus = document.activeElement;
    leanId = id;
    state.looked[id] = true;
    var station = stations.filter(function (s) { return s.id === id; })[0];
    $("world").hidden = true;
    $("lean").hidden = false;
    $("lean-title").textContent = station.n + " · " + station.name;
    $("lean-standard").textContent = inspectStandard(id);
    $("lean-note").textContent = inspectNote(id);
    $("lean-hint").textContent = id === "gauge" ? "Needles are live" : "";
    var img = $("lean-img");
    var gauges = $("lean-gauges");
    if (id === "gauge") {
      img.hidden = true;
      gauges.hidden = false;
      paintGauges();
    } else {
      gauges.hidden = true;
      img.hidden = false;
      img.src = imageFor(id);
      img.alt = station.name + " close-up";
    }
    $("sweep-layer").hidden = !(id === "grinder" && state.faults.grinder && !state.counterCleared);
    $("dump-layer").hidden = !(id === "tray" && state.faults.tray && !state.trayEmptied);
    paintLeanActions();
    $("close-lean").focus();
  }

  function paintLeanActions() {
    if (!leanId) return;
    var box = $("lean-actions");
    box.innerHTML = "";
    leanActions(leanId).forEach(function (item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn" + (item.done ? " on" : "");
      btn.textContent = item.label;
      if (item.hold) bindHold(btn, item.id);
      else btn.addEventListener("click", function () { operate(item.id); });
      box.appendChild(btn);
    });
    var locked = mode === "assess" && !!state.records[leanId];
    ["Ready", "Hold"].forEach(function (label) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn call";
      btn.textContent = label;
      btn.disabled = locked;
      btn.addEventListener("click", function () { recordCall(leanId, label); });
      box.appendChild(btn);
    });
    if (locked) $("lean-note").textContent = "Recorded call: " + state.records[leanId].label + ". Assessment keeps the first call.";
  }

  function closeLean() {
    leanId = null;
    holdKind = null;
    $("lean").hidden = true;
    $("world").hidden = false;
    paintWorld();
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function beep(freq, dur, type) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = freq;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.stop(audioCtx.currentTime + dur);
    } catch (err) {}
  }

  function startHeat() {
    if (!state.powered || state.heated || state.heating) return;
    state.heating = true;
    state.heatT = 0;
    state.boilerTarget = boilerReadyValue();
    beep(180, 0.2, "triangle");
    paintWorld();
  }

  function finishHeat() {
    state.heating = false;
    state.heated = true;
    state.boilerBar = boilerReadyValue();
    state.boilerTarget = state.boilerBar;
    clockMin = Math.max(clockMin, 5 * 60 + 56);
    beep(420, 0.12, "sine");
    paintWorld();
    if (leanId === "power" || leanId === "gauge") {
      $("lean-note").textContent = inspectNote(leanId);
      if (leanId === "power") $("lean-img").src = powerSrc();
      paintLeanActions();
    }
  }

  function operate(kind) {
    if (kind === "power") {
      if (state.powered) return;
      state.powered = true;
      clockMin = 5 * 60 + 53;
      startHeat();
      if (leanId === "power") {
        $("lean-img").src = powerSrc();
        $("lean-note").textContent = inspectNote("power");
        paintLeanActions();
      }
      paintWorld();
      return;
    }
    if (kind === "empty") {
      state.trayEmptied = true;
      state.trayPulled = true;
      if (leanId === "tray") {
        $("lean-img").src = imageFor("tray");
        $("dump-layer").hidden = true;
        $("lean-note").textContent = inspectNote("tray");
        paintLeanActions();
      }
      paintWorld();
      return;
    }
    if (kind === "clear") {
      state.counterCleared = true;
      state.sweep = 1;
      if (leanId === "grinder") {
        $("lean-img").src = imageFor("grinder");
        $("sweep-layer").hidden = true;
        $("lean-note").textContent = inspectNote("grinder");
        paintLeanActions();
      }
      paintWorld();
    }
  }

  function beginHold(kind) {
    if (kind === "flush") {
      if (!state.heated) {
        setNote("Heat the machine before a group flush.");
        return;
      }
      state.flushing = true;
      state.brewTarget = brewFlushValue();
      holdKind = "flush";
      holdMs = 0;
      beep(240, 0.08, "sawtooth");
    }
    if (kind === "steam") {
      if (!state.heated) {
        setNote("Heat the machine before a wand purge.");
        return;
      }
      state.steaming = true;
      holdKind = "steam";
      holdMs = 0;
      beep(520, 0.1, "triangle");
    }
    paintWorld();
    if (leanId) $("lean-note").textContent = inspectNote(leanId);
  }

  function endHold() {
    var finishedFlush = false;
    var finishedSteam = false;
    if (holdKind === "flush") {
      state.flushing = false;
      state.brewTarget = 0;
      if (holdMs >= (reduceMotion ? 200 : 900)) {
        state.purged = true;
        state.lastBrew = brewFlushValue();
        state.brewBar = state.lastBrew;
        state.brewTarget = state.lastBrew;
        clockMin = Math.max(clockMin, 5 * 60 + 57);
        finishedFlush = true;
        window.setTimeout(function () {
          if (!state.flushing) state.brewTarget = 0;
        }, reduceMotion ? 0 : 1400);
      } else if (!state.purged) {
        setNote("Hold the lever longer. A flush needs a few seconds of water.");
      }
    }
    if (holdKind === "steam") {
      state.steaming = false;
      if (holdMs >= (reduceMotion ? 200 : 800)) {
        state.steamed = true;
        clockMin = Math.max(clockMin, 5 * 60 + 58);
        finishedSteam = true;
      } else if (!state.steamed) {
        setNote("Hold the steam lever until the wand clears.");
      }
    }
    holdKind = null;
    holdMs = 0;
    paintWorld();
    if (leanId) {
      if (leanId !== "gauge" && leanId !== "power") $("lean-img").src = imageFor(leanId);
      $("lean-note").textContent = inspectNote(leanId);
      paintLeanActions();
    } else if (finishedFlush) {
      openLean(state.calls.gauge ? "group" : "gauge");
    } else if (finishedSteam) {
      openLean("wand");
    }
  }

  function setNote(text) {
    if (leanId) $("lean-note").textContent = text;
    else $("coach").textContent = text;
  }

  function procedureHold(id) {
    if (mode !== "practice") return "";
    if (id === "power" && !(state.powered && state.heated)) {
      if (!state.powered) return "Throw the switch, then wait for heat. Call the panel from the lamps.";
      return "Wait for heat. Call the panel when HEAT is dark and READY is lit.";
    }
    if (id === "gauge") {
      if (!state.heated) return "Heat the machine before you call the gauges.";
      if (!state.purged) return "Read the boiler dial, then flush the group and read the brew dial under load.";
    }
    if (id === "group" && !state.purged) return "Flush the group, then look at the gasket and the rim.";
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
      setNote("This station is already called. Assessment records the first call.");
      return;
    }
    var held = procedureHold(id);
    if (held) {
      setNote(held);
      return;
    }
    if (mode === "practice") {
      var correct = (label === "Ready") === stationReady(id);
      if (!correct) {
        setNote(missCoach(id));
        return;
      }
      state.calls[id] = label;
      setNote(stationReady(id) ? "Ready. The close-up meets the standard." : "Hold. The close-up does not meet the standard.");
      paintLeanActions();
      var back = document.createElement("button");
      back.type = "button";
      back.className = "btn primary";
      back.textContent = calledCount() === 6 ? "Back to the opening call" : "Back to the bar";
      back.addEventListener("click", closeLean);
      $("lean-actions").appendChild(back);
      back.focus();
      return;
    }
    state.calls[id] = label;
    state.records[id] = {
      label: label,
      ready: stationReady(id),
      evidence: stationEvidence(id),
      incomplete: incompleteCheck(id),
      src: imageFor(id)
    };
    closeLean();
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

  function firstFault() {
    if (!state.heated) return { src: "art/power-warming.webp", text: "The machine was still coming up to heat." };
    if (state.faults.boiler) return { src: state.purged ? "art/gauge-boiler-low-flush.webp" : "art/gauge-boiler-low.webp", text: "Boiler pressure sat near 0.4 bar. Steam never came up." };
    if (state.faults.brew) return { src: "art/gauge-brew-low.webp", text: "Brew pressure sat near 4 bar. The shot ran pale and fast." };
    if (state.faults.group) return { src: "art/group-dirty.webp", text: "The group was still packed with oils. The shot tasted burnt." };
    if (state.faults.wand) return { src: "art/wand-dirty.webp", text: "Dried milk was still on the wand. It went into the first pitcher." };
    if (state.faults.tray && !state.trayEmptied) return { src: "art/tray-dirty.webp", text: "Old coffee was still covering the grate." };
    if (state.faults.grinder && !state.counterCleared) return { src: "art/grinder-spill.webp", text: "Beans were still on the counter when the first ticket landed." };
    if (!state.purged) return { src: "art/group-unpurged.webp", text: "The group had not been flushed." };
    if (!state.steamed) return { src: "art/wand-unpurged.webp", text: "The wand had not been purged." };
    return null;
  }

  function showMoment(openCall) {
    pendingOpen = openCall;
    clockMin = 6 * 60;
    $("world").hidden = true;
    $("lean").hidden = true;
    $("result").hidden = true;
    $("moment").hidden = false;
    var ready = barReady();
    var fault = firstFault();
    var visual = $("moment-visual");
    visual.innerHTML = "";
    if (openCall === "Open" && ready) {
      $("moment-kicker").textContent = "6:00 · first tickets";
      $("moment-title").textContent = "The first cups land clean.";
      $("moment-lede").textContent = "Boiler held 1.2 bar, brew hit 9 bar under the flush, and the stations you called ready met the standard.";
      visual.innerHTML = '<div class="cups"><div class="cup"></div><div class="cup"></div></div>';
    } else if (openCall === "Open") {
      $("moment-kicker").textContent = "6:00 · first tickets";
      $("moment-title").textContent = "The first guest gets the miss.";
      $("moment-lede").textContent = fault ? fault.text : "The bar was not ready.";
      if (fault) {
        var img = document.createElement("img");
        img.src = fault.src;
        img.alt = "";
        visual.appendChild(img);
      }
      visual.insertAdjacentHTML("beforeend", '<div class="cups"><div class="cup weak dirty"></div><div class="cup weak"></div></div>');
    } else if (!ready) {
      $("moment-kicker").textContent = "6:00 · bar held";
      $("moment-title").textContent = "The tickets wait. The fault stays off the bar.";
      $("moment-lede").textContent = fault ? fault.text + " Holding kept that miss from the first guest." : "A station did not meet the standard.";
      if (fault) {
        var holdImg = document.createElement("img");
        holdImg.src = fault.src;
        holdImg.alt = "";
        visual.appendChild(holdImg);
      }
    } else {
      $("moment-kicker").textContent = "6:00 · bar held";
      $("moment-title").textContent = "The bar was ready. The hold was a false alarm.";
      $("moment-lede").textContent = "The stations met the standard. The first guests are still waiting on a bar that could have opened.";
      visual.innerHTML = '<div class="cups"><div class="cup"></div><div class="cup"></div></div>';
    }
    $("moment").style.backgroundImage = 'linear-gradient(180deg, rgba(18,14,11,0.42), #120e0b), url("' + (ready ? "art/bar-ready.webp" : "art/bar-boiler-low.webp") + '")';
    $("moment-title").focus();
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

    $("moment").hidden = true;
    $("world").hidden = true;
    $("lean").hidden = true;
    $("result").hidden = false;
    $("result-kicker").textContent = mode === "practice" ? "Practice debrief" : "Assessment result";

    if (mode === "practice") {
      $("result-title").textContent = callCorrect
        ? (ready ? "The bar can open." : "You held the bar. That was the right call.")
        : (ready ? "The bar was ready. The hold was a false alarm." : "The bar was not ready.");
      $("result-lede").textContent = "Practice used one teaching bar: low boiler pressure, a dirty group, and a flooded tray. The coach let you retry a miss, so this debrief records the calls you finished with.";
    } else if (competent && falseAlarms.length === 0) {
      $("result-title").textContent = "Competent on this bar.";
      $("result-lede").textContent = ready
        ? "The stations met the standard, and the opening call matched the bar."
        : "A station failed the standard, and the hold kept that fault off the bar.";
    } else if (competent) {
      $("result-title").textContent = "The opening call was sound. One station call was cautious.";
      $("result-lede").textContent = "No fault was released. A hold on a ready station is safer than a miss, and it still slows the open.";
    } else {
      $("result-title").textContent = "Not yet competent on this bar.";
      $("result-lede").textContent = misses.length
        ? "A station that failed the standard was called ready. That is the error that reaches the guest."
        : (incomplete.length
          ? "A station was called ready before the required check. The bar was not fully inspected."
          : (!openingPass
            ? (ready ? "The bar was ready, and the hold was a false alarm." : "The bar was not ready. Opening it would have served a fault.")
            : "A required operation was skipped, so the bar was not fully checked."));
    }

    var competencies = $("competencies");
    competencies.innerHTML = "";
    competencies.appendChild(competencyCard(
      "Equipment operation",
      operationPass,
      operationPass ? "Heat-up, the group flush, and the wand purge were completed." : skipped.join(" ")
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

    $("score").innerHTML =
      "<span>Missed faults: " + misses.length + "</span>" +
      "<span>Early ready calls: " + incomplete.length + "</span>" +
      "<span>False alarms: " + falseAlarms.length + "</span>" +
      "<span>Opening call: " + openCall + "</span>";

    var next = "";
    if (!operationPass) next = "Next: finish heat-up, the group flush, and the wand purge before you call those stations.";
    else if (incomplete.length) next = "Next: call a station only after the close-up shows the required check.";
    else if (misses.length) next = "Next: look at the " + misses[0].name.toLowerCase() + " again and call that station from the close-up.";
    else if (!openingPass) next = "Next: make the opening call from the six station calls.";
    else if (falseAlarms.length) next = "Next: if the close-up meets the standard, call the station ready.";
    else if (mode === "practice") next = "This teaching bar is complete. Assessment changes the faults and scores the first call.";
    else next = "The calls matched this bar. Another assessment will change the faults.";
    $("next-practice").textContent = next;

    var signoff = $("signoff");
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

    var findings = $("findings");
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
    $("result-title").focus();
  }

  function showWorld() {
    $("result").hidden = true;
    $("moment").hidden = true;
    $("lean").hidden = true;
    $("world").hidden = false;
    $("call-box").hidden = true;
    paintWorld();
    $("power-switch").focus();
  }

  function start(nextMode) {
    reset(nextMode);
    showWorld();
  }

  function tick(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(48, ts - lastTs);
    lastTs = ts;
    if (state) {
      if (state.heating) {
        state.heatT += dt;
        var dur = reduceMotion ? 280 : 5200;
        var t = Math.min(1, state.heatT / dur);
        var eased = 1 - Math.pow(1 - t, 2);
        state.boilerBar = state.boilerTarget * eased;
        if (t >= 1) finishHeat();
      } else if (state.heated && state.flushing && !state.faults.boiler) {
        state.boilerTarget = 1.05;
      } else if (state.heated) {
        state.boilerTarget = boilerReadyValue();
      }
      state.boilerBar += (state.boilerTarget - state.boilerBar) * (reduceMotion ? 1 : 0.08);
      state.brewBar += (state.brewTarget - state.brewBar) * (reduceMotion ? 1 : 0.12);
      if (holdKind) holdMs += dt;
      if (state.heated && !reduceMotion && Math.random() < 0.18) spawn("steam");
      if (state.flushing && !reduceMotion) spawn("water");
      if (state.steaming && !reduceMotion) spawn("steam");
      stepParticles(dt);
      if ($("world") && !$("world").hidden) paintGauges();
      if (leanId === "gauge") paintGauges();
      if (state.powered && clockMin < 5 * 60 + 59) clockMin += dt / 18000;
      if (!$("world").hidden) $("clock").textContent = formatClock();
    }
    raf = window.requestAnimationFrame(tick);
  }

  function spawn(kind) {
    var canvas = leanId ? $("lean-fx") : $("fx");
    if (!canvas) return;
    particles.push({
      kind: kind,
      x: kind === "water" ? canvas.width * 0.59 : canvas.width * (0.70 + Math.random() * 0.06),
      y: kind === "water" ? canvas.height * 0.52 : canvas.height * 0.62,
      vx: (Math.random() - 0.5) * 0.4,
      vy: kind === "water" ? 1.6 + Math.random() : -0.6 - Math.random() * 0.5,
      life: 1,
      r: kind === "water" ? 1.4 : 6 + Math.random() * 8
    });
    if (particles.length > 70) particles.splice(0, particles.length - 70);
  }

  function resizeCanvas(canvas) {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  }

  function stepParticles(dt) {
    var canvas = leanId && !$("lean").hidden ? $("lean-fx") : $("fx");
    if (!canvas || !canvas.width) return;
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (reduceMotion) return;
    var scale = dt / 16;
    particles.forEach(function (p) {
      p.x += p.vx * scale * (canvas.width / 640);
      p.y += p.vy * scale * (canvas.height / 360);
      p.life -= 0.016 * scale;
      ctx.globalAlpha = Math.max(0, p.life) * (p.kind === "water" ? 0.55 : 0.22);
      ctx.fillStyle = p.kind === "water" ? "#d5e6ef" : "#f4f0ea";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (canvas.width / 640), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    particles = particles.filter(function (p) { return p.life > 0; });
  }

  function bindHold(el, kind, tap) {
    var active = false;
    var started = 0;
    function start(event) {
      if (event) event.preventDefault();
      if (active) return;
      active = true;
      started = Date.now();
      el.classList.add("is-held");
      beginHold(kind);
    }
    function stop() {
      if (!active) return;
      active = false;
      el.classList.remove("is-held");
      var quick = Date.now() - started < 280;
      endHold();
      if (quick && tap) tap();
    }
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
    el.addEventListener("pointerleave", stop);
    el.addEventListener("keydown", function (event) {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        start();
      }
    });
    el.addEventListener("keyup", function (event) {
      if (event.key === " " || event.key === "Enter") stop();
    });
  }

  function bindSweep() {
    var layer = $("sweep-layer");
    var dragging = false;
    layer.addEventListener("pointerdown", function (event) {
      dragging = true;
      layer.setPointerCapture(event.pointerId);
    });
    layer.addEventListener("pointermove", function (event) {
      if (!dragging) return;
      state.sweep = Math.min(1, state.sweep + 0.045);
      if (state.sweep >= 1) operate("clear");
    });
    layer.addEventListener("pointerup", function () { dragging = false; });
  }

  function bindDump() {
    var layer = $("dump-layer");
    var startY = 0;
    var dragging = false;
    layer.addEventListener("pointerdown", function (event) {
      dragging = true;
      startY = event.clientY;
      layer.setPointerCapture(event.pointerId);
    });
    layer.addEventListener("pointerup", function (event) {
      if (!dragging) return;
      dragging = false;
      if (event.clientY - startY > 36) operate("empty");
    });
  }

  function openAbout() {
    var dlg = $("about");
    dlg.showModal();
    dlg.scrollTop = 0;
    $("about-title").focus();
  }

  $("power-switch").addEventListener("click", function () { operate("power"); });
  $("power-img").addEventListener("click", function () { operate("power"); });
  $("power-img").style.cursor = "pointer";
  $("look-power").addEventListener("click", function () { openLean("power"); });
  $("close-lean").addEventListener("click", closeLean);
  $("mode-practice").addEventListener("click", function () { start("practice"); });
  $("mode-assess").addEventListener("click", function () { start("assess"); });
  $("open-bar").addEventListener("click", function () { showMoment("Open"); });
  $("hold-bar").addEventListener("click", function () { showMoment("Hold"); });
  $("moment-next").addEventListener("click", function () { showResult(pendingOpen); });
  $("again").addEventListener("click", function () { start(mode); });
  $("open-about").addEventListener("click", openAbout);
  $("open-about-2").addEventListener("click", openAbout);
  $("mute").addEventListener("click", function () {
    soundOn = !soundOn;
    $("mute").textContent = soundOn ? "Sound on" : "Sound off";
    $("mute").setAttribute("aria-pressed", soundOn ? "false" : "true");
    if (soundOn) beep(320, 0.08, "sine");
  });
  document.querySelectorAll(".hit").forEach(function (hit) {
    hit.addEventListener("click", function () { openLean(hit.dataset.station); });
  });
  bindHold($("group-lever"), "flush", function () { openLean("group"); });
  bindHold($("steam-lever"), "steam", function () { openLean("wand"); });
  bindSweep();
  bindDump();

  document.addEventListener("keydown", function (event) {
    if ($("about").open) return;
    if (event.key === "Escape" && !$("lean").hidden) {
      event.preventDefault();
      closeLean();
      return;
    }
    if ($("world").hidden) return;
    if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA" || event.target.classList.contains("lever"))) return;
    var num = Number(event.key);
    if (num >= 1 && num <= 6) {
      event.preventDefault();
      openLean(stations[num - 1].id);
    }
  });

  window.addEventListener("resize", function () {
    resizeCanvas($("fx"));
    resizeCanvas($("lean-fx"));
  });

  reset("practice");
  paintWorld();
  resizeCanvas($("fx"));
  resizeCanvas($("lean-fx"));
  raf = window.requestAnimationFrame(tick);
})();

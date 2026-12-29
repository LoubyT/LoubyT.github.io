(function () {
  var points = [
    {
      id: "estop",
      pin: { x: 18, y: 29 },
      n: "01",
      name: "Emergency stop",
      ok: true,
      finding: "The red stop is unobstructed and the mushroom head is intact.",
      standard: "The emergency stop must be reachable, labeled, and free of tape, boxes, or a broken head. A blocked stop is a no-go."
    },
    {
      id: "guard",
      pin: { x: 61, y: 47 },
      n: "02",
      name: "Infeed guard",
      ok: false,
      finding: "The guard is sitting open about a finger-width. The latch is not catching.",
      standard: "Guards stay closed and latched while the machine can run. An open or bypassed guard is a no-go. Do not reach in to 'just check' on a live machine."
    },
    {
      id: "eye",
      pin: { x: 70, y: 47 },
      n: "03",
      name: "Photo-eye",
      ok: false,
      finding: "The photo-eye lens is filmed with glue dust. The beam mark is dull.",
      standard: "Sensors that start or stop motion need a clear lens. A dirty photo-eye can miss a case or a hand. Clean it with the line locked out, or hold the start."
    },
    {
      id: "oil",
      pin: { x: 39, y: 69 },
      n: "04",
      name: "Gearbox drip",
      ok: false,
      finding: "There is a fresh oil spot under the gearbox, wider than a coin.",
      standard: "A new leak is a hold. Oil on the floor is a slip, and a dry gearbox fails later in the shift. Tag it and call maintenance."
    },
    {
      id: "loto",
      pin: { x: 70, y: 25 },
      n: "05",
      name: "Lockout point",
      ok: false,
      finding: "The disconnect is there, but the hasp and the spare lock are missing from the hook.",
      standard: "The lockout point has to be usable before anyone opens a guard or clears a jam. Missing hardware is a no-go until the kit is restored."
    },
    {
      id: "floor",
      pin: { x: 88, y: 70 },
      n: "06",
      name: "Floor and walk path",
      ok: true,
      finding: "The walk path is dry and clear. No stray cases, wrap, or tools.",
      standard: "The path around the machine stays clear so a stop or an evacuation is not a trip. Clutter is a fix-before-start item."
    },
    {
      id: "start",
      pin: { x: 84, y: 54 },
      n: "07",
      name: "Start control",
      ok: true,
      finding: "The start button is labeled, intact, and not taped down.",
      standard: "Start controls stay labeled and free to release. A taped or jammed start is a no-go."
    }
  ];

  var checked = {};
  var openedLive = false;
  var intro = document.getElementById("intro");
  var sim = document.getElementById("sim");
  var result = document.getElementById("result");
  var hotspots = document.getElementById("hotspots");
  var detail = document.getElementById("detail");
  var live = document.getElementById("live");
  var aid = document.getElementById("aid");

  function checkedCount() {
    return Object.keys(checked).length;
  }
  function paintProgress() {
    document.getElementById("progress").textContent = checkedCount() + " of " + points.length + " points checked";
  }

  function renderHotspots() {
    hotspots.innerHTML = "";
    var pins = document.getElementById("pins");
    if (pins) pins.innerHTML = "";
    points.forEach(function (p) {
      var stateClass = (checked[p.id] ? " checked" : "") + (checked[p.id] && !p.ok ? " issue" : "");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hot" + stateClass;
      btn.innerHTML = "<b>" + p.n + " · " + p.name + "</b>" + (checked[p.id] ? (p.ok ? "Looks right" : "Needs a hold") : "Not checked yet");
      btn.addEventListener("click", function () { inspect(p); });
      hotspots.appendChild(btn);
      if (pins && p.pin) {
        var pin = document.createElement("button");
        pin.type = "button";
        pin.className = "pin" + stateClass;
        pin.style.left = p.pin.x + "%";
        pin.style.top = p.pin.y + "%";
        pin.setAttribute("aria-label", p.n + " " + p.name);
        pin.textContent = p.n.replace(/^0/, "");
        pin.addEventListener("click", function () { inspect(p); });
        pins.appendChild(pin);
      }
    });
    paintProgress();
  }

  function inspect(p) {
    checked[p.id] = true;
    detail.innerHTML = "<h3>" + p.n + " · " + p.name + "</h3><p>" + p.finding + "</p><p><strong>Standard.</strong> " + p.standard + "</p>";
    live.textContent = p.name + " checked. " + p.finding;
    renderHotspots();
  }

  function fillAid() {
    var list = document.getElementById("aid-list");
    list.innerHTML = "";
    points.forEach(function (p) {
      var li = document.createElement("li");
      li.innerHTML = "<strong>" + p.name + ".</strong> " + p.standard;
      list.appendChild(li);
    });
  }

  function startPractice() {
    checked = {};
    openedLive = false;
    intro.hidden = true;
    result.hidden = true;
    sim.hidden = false;
    aid.hidden = true;
    document.getElementById("toggle-aid").textContent = "Show job aid";
    detail.innerHTML = "<h3>Pick a point</h3><p>Work every numbered point. Then make the go or no-go call.</p>";
    live.textContent = "";
    renderHotspots();
    document.getElementById("mode-label").textContent = "Practice walk";
  }

  function showAidOnly() {
    intro.hidden = true;
    result.hidden = true;
    sim.hidden = false;
    aid.hidden = false;
    document.getElementById("toggle-aid").textContent = "Hide job aid";
    document.getElementById("mode-label").textContent = "Job aid";
    renderHotspots();
  }

  function finish(call) {
    var missed = points.filter(function (p) { return !checked[p.id]; });
    var issues = points.filter(function (p) { return !p.ok; });
    var found = issues.filter(function (p) { return checked[p.id]; });
    var title = document.getElementById("result-title");
    var lede = document.getElementById("result-lede");
    var list = document.getElementById("result-list");
    list.innerHTML = "";

    if (openedLive) {
      title.textContent = "The guard opened on a live check.";
      lede.textContent = "A pre-shift look does not include reaching past a guard. If you need the inside of the machine, lock it out first.";
    } else if (call === "go") {
      title.textContent = "GO was the wrong call.";
      lede.textContent = "Line 2 has an open guard, a dirty photo-eye, a fresh leak, and a missing lockout hasp. Any one of those holds the start.";
    } else if (missed.length) {
      title.textContent = "NO-GO is right. The walk is still short.";
      lede.textContent = "Holding the line was the safe call. A complete check still names every point, including the ones that look fine.";
    } else if (found.length === issues.length) {
      title.textContent = "NO-GO, and the walk was complete.";
      lede.textContent = "You found the holds and left the live machine closed. That is the habit this practice is for.";
    } else {
      title.textContent = "NO-GO is the right call.";
      lede.textContent = "The line should stay down. Use the list below to see what the walk still needed.";
    }

    issues.forEach(function (p) {
      var li = document.createElement("li");
      li.textContent = (checked[p.id] ? "Found: " : "Missed: ") + p.name + ". " + p.finding;
      list.appendChild(li);
    });
    missed.forEach(function (p) {
      if (p.ok) {
        var li = document.createElement("li");
        li.textContent = "Not checked: " + p.name + ". A clean point still belongs on the walk.";
        list.appendChild(li);
      }
    });
    if (openedLive) {
      var li = document.createElement("li");
      li.textContent = "You opened the guard without lockout. That turns an inspection into exposure.";
      list.appendChild(li);
    }

    sim.hidden = true;
    result.hidden = false;
    title.setAttribute("tabindex", "-1");
    title.focus();
  }

  document.getElementById("start-practice").addEventListener("click", startPractice);
  document.getElementById("open-aid").addEventListener("click", showAidOnly);
  document.getElementById("toggle-aid").addEventListener("click", function () {
    aid.hidden = !aid.hidden;
    this.textContent = aid.hidden ? "Show job aid" : "Hide job aid";
  });
  document.getElementById("open-guard").addEventListener("click", function () {
    openedLive = true;
    live.textContent = "Stop. The sealer is not locked out. Close the guard and finish the outside check.";
    detail.innerHTML = "<h3>Guard stays closed</h3><p>You started to open the infeed guard while the machine could still run. That is not an inspection step. Lockout comes first, and only when the work needs the inside of the machine.</p>";
  });
  document.getElementById("call-go").addEventListener("click", function () { finish("go"); });
  document.getElementById("call-nogo").addEventListener("click", function () { finish("nogo"); });
  document.getElementById("again").addEventListener("click", startPractice);

  fillAid();
})();

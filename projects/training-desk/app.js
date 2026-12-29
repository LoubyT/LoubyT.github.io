(function () {
  var data = window.TRAINING_DESK;
  var siteSel = document.getElementById("f-site");
  var roleSel = document.getElementById("f-role");
  var windowSel = document.getElementById("f-window");
  var drill = document.getElementById("drill");

  function filtered() {
    return data.cohorts.filter(function (row) {
      if (row.window !== windowSel.value) return false;
      if (siteSel.value !== "all" && row.site !== siteSel.value) return false;
      if (roleSel.value !== "all" && row.role !== roleSel.value) return false;
      return true;
    });
  }

  function sum(rows, key) {
    return rows.reduce(function (n, row) { return n + row[key]; }, 0);
  }
  function weightedSolo(rows) {
    var starts = sum(rows, "starts");
    if (!starts) return 0;
    return rows.reduce(function (n, row) { return n + row.solo * row.starts; }, 0) / starts;
  }
  function completeRate(rows) {
    var starts = sum(rows, "starts");
    if (!starts) return 0;
    return sum(rows, "complete") / starts;
  }

  function bars(el, items, max, color, target) {
    var w = 520;
    var h = 180;
    var gap = 28;
    var bw = 64;
    var total = items.length * bw + Math.max(0, items.length - 1) * gap;
    var start = (w - total) / 2;
    var svg = '<svg viewBox="0 0 ' + w + " " + h + '" aria-hidden="true">';
    if (target) {
      var ty = 140 - (target / max) * 120;
      svg += '<line x1="24" y1="' + ty + '" x2="496" y2="' + ty + '" stroke="#3dbeb0" stroke-dasharray="4 4" stroke-width="1.5"/>';
      svg += '<text x="496" y="' + (ty - 4) + '" text-anchor="end" fill="#3dbeb0" font-size="10">target ' + target + "</text>";
    }
    items.forEach(function (item, i) {
      var bh = Math.max(4, (item.value / max) * 120);
      var x = start + i * (bw + gap);
      var y = 140 - bh;
      svg += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" fill="' + (item.alert ? "#e07a6a" : color) + '"/>';
      svg += '<text x="' + (x + bw / 2) + '" y="158" text-anchor="middle" fill="#9aadc0" font-size="11">' + item.label + "</text>";
      svg += '<text x="' + (x + bw / 2) + '" y="' + (y - 6) + '" text-anchor="middle" fill="#e7eef5" font-size="12">' + item.value + "</text>";
    });
    svg += "</svg>";
    el.innerHTML = svg;
  }

  function pov(rows) {
    var rate = Math.round(completeRate(rows) * 100);
    var solo = weightedSolo(rows).toFixed(1);
    var overdue = sum(rows, "overdue");
    var el = document.getElementById("pov");
    if (siteSel.value === "harbor" || (siteSel.value === "all" && Number(solo) > 12)) {
      el.textContent = "Completion is " + rate + "%. That looks fine. Days to solo sit at " + solo + ", and " + overdue + " recerts are overdue. Harbor nights are the drag: people finish the course and still take too long to stand alone.";
    } else if (overdue >= 4) {
      el.textContent = "The courses are closing. The hole is recertification: " + overdue + " people are overdue, so a green completion rate is hiding expired qualifications.";
    } else {
      el.textContent = "This slice is closer to the bar. Completion is " + rate + "%, days to solo are " + solo + ", and overdue recerts are " + overdue + ". Keep watching the sites that drift after the course ends.";
    }
  }

  function renderKpis(rows) {
    var starts = sum(rows, "starts");
    var rate = Math.round(completeRate(rows) * 100);
    var solo = weightedSolo(rows);
    var overdue = sum(rows, "overdue");
    document.getElementById("kpis").innerHTML =
      '<article class="kpi"><b>' + starts + '</b><span>Starts in this slice</span></article>' +
      '<article class="kpi"><b>' + rate + '%</b><span>Course completion</span></article>' +
      '<article class="kpi ' + (solo > 12 ? "warn" : "") + '"><b>' + solo.toFixed(1) + '</b><span>Days to solo</span></article>' +
      '<article class="kpi ' + (overdue >= 5 ? "bad" : overdue ? "warn" : "") + '"><b>' + overdue + '</b><span>Overdue recerts</span></article>';
  }

  function bySite(rows) {
    return ["harbor", "ridge", "yard"].map(function (id) {
      var slice = rows.filter(function (row) { return row.site === id; });
      return { id: id, rows: slice, solo: weightedSolo(slice), overdue: sum(slice, "overdue"), rate: completeRate(slice) };
    }).filter(function (site) { return site.rows.length; });
  }

  function renderCharts(rows) {
    var sites = bySite(rows);
    var soloTarget = roleSel.value === "all" ? 12 : data.targets[roleSel.value];
    bars(document.getElementById("chart-solo"), sites.map(function (site) {
      return { label: data.sites[site.id].split(" ")[0], value: Number(site.solo.toFixed(1)), alert: site.solo > soloTarget };
    }), 22, "#3dbeb0", soloTarget);
    bars(document.getElementById("chart-recert"), sites.map(function (site) {
      return { label: data.sites[site.id].split(" ")[0], value: site.overdue, alert: site.overdue >= 4 };
    }), 16, "#e0b15a");
  }

  function renderSites(rows) {
    var wrap = document.getElementById("sites");
    wrap.innerHTML = "";
    bySite(rows).forEach(function (site) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "site";
      btn.innerHTML = "<strong>" + data.sites[site.id] + "</strong><span>" +
        Math.round(site.rate * 100) + "% complete · " + site.solo.toFixed(1) + " days to solo · " +
        site.overdue + " overdue recerts</span>";
      btn.addEventListener("click", function () { openDrill(site.id); });
      wrap.appendChild(btn);
    });
  }

  function openDrill(siteId) {
    var rows = filtered().filter(function (row) { return row.site === siteId; });
    document.getElementById("drill-title").textContent = data.sites[siteId];
    document.getElementById("drill-note").textContent = siteId === "harbor"
      ? "Harbor nights finish the course and still take about 19 days to solo. That is a floor-support problem, not a missing module."
      : "Cohorts behind the site average. Use this to see whether one role is carrying the delay.";
    var body = document.getElementById("drill-body");
    body.innerHTML = "";
    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>" + row.name + "</td><td>" + data.roles[row.role] + "</td><td>" + row.starts +
        "</td><td>" + Math.round((row.complete / row.starts) * 100) + "%</td><td>" + row.solo +
        "</td><td>" + row.overdue + "</td>";
      body.appendChild(tr);
    });
    drill.hidden = false;
    document.getElementById("drill-title").setAttribute("tabindex", "-1");
    document.getElementById("drill-title").focus();
  }

  function render() {
    var rows = filtered();
    pov(rows);
    renderKpis(rows);
    renderCharts(rows);
    renderSites(rows);
    drill.hidden = true;
  }

  document.getElementById("filters").addEventListener("change", render);
  document.getElementById("close-drill").addEventListener("click", function () {
    drill.hidden = true;
  });
  render();
})();

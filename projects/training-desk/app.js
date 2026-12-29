(function () {
  var data = window.TRAINING_DESK;
  var filters = { site: "all", role: "all", cohort: "all", status: "all", skill: null };
  var tip = document.getElementById("tooltip");

  function filtered() {
    return data.people.filter(function (p) {
      if (filters.site !== "all" && p.site !== filters.site) return false;
      if (filters.role !== "all" && p.role !== filters.role) return false;
      if (filters.cohort !== "all" && p.cohort !== filters.cohort) return false;
      if (filters.status !== "all" && p.status !== filters.status) return false;
      if (filters.skill && p.certs[filters.skill]) return false;
      return true;
    });
  }

  function pct(n, d) { return d ? Math.round((n / d) * 100) : 0; }
  function median(values) {
    if (!values.length) return null;
    var sorted = values.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }
  function labelStatus(status) {
    return status === "ready" ? "Ready" : status === "coaching" ? "Coaching" : "Overdue";
  }
  function skillName(id) {
    return data.skills.filter(function (s) { return s.id === id; })[0].name;
  }

  function showTip(evt, text) {
    tip.hidden = false;
    tip.textContent = text;
    tip.style.left = Math.min(evt.clientX + 12, window.innerWidth - 240) + "px";
    tip.style.top = Math.min(evt.clientY + 12, window.innerHeight - 48) + "px";
  }
  function hideTip() { tip.hidden = true; }

  function renderKpis(rows) {
    var ready = rows.filter(function (p) { return p.status === "ready"; }).length;
    var complete = rows.filter(function (p) { return p.courseComplete; }).length;
    var overdue = rows.filter(function (p) { return p.status === "overdue"; }).length;
    var coaching = rows.filter(function (p) { return p.status === "coaching"; }).length;
    var readyDays = rows.filter(function (p) { return p.status === "ready" && p.daysToReady != null; }).map(function (p) { return p.daysToReady; });
    var days = median(readyDays);
    document.getElementById("kpis").innerHTML =
      kpi(rows.length ? pct(ready, rows.length) + "%" : "—", "Ready to work") +
      kpi(rows.length ? pct(complete, rows.length) + "%" : "—", "Course complete") +
      kpi(days == null ? "—" : String(days), "Median days to ready") +
      kpi(String(overdue), "People overdue on recert") +
      kpi(String(coaching), "Still in coaching");
  }
  function kpi(value, label) {
    return '<article class="kpi"><b>' + value + '</b><span>' + label + "</span></article>";
  }

  function renderTrend(rows) {
    var host = document.getElementById("chart-trend");
    if (!rows.length) {
      host.innerHTML = '<p class="empty">No people in this view.</p>';
      return;
    }
    var colors = { sep: "#3dbeb0", oct: "#e0b15a", nov: "#e07a6a" };
    var series = data.cohorts.map(function (cohort) {
      var subset = rows.filter(function (p) { return p.cohort === cohort.id; });
      var points = [];
      for (var w = 1; w <= 12; w++) {
        if (!subset.length || w < cohort.startWeek) {
          points.push(null);
          continue;
        }
        var ready = subset.filter(function (p) { return p.history[w - 1]; }).length;
        points.push({ week: w, ready: pct(ready, subset.length), count: ready, n: subset.length });
      }
      return { id: cohort.id, name: cohort.name.replace(" start", ""), color: colors[cohort.id], points: points };
    }).filter(function (item) { return item.points.some(Boolean); });
    var width = 560, height = 260, padL = 46, padR = 18, padT = 18, padB = 40;
    var x = function (i) { return padL + (i * (width - padL - padR)) / 11; };
    var y = function (v) { return padT + (1 - v / 100) * (height - padT - padB); };
    var svg = '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Ready to work by cohort over the last 12 weeks">';
    [0, 25, 50, 75, 100].forEach(function (tick) {
      svg += '<line x1="' + padL + '" x2="' + (width - padR) + '" y1="' + y(tick) + '" y2="' + y(tick) + '" stroke="#2a3b4d"/>';
      svg += '<text x="8" y="' + (y(tick) + 4) + '" fill="#9aabba" font-size="11">' + tick + "%</text>";
    });
    series.forEach(function (item) {
      var started = false;
      var line = "";
      item.points.forEach(function (p, i) {
        if (!p) return;
        line += (started ? "L" : "M") + x(i).toFixed(1) + " " + y(p.ready).toFixed(1) + " ";
        started = true;
      });
      svg += '<path d="' + line.trim() + '" fill="none" stroke="' + item.color + '" stroke-width="3"/>';
      item.points.forEach(function (p, i) {
        if (!p) return;
        svg += '<circle class="pt" tabindex="0" data-tip="' + item.name + " · week " + p.week + ": " + p.ready + "% ready, " + p.count + " of " + p.n + '" cx="' + x(i) + '" cy="' + y(p.ready) + '" r="4.5" fill="' + item.color + '"/>';
      });
    });
    for (var w = 1; w <= 12; w++) {
      if (w === 1 || w === 12 || w % 2 === 1) {
        svg += '<text x="' + x(w - 1) + '" y="' + (height - 14) + '" text-anchor="middle" fill="#9aabba" font-size="11">W' + w + "</text>";
      }
    }
    svg += "</svg>";
    var legend = '<div class="legend-row">' + series.map(function (item) {
      return '<span><i style="background:' + item.color + '"></i>' + item.name + "</span>";
    }).join("") + "</div>";
    host.innerHTML = svg + legend;
  }

  function renderCohorts(rows) {
    var host = document.getElementById("chart-cohort");
    if (!rows.length) {
      host.innerHTML = '<p class="empty">No people in this view.</p>';
      return;
    }
    var groups = data.cohorts.map(function (c) {
      var subset = rows.filter(function (p) { return p.cohort === c.id && p.status === "ready"; });
      return { id: c.id, name: c.name, days: median(subset.map(function (p) { return p.daysToReady; })), n: subset.length, total: rows.filter(function (p) { return p.cohort === c.id; }).length };
    });
    var width = 560, height = 260, padL = 46, padB = 52, padT = 28, padR = 18;
    var max = Math.max(24, Math.max.apply(null, groups.map(function (g) { return g.days || 0; })) + 4);
    var svg = '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Median days to ready by cohort">';
    [0, Math.round(max / 3), Math.round((max * 2) / 3), max].forEach(function (tick) {
      var yy = padT + (1 - tick / max) * (height - padT - padB);
      svg += '<line x1="' + padL + '" x2="' + (width - padR) + '" y1="' + yy + '" y2="' + yy + '" stroke="#2a3b4d"/>';
      svg += '<text x="10" y="' + (yy + 4) + '" fill="#9aabba" font-size="11">' + tick + "</text>";
    });
    var target = Math.round(rows.reduce(function (sum, p) { return sum + p.target; }, 0) / rows.length);
    var ty = padT + (1 - target / max) * (height - padT - padB);
    svg += '<line x1="' + padL + '" x2="' + (width - padR) + '" y1="' + ty + '" y2="' + ty + '" stroke="#e0b15a" stroke-dasharray="4 4"/>';
    svg += '<text x="' + (width - padR) + '" y="16" text-anchor="end" fill="#e0b15a" font-size="11">Target ' + target + "d</text>";
    groups.forEach(function (g, i) {
      var bw = 72;
      var slot = (width - padL - padR) / 3;
      var x = padL + slot * i + (slot - bw) / 2;
      var days = g.days || 0;
      var bh = g.days == null ? 0 : (days / max) * (height - padT - padB);
      var y = height - padB - bh;
      if (g.days == null) {
        svg += '<rect class="pt cohort-bar" tabindex="0" data-cohort="' + g.id + '" data-tip="' + g.name + ": nobody ready yet, 0 of " + g.total + '" x="' + x + '" y="' + (height - padB - 8) + '" width="' + bw + '" height="8" rx="4" fill="#2a3b4d"/>';
      } else {
        svg += '<rect class="pt cohort-bar" tabindex="0" data-cohort="' + g.id + '" data-tip="' + g.name + ": median " + g.days + " days, " + g.n + " ready of " + g.total + '" x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(bh, 2) + '" rx="4" fill="#3dbeb0"/>';
      }
      svg += '<text x="' + (x + bw / 2) + '" y="' + (height - 30) + '" text-anchor="middle" fill="#e8eef4" font-size="12">' + g.name.replace(" start", "") + "</text>";
      svg += '<text x="' + (x + bw / 2) + '" y="' + (height - 14) + '" text-anchor="middle" fill="#9aabba" font-size="11">' + (g.days == null ? "—" : g.days + " days") + "</text>";
    });
    svg += "</svg>";
    host.innerHTML = svg;
  }

  function renderSites(rows) {
    var host = document.getElementById("chart-site");
    if (!rows.length) {
      host.innerHTML = '<p class="empty">No people in this view.</p>';
      return;
    }
    var groups = data.sites.map(function (site) {
      var subset = rows.filter(function (p) { return p.site === site.id; });
      var ready = subset.filter(function (p) { return p.status === "ready"; }).length;
      return { id: site.id, name: site.name, ready: pct(ready, subset.length), n: ready, total: subset.length };
    });
    host.innerHTML = groups.map(function (g) {
      var width = g.total ? g.ready : 0;
      return '<button type="button" class="site-bar" data-site="' + g.id + '" data-tip="' + g.name + ": " + (g.total ? g.ready + "% ready, " + g.n + " of " + g.total : "no people") + '">' +
        "<span>" + g.name + "</span>" +
        '<span class="site-track"><span class="site-fill" style="width:' + width + '%"></span></span>' +
        "<b>" + (g.total ? g.ready + "%" : "—") + "</b></button>";
    }).join("");
  }

  function renderMatrix(rows) {
    var html = "<thead><tr><th>Role</th>";
    data.skills.forEach(function (s) { html += "<th>" + s.name + "</th>"; });
    html += "</tr></thead><tbody>";
    data.roles.forEach(function (role) {
      var subset = rows.filter(function (p) { return p.role === role.id; });
      html += "<tr><th>" + role.name + "</th>";
      data.skills.forEach(function (skill) {
        if (!subset.length) {
          html += "<td><span class=\"matrix-empty\">—</span></td>";
          return;
        }
        var current = subset.filter(function (p) { return p.certs[skill.id]; }).length;
        var share = pct(current, subset.length);
        var tone = share >= 85 ? "good" : share >= 70 ? "watch" : "risk";
        html += '<td><button type="button" class="cell ' + tone + '" data-skill="' + skill.id + '" data-role="' + role.id + '" data-tip="' + role.name + " · " + skill.name + ": " + share + "% current, " + (subset.length - current) + " missing" + '">' + share + "%</button></td>";
      });
      html += "</tr>";
    });
    html += "</tbody>";
    document.getElementById("matrix").innerHTML = html;
  }

  function renderPeople(rows) {
    var body = document.getElementById("people");
    body.innerHTML = "";
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="5">No people match these filters.</td></tr>';
      return;
    }
    rows.forEach(function (p) {
      var tr = document.createElement("tr");
      tr.className = "people-row";
      tr.tabIndex = 0;
      tr.innerHTML = "<td>" + p.name + "</td><td>" + p.siteName + "</td><td>" + p.roleName + "</td><td>" + labelStatus(p.status) + "</td><td>" + p.days + "</td>";
      tr.addEventListener("click", function () { openPerson(p); });
      tr.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPerson(p); } });
      body.appendChild(tr);
    });
  }

  function holeSite(rows, skillId) {
    var worst = null;
    data.sites.forEach(function (site) {
      var subset = rows.filter(function (p) { return p.site === site.id; });
      if (!subset.length) return;
      var missing = subset.filter(function (p) { return !p.certs[skillId]; }).length;
      var share = missing / subset.length;
      if (!worst || share > worst.share) worst = { name: site.name, missing: missing, share: share };
    });
    return worst;
  }

  function renderActions(rows) {
    if (!rows.length) {
      document.getElementById("actions").innerHTML = action("Widen the view", "No one matches the current filters. Clear a filter to see the sample set again.");
      return;
    }
    var overdue = rows.filter(function (p) { return p.status === "overdue"; });
    var slow = rows.filter(function (p) { return p.status !== "ready" && p.days > p.target; });
    var deviceHole = rows.filter(function (p) { return !p.certs.device; });
    var html = "";
    if (overdue.length) html += action("Clear overdue certifications", overdue.length + " people in this view cannot take a full assignment until the annual recert is current.", "overdue");
    if (deviceHole.length) {
      var site = holeSite(rows, "device");
      var sitesInView = {};
      rows.forEach(function (p) { sitesInView[p.site] = true; });
      var siteNote = site && site.missing && Object.keys(sitesInView).length > 1
        ? ". The heaviest gap is " + site.name + " (" + site.missing + ")."
        : ".";
      html += action("Run a device-check clinic", deviceHole.length + " people in this view are missing a current device check" + siteNote, "device");
    }
    if (slow.length) html += action("Pair coaches to slow starts", slow.length + " people are still not ready and past the role target. Open a person to see the assigned coach.");
    if (!html) html = action("Hold the current plan", "This view is inside the ready-to-work band. Keep the weekly check on overdue recerts.");
    document.getElementById("actions").innerHTML = html;
    document.querySelectorAll(".action[data-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var jump = btn.getAttribute("data-jump");
        if (jump === "overdue") {
          filters.status = "overdue";
          document.getElementById("f-status").value = "overdue";
        }
        if (jump === "device") {
          filters.skill = "device";
        }
        render();
      });
    });
  }
  function action(title, text, jump) {
    if (!jump) return '<div class="action"><strong>' + title + "</strong><span>" + text + "</span></div>";
    return '<button type="button" class="action" data-jump="' + jump + '"><strong>' + title + "</strong><span>" + text + "</span></button>";
  }

  function sparkline(history) {
    var w = 320, h = 78, step = w / 12;
    var bars = history.map(function (ready, i) {
      var label = ready === null ? "not started" : ready ? "ready" : "not ready";
      var bh = ready === null ? 4 : ready ? 40 : 16;
      var fill = ready === null ? "#243444" : ready ? "#3dbeb0" : "#6d7f90";
      return '<rect x="' + (i * step + 3) + '" y="' + (52 - bh) + '" width="' + (step - 6) + '" height="' + bh + '" fill="' + fill + '"><title>Week ' + (i + 1) + ": " + label + "</title></rect>" +
        '<text x="' + (i * step + step / 2) + '" y="70" text-anchor="middle" fill="#9aabba" font-size="9">W' + (i + 1) + "</text>";
    }).join("");
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Weekly ready-to-work history">' + bars + "</svg>";
  }

  function openPerson(p) {
    var dialog = document.getElementById("person");
    document.getElementById("person-title").textContent = p.name;
    var chips = data.skills.map(function (s) {
      return '<span class="chip ' + (p.certs[s.id] ? "ok" : "gap") + '">' + s.name + " · " + (p.certs[s.id] ? "current" : "not current") + "</span>";
    }).join("");
    document.getElementById("person-body").innerHTML =
      "<p>" + p.roleName + " · " + p.siteName + " · " + p.cohortName + "</p>" +
      "<p>Status: " + labelStatus(p.status) + ". Course: " + (p.courseComplete ? "complete" : "not complete") + ".</p>" +
      "<p>Days since start: " + p.days + ". Role target: " + p.target + " days." +
      (p.daysToReady != null ? " Days to ready: " + p.daysToReady + "." : " Not ready yet.") + "</p>" +
      "<p>" + (p.status === "ready" ? "Signed off by " : "Coach: ") + p.coach + "</p>" +
      '<div class="chips">' + chips + "</div>" +
      '<p class="note">Ready-to-work by week. A short gray bar is a week this person had started and was not ready. A flat mark is before the start week.</p>' +
      sparkline(p.history);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function render() {
    var rows = filtered();
    var bits = [];
    if (filters.site !== "all") bits.push(data.sites.filter(function (s) { return s.id === filters.site; })[0].name);
    if (filters.role !== "all") bits.push(data.roles.filter(function (s) { return s.id === filters.role; })[0].name);
    if (filters.cohort !== "all") bits.push(data.cohorts.filter(function (s) { return s.id === filters.cohort; })[0].name);
    if (filters.status !== "all") bits.push(labelStatus(filters.status));
    if (filters.skill) bits.push("missing " + skillName(filters.skill));
    document.getElementById("filter-note").textContent = rows.length + (rows.length === 1 ? " person" : " people") + (bits.length ? " · " + bits.join(" · ") : " · full sample set");
    renderKpis(rows);
    renderTrend(rows);
    renderCohorts(rows);
    renderSites(rows);
    renderMatrix(rows);
    renderPeople(rows);
    renderActions(rows);
    document.querySelectorAll(".pt, .matrix button, .site-bar").forEach(function (el) {
      el.addEventListener("mousemove", function (e) { showTip(e, el.getAttribute("data-tip")); });
      el.addEventListener("mouseleave", hideTip);
      el.addEventListener("focus", function (e) { showTip(e, el.getAttribute("data-tip")); });
      el.addEventListener("blur", hideTip);
    });
    document.querySelectorAll(".matrix button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filters.role = btn.dataset.role;
        filters.skill = btn.dataset.skill;
        document.getElementById("f-role").value = filters.role;
        render();
      });
    });
    document.querySelectorAll(".cohort-bar").forEach(function (bar) {
      bar.addEventListener("click", function () {
        filters.cohort = bar.getAttribute("data-cohort");
        document.getElementById("f-cohort").value = filters.cohort;
        render();
      });
    });
    document.querySelectorAll(".site-bar").forEach(function (bar) {
      bar.addEventListener("click", function () {
        filters.site = bar.getAttribute("data-site");
        document.getElementById("f-site").value = filters.site;
        render();
      });
    });
  }

  ["site", "role", "cohort", "status"].forEach(function (key) {
    document.getElementById("f-" + key).addEventListener("change", function () {
      filters[key] = this.value;
      if (key === "role") filters.skill = null;
      render();
    });
  });
  document.getElementById("clear-filters").addEventListener("click", function () {
    filters = { site: "all", role: "all", cohort: "all", status: "all", skill: null };
    document.getElementById("f-site").value = "all";
    document.getElementById("f-role").value = "all";
    document.getElementById("f-cohort").value = "all";
    document.getElementById("f-status").value = "all";
    var person = document.getElementById("person");
    if (person.open) person.close();
    render();
  });
  document.getElementById("close-person").addEventListener("click", function () {
    document.getElementById("person").close();
  });
  document.getElementById("open-about").addEventListener("click", function () {
    document.getElementById("about").showModal();
  });
  render();
})();

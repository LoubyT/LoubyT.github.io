(function () {
  var data = window.TRAINING_DESK;
  var filters = { site: "all", role: "all", cohort: "all", status: "all", skill: null };
  var search = "";
  var tip = document.getElementById("tooltip");
  var live = document.getElementById("live");
  var lastFocus = null;
  var trendCursor = { series: 0, week: 11 };
  var cohortCursor = 0;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var showAllPeople = false;
  var weekOpen = false;
  var dueWindow = data.recertWindowDays || 21;

  function pct(n, d) { return d ? Math.round((n / d) * 100) : 0; }
  function median(values) {
    if (!values.length) return null;
    var sorted = values.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function skillName(id) {
    var skill = data.skills.filter(function (s) { return s.id === id; })[0];
    return skill ? skill.name : id;
  }
  function siteById(id) { return data.sites.filter(function (s) { return s.id === id; })[0]; }
  function roleById(id) { return data.roles.filter(function (s) { return s.id === id; })[0]; }
  function cohortById(id) { return data.cohorts.filter(function (s) { return s.id === id; })[0]; }
  function dueSoon(p) { return p.certs.recert && p.recertDueIn >= 0 && p.recertDueIn <= dueWindow; }
  function waitingCoach(p) { return p.status === "coaching" && p.courseComplete; }
  function labelStatus(status) {
    if (status === "ready") return "Ready to work";
    if (status === "coaching") return "Waiting on coach";
    if (status === "gap") return "Certification gap";
    if (status === "overdue") return "Overdue recert";
    return status;
  }
  function skillGaps(p) {
    return p.missing.filter(function (id) { return id !== "recert"; }).map(skillName);
  }
  function recertLine(p) {
    if (!p.certs.recert) return "Annual recert lapsed " + Math.abs(p.recertDueIn) + " days ago";
    if (dueSoon(p)) return "Annual recert due in " + p.recertDueIn + " days";
    return "Annual recert current for " + p.recertDueIn + " more days";
  }
  function why(p) {
    if (p.status === "ready") {
      var late = p.daysToReady > p.target ? ", " + (p.daysToReady - p.target) + " days past the role target" : "";
      return "Signed off in " + p.daysToReady + " days" + late;
    }
    var holds = [];
    if (!p.courseComplete) holds.push("Course not finished");
    if (!p.certs.recert) holds.push(p.lapseWeek ? "Was ready, recert lapsed" : "Annual recert not current");
    if (skillGaps(p).length) holds.push("Missing " + skillGaps(p).join(", "));
    if (p.status === "coaching") holds.push(p.days > p.target ? "Past the " + p.target + "-day target" : "Waiting on coach sign-off");
    return holds.join(". ") || "Waiting on coach sign-off";
  }
  function nextStep(p) {
    if (p.status === "ready" && dueSoon(p)) {
      return "Keep this person on a full assignment and book the annual recert before day " + p.recertDueIn + ".";
    }
    if (p.status === "ready") return "Cleared for a full assignment. Keep the annual recert on the calendar.";
    var steps = [];
    if (!p.courseComplete) steps.push("finish the core course");
    if (!p.certs.recert) steps.push("bring the annual recert current");
    if (skillGaps(p).length) steps.push("complete " + skillGaps(p).join(" and "));
    if (p.status === "coaching" || steps.length) steps.push("book an observed shift with " + p.coach);
    return "To return this person to a full assignment, " + steps.join(", then ") + ".";
  }
  function statusRank(p) {
    if (p.status === "overdue") return 0;
    if (p.status === "gap") return 1;
    if (p.status === "coaching") return 2;
    return 3;
  }
  function sortPeople(rows) {
    return rows.slice().sort(function (a, b) {
      var rank = statusRank(a) - statusRank(b);
      if (rank) return rank;
      var aLate = a.status !== "ready" && a.days > a.target ? 0 : 1;
      var bLate = b.status !== "ready" && b.days > b.target ? 0 : 1;
      if (aLate !== bLate) return aLate - bLate;
      if (a.status !== "ready" && b.status !== "ready" && b.days !== a.days) return b.days - a.days;
      return a.name.localeCompare(b.name);
    });
  }

  function matches(p, except) {
    except = except || {};
    if (!except.site && filters.site !== "all" && p.site !== filters.site) return false;
    if (!except.role && filters.role !== "all" && p.role !== filters.role) return false;
    if (!except.cohort && filters.cohort !== "all" && p.cohort !== filters.cohort) return false;
    if (!except.status && filters.status === "ready" && p.status !== "ready") return false;
    if (!except.status && filters.status === "blocked" && p.status === "ready") return false;
    if (!except.status && filters.status === "coaching" && p.status !== "coaching") return false;
    if (!except.status && filters.status === "gap" && p.status !== "gap") return false;
    if (!except.status && filters.status === "overdue" && p.status !== "overdue") return false;
    if (!except.status && filters.status === "due" && !dueSoon(p)) return false;
    if (!except.skill && filters.skill && p.certs[filters.skill]) return false;
    return true;
  }
  function filtered() { return sortPeople(data.people.filter(function (p) { return matches(p); })); }
  function rowsFor(except) { return data.people.filter(function (p) { return matches(p, except); }); }
  function compareRows(except) {
    return rowsFor(Object.assign({ status: true, skill: true }, except || {}));
  }
  function groupActive() {
    return filters.status !== "all" || !!filters.skill;
  }

  function announce(text) { live.textContent = text; }
  function hideTip() { tip.hidden = true; }
  function placeTip(x, y) {
    var pad = 12;
    var w = tip.offsetWidth || 220;
    var h = tip.offsetHeight || 48;
    var left = Math.min(Math.max(pad, x + 12), window.innerWidth - w - pad);
    var top = y + 14;
    if (top + h > window.innerHeight - pad) top = Math.max(pad, y - h - 12);
    tip.style.left = left + "px";
    tip.style.top = top + "px";
  }
  function showTip(evt, html) {
    tip.hidden = false;
    tip.innerHTML = html;
    var x = evt.clientX;
    var y = evt.clientY;
    if (x == null || (x === 0 && y === 0)) {
      var box = (evt.currentTarget || evt.target).getBoundingClientRect();
      x = box.left + box.width / 2;
      y = box.top;
    }
    placeTip(x, y);
  }
  function tipHtml(title, body) {
    return "<strong>" + title + "</strong>" + body;
  }

  function syncControls() {
    document.getElementById("f-site").value = filters.site;
    document.getElementById("f-role").value = filters.role;
    document.getElementById("f-cohort").value = filters.cohort;
    document.getElementById("f-status").value = filters.status;
  }

  function setFilter(key, value, toggle) {
    if (toggle && filters[key] === value) filters[key] = key === "skill" ? null : "all";
    else filters[key] = value;
    render();
  }

  function clearFilters() {
    filters = { site: "all", role: "all", cohort: "all", status: "all", skill: null };
    search = "";
    showAllPeople = false;
    document.getElementById("people-search").value = "";
    syncControls();
    var person = document.getElementById("person");
    if (person.open) person.close();
    render();
  }

  function revealPlan() {
    var target = document.getElementById("people-card") || document.getElementById("plan");
    if (target) target.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  }

  function activeBits() {
    var bits = [];
    if (filters.site !== "all") bits.push({ key: "site", label: siteById(filters.site).name });
    if (filters.role !== "all") bits.push({ key: "role", label: roleById(filters.role).name });
    if (filters.cohort !== "all") bits.push({ key: "cohort", label: cohortById(filters.cohort).name });
    if (filters.status === "blocked") bits.push({ key: "status", label: "Not ready" });
    else if (filters.status === "due") bits.push({ key: "status", label: "Recert due in 21 days" });
    else if (filters.status !== "all") bits.push({ key: "status", label: labelStatus(filters.status) });
    if (filters.skill) bits.push({ key: "skill", label: "Missing " + skillName(filters.skill) });
    return bits;
  }

  function renderChips() {
    var bits = activeBits();
    var row = document.getElementById("chip-row");
    if (!bits.length) {
      row.hidden = true;
      row.innerHTML = "";
      return;
    }
    row.hidden = false;
    row.innerHTML = bits.map(function (bit) {
      return '<button type="button" class="chip-btn" data-clear="' + bit.key + '">' + bit.label + "<span>Remove</span></button>";
    }).join("");
    row.querySelectorAll("[data-clear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-clear");
        filters[key] = key === "skill" ? null : "all";
        syncControls();
        render();
      });
    });
  }

  function worstSite(rows) {
    var worst = null;
    data.sites.forEach(function (site) {
      var subset = rows.filter(function (p) { return p.site === site.id; });
      if (!subset.length) return;
      var ready = subset.filter(function (p) { return p.status === "ready"; }).length;
      var share = ready / subset.length;
      if (!worst || share < worst.share - 0.001 || (Math.abs(share - worst.share) < 0.001 && subset.length - ready > worst.n - worst.ready)) {
        worst = { id: site.id, name: site.name, share: share, ready: ready, n: subset.length };
      }
    });
    return worst;
  }
  function worstSkill(rows) {
    var worst = null;
    data.skills.forEach(function (skill) {
      var missing = rows.filter(function (p) { return !p.certs[skill.id]; }).length;
      if (!worst || missing > worst.missing) worst = { id: skill.id, name: skill.name, missing: missing };
    });
    return worst;
  }
  function holeSite(rows, skillId) {
    var worst = null;
    data.sites.forEach(function (site) {
      var subset = rows.filter(function (p) { return p.site === site.id; });
      if (!subset.length) return;
      var missing = subset.filter(function (p) { return !p.certs[skillId]; }).length;
      if (!worst || missing > worst.missing) worst = { id: site.id, name: site.name, missing: missing, n: subset.length };
    });
    return worst;
  }

  function renderHero(rows) {
    var ready = rows.filter(function (p) { return p.status === "ready"; }).length;
    var blocked = rows.length - ready;
    var headline = document.getElementById("headline");
    var lede = document.getElementById("lede");
    if (!rows.length) {
      headline.textContent = "No one in this view";
      lede.textContent = "Remove a filter to bring the comparison back.";
      return;
    }
    if (groupActive()) {
      headline.textContent = plural(rows.length, "person", "people") + " in this view";
      lede.textContent = ready
        ? ready + " can take a full assignment. " + blocked + " still cannot."
        : "None of these people can take a full assignment yet.";
      return;
    }
    headline.textContent = ready + " of " + rows.length + " can take a full assignment";
    var compare = compareRows({ site: true });
    var site = worstSite(compare);
    var skill = worstSkill(rows);
    var bits = [plural(blocked, "person is", "people are") + " not ready."];
    if (site && filters.site === "all") bits.push(site.name + " is at " + pct(site.ready, site.n) + "% ready.");
    if (skill && skill.missing) bits.push(skill.name + " is the widest certification gap, with " + plural(skill.missing, "person", "people") + " missing it.");
    lede.textContent = bits.join(" ");
  }

  function metric(id, value, label, hint, tone, active) {
    return '<button type="button" class="metric ' + tone + (active ? " is-active" : "") + '" data-metric="' + id + '"><b>' + value + "</b><span>" + label + "</span><p>" + hint + "</p></button>";
  }
  function renderMetrics(rows) {
    var host = document.getElementById("metrics");
    if (!rows.length) {
      host.innerHTML = metric("clear", "—", "No people in this view", "Clear a filter to restore the sample set.", "blocked", false);
      host.querySelector("[data-metric]").addEventListener("click", clearFilters);
      return;
    }
    var ready = rows.filter(function (p) { return p.status === "ready"; }).length;
    var blocked = rows.filter(function (p) { return p.status !== "ready"; }).length;
    var overdue = rows.filter(function (p) { return p.status === "overdue"; }).length;
    var due = rows.filter(dueSoon).length;
    var past = rows.filter(function (p) { return p.status !== "ready" && p.days > p.target; }).length;
    var readyDays = rows.filter(function (p) { return p.status === "ready" && p.daysToReady != null; }).map(function (p) { return p.daysToReady; });
    var days = median(readyDays);
    var blockedHint = !blocked
      ? "Everyone in this view can take a full assignment."
      : past === blocked
        ? "All " + blocked + " are already past the role target."
        : past + " of them are already past the role target.";
    host.innerHTML =
      metric("ready", pct(ready, rows.length) + "%", "Ready to work", ready + " of " + rows.length + " can take a full assignment.", "ready", filters.status === "ready") +
      metric("blocked", String(blocked), "Not ready", blockedHint, "blocked", filters.status === "blocked") +
      metric("overdue", String(overdue), "Overdue recert", overdue ? "These people cannot take a full assignment until the annual recert is current." : "No overdue recerts in this view.", "risk", filters.status === "overdue") +
      metric("due", String(due), "Recert due in 21 days", due ? "Current now, and due soon enough to book this month." : "No recerts in this view expire within 21 days.", "risk", filters.status === "due");
    host.querySelectorAll("[data-metric]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-metric");
        filters.skill = null;
        if (id === "ready") filters.status = filters.status === "ready" ? "all" : "ready";
        if (id === "blocked") filters.status = filters.status === "blocked" ? "all" : "blocked";
        if (id === "overdue") filters.status = filters.status === "overdue" ? "all" : "overdue";
        if (id === "due") filters.status = filters.status === "due" ? "all" : "due";
        render();
        revealPlan();
      });
    });
    var daysNote = document.getElementById("cohort-note");
    if (daysNote && days != null) {
      daysNote.setAttribute("data-median", String(days));
    }
  }

  function emptyBlock(message) {
    return '<div class="empty"><p>' + message + '</p><div class="empty-actions"><button type="button" class="btn" data-clear-all>Clear filters</button></div></div>';
  }

  function chartSize() {
    var phone = window.innerWidth < 860;
    return phone
      ? { width: 360, height: 248, padL: 38, padR: 28, padT: 18, padB: 38, font: 12, endLabels: true }
      : { width: 640, height: 268, padL: 48, padR: 72, padT: 20, padB: 40, font: 12, endLabels: true };
  }

  function renderTrend() {
    var host = document.getElementById("chart-trend");
    var compare = compareRows({ cohort: true });
    if (!compare.length) {
      host.innerHTML = emptyBlock("No people remain for this comparison.");
      bindEmpty(host);
      return;
    }
    var colors = { sep: "#3dbeb0", oct: "#e0b15a", nov: "#e07a6a" };
    var series = data.cohorts.map(function (cohort) {
      var subset = compare.filter(function (p) { return p.cohort === cohort.id; });
      var points = [];
      for (var w = 1; w <= 12; w++) {
        if (!subset.length || w < cohort.startWeek) {
          points.push(null);
          continue;
        }
        var ready = subset.filter(function (p) { return p.history[w - 1]; }).length;
        points.push({ week: w, ready: pct(ready, subset.length), count: ready, n: subset.length });
      }
      return { id: cohort.id, name: cohort.short, color: colors[cohort.id], points: points, n: subset.length };
    }).filter(function (item) { return item.n && item.points.some(Boolean); });
    var size = chartSize();
    var width = size.width, height = size.height, padL = size.padL, padR = size.padR, padT = size.padT, padB = size.padB;
    var x = function (i) { return padL + (i * (width - padL - padR)) / 11; };
    var y = function (v) { return padT + (1 - v / 100) * (height - padT - padB); };
    var svg = '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-hidden="true">';
    [0, 25, 50, 75, 100].forEach(function (tick) {
      svg += '<line x1="' + padL + '" x2="' + (width - padR) + '" y1="' + y(tick) + '" y2="' + y(tick) + '" stroke="#2a3b4d"/>';
      svg += '<text x="4" y="' + (y(tick) + 4) + '" fill="#9aabba" font-size="' + size.font + '">' + tick + "%</text>";
    });
    svg += '<text x="' + ((padL + width - padR) / 2) + '" y="' + (height - 6) + '" text-anchor="middle" fill="#9aabba" font-size="' + size.font + '">Week of the sample quarter</text>';
    series.forEach(function (item, sIndex) {
      var started = false;
      var line = "";
      var last = null;
      item.points.forEach(function (p, i) {
        if (!p) return;
        line += (started ? "L" : "M") + x(i).toFixed(1) + " " + y(p.ready).toFixed(1) + " ";
        started = true;
        last = { p: p, i: i };
      });
      var selected = filters.cohort === "all" || filters.cohort === item.id;
      svg += '<path class="trend-line" data-cohort="' + item.id + '" d="' + line.trim() + '" fill="none" stroke="transparent" stroke-width="16"/>';
      svg += '<path d="' + line.trim() + '" fill="none" stroke="' + item.color + '" stroke-width="' + (filters.cohort === item.id ? 4 : 3) + '" opacity="' + (selected ? 1 : 0.28) + '" pointer-events="none"/>';
      item.points.forEach(function (p, i) {
        if (!p) return;
        var active = trendCursor.series === sIndex && trendCursor.week === i;
        svg += '<circle class="trend-hit" data-series="' + sIndex + '" data-week="' + i + '" data-cohort="' + item.id + '" cx="' + x(i) + '" cy="' + y(p.ready) + '" r="12" fill="transparent"/>';
        svg += '<circle cx="' + x(i) + '" cy="' + y(p.ready) + '" r="' + (active ? 6 : 4.5) + '" fill="' + item.color + '" opacity="' + (selected ? 1 : 0.28) + '" pointer-events="none"/>';
      });
      if (last && size.endLabels) {
        svg += '<text x="' + (x(last.i) + 6) + '" y="' + (y(last.p.ready) + 4) + '" fill="' + item.color + '" font-size="' + size.font + '" opacity="' + (selected ? 1 : 0.4) + '">' + last.p.ready + "%</text>";
      }
    });
    for (var w = 1; w <= 12; w++) {
      if (window.innerWidth < 860 && w % 2 === 0 && w !== 12) continue;
      svg += '<text x="' + x(w - 1) + '" y="' + (height - 20) + '" text-anchor="middle" fill="#9aabba" font-size="' + size.font + '">W' + w + "</text>";
    }
    svg += "</svg>";
    var legend = '<div class="legend-row">' + series.map(function (item) {
      return '<button type="button" class="legend-btn' + (filters.cohort === item.id ? " is-selected" : "") + '" data-cohort="' + item.id + '"><i style="background:' + item.color + '"></i>' + item.name + "</button>";
    }).join("") + "</div>";
    host.innerHTML = svg + legend;
    host._series = series;
    bindTrend(host, series);
  }

  function bindTrend(host, series) {
    function pointTip(item, p) {
      return tipHtml(item.name + " · week " + p.week, p.ready + "% ready, " + p.count + " of " + p.n + ". Select to focus this cohort.");
    }
    host.querySelectorAll(".trend-hit").forEach(function (el) {
      var item = series[Number(el.getAttribute("data-series"))];
      var point = item.points[Number(el.getAttribute("data-week"))];
      el.addEventListener("mousemove", function (e) { showTip(e, pointTip(item, point)); });
      el.addEventListener("mouseleave", hideTip);
      el.addEventListener("click", function (e) {
        showTip(e, pointTip(item, point));
        setFilter("cohort", item.id, true);
      });
    });
    host.querySelectorAll(".trend-line").forEach(function (el) {
      el.addEventListener("click", function () { setFilter("cohort", el.getAttribute("data-cohort"), true); });
    });
    host.querySelectorAll(".legend-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { setFilter("cohort", btn.getAttribute("data-cohort"), true); });
    });
  }

  function renderCohorts() {
    var host = document.getElementById("chart-cohort");
    var compare = compareRows({ cohort: true });
    if (!compare.length) {
      host.innerHTML = emptyBlock("No people remain for this comparison.");
      bindEmpty(host);
      return;
    }
    var groups = data.cohorts.map(function (c) {
      var subset = compare.filter(function (p) { return p.cohort === c.id; });
      var ready = subset.filter(function (p) { return p.status === "ready"; });
      var stalled = subset.filter(function (p) { return p.status !== "ready"; }).length;
      return {
        id: c.id,
        name: c.short,
        days: median(ready.map(function (p) { return p.daysToReady; })),
        n: ready.length,
        total: subset.length,
        stalled: stalled
      };
    });
    var size = chartSize();
    var width = size.width, height = size.height, padL = size.padL, padB = 58, padT = 28, padR = 16;
    var max = Math.max(24, Math.max.apply(null, groups.map(function (g) { return g.days || 0; })) + 4);
    var svg = '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-hidden="true">';
    [0, 8, 16, 24].forEach(function (tick) {
      if (tick > max) return;
      var yy = padT + (1 - tick / max) * (height - padT - padB);
      svg += '<line x1="' + padL + '" x2="' + (width - padR) + '" y1="' + yy + '" y2="' + yy + '" stroke="#2a3b4d"/>';
      svg += '<text x="6" y="' + (yy + 4) + '" fill="#9aabba" font-size="' + size.font + '">' + tick + "</text>";
    });
    var role = filters.role !== "all" ? roleById(filters.role) : null;
    var cohortNote = document.getElementById("cohort-note");
    if (cohortNote) {
      cohortNote.textContent = role
        ? "Median days from start to coach sign-off, among people who are ready now. The gold line is the " + role.target + "-day target for " + role.name + ". People still not ready are counted under each bar."
        : "Median days from start to coach sign-off, among people who are ready now. Role targets run from 8 days for front desk to 18 days for field clinicians. People still not ready are counted under each bar.";
    }
    if (role) {
      var ty = padT + (1 - role.target / max) * (height - padT - padB);
      svg += '<line x1="' + padL + '" x2="' + (width - padR) + '" y1="' + ty + '" y2="' + ty + '" stroke="#e0b15a" stroke-dasharray="4 4"/>';
      svg += '<text x="' + (width - padR) + '" y="16" text-anchor="end" fill="#e0b15a" font-size="' + size.font + '">Target ' + role.target + " days</text>";
    } else {
      svg += '<text x="' + (width - padR) + '" y="16" text-anchor="end" fill="#e0b15a" font-size="' + size.font + '">Role targets 8–18 days</text>';
    }
    groups.forEach(function (g, i) {
      var bw = size.endLabels ? 78 : 52;
      var slot = (width - padL - padR) / 3;
      var x = padL + slot * i + (slot - bw) / 2;
      var days = g.days || 0;
      var bh = g.days == null ? 0 : (days / max) * (height - padT - padB);
      var y = height - padB - bh;
      var selected = filters.cohort === g.id;
      var dim = filters.cohort !== "all" && !selected;
      var fill = g.days == null ? "#2a3b4d" : selected ? "#e0b15a" : "#3dbeb0";
      if (g.days == null) {
        svg += '<rect class="cohort-bar" data-cohort="' + g.id + '" data-index="' + i + '" x="' + x + '" y="' + (height - padB - 10) + '" width="' + bw + '" height="10" rx="4" fill="#2a3b4d" opacity="' + (dim ? 0.4 : 1) + '"/>';
      } else {
        svg += '<rect class="cohort-bar" data-cohort="' + g.id + '" data-index="' + i + '" x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(bh, 2) + '" rx="4" fill="' + fill + '" opacity="' + (dim ? 0.4 : 1) + '"/>';
      }
      svg += '<text x="' + (x + bw / 2) + '" y="' + (height - 32) + '" text-anchor="middle" fill="#e8eef4" font-size="' + (size.font + 1) + '">' + g.name + "</text>";
      svg += '<text x="' + (x + bw / 2) + '" y="' + (height - 14) + '" text-anchor="middle" fill="#9aabba" font-size="' + size.font + '">' + (g.days == null ? "None ready" : g.days + "d · " + g.stalled + " not ready") + "</text>";
    });
    svg += "</svg>";
    host.innerHTML = svg;
    host._groups = groups;
    host.querySelectorAll(".cohort-bar").forEach(function (bar) {
      var g = groups[Number(bar.getAttribute("data-index"))];
      var html = tipHtml(g.name, (g.days == null ? "Nobody is ready yet" : "Median " + g.days + " days") + ". " + g.n + " ready, " + g.stalled + " not ready. Select to focus this cohort.");
      bar.addEventListener("mousemove", function (e) { showTip(e, html); });
      bar.addEventListener("mouseleave", hideTip);
      bar.addEventListener("click", function (e) {
        showTip(e, html);
        setFilter("cohort", g.id, true);
      });
    });
  }

  function renderSites() {
    var host = document.getElementById("chart-site");
    var compare = compareRows({ site: true });
    if (!compare.length) {
      host.innerHTML = emptyBlock("No people remain for this comparison.");
      bindEmpty(host);
      return;
    }
    host.innerHTML = data.sites.map(function (site) {
      var subset = compare.filter(function (p) { return p.site === site.id; });
      var ready = subset.filter(function (p) { return p.status === "ready"; }).length;
      var share = pct(ready, subset.length);
      var selected = filters.site === site.id;
      var dim = filters.site !== "all" && !selected;
      var cls = "site-bar" + (selected ? " is-selected" : "") + (dim ? " is-dim" : "");
      return '<button type="button" class="' + cls + '" data-site="' + site.id + '">' +
        "<span>" + site.name + "<small>" + (subset.length ? ready + " of " + subset.length + " ready" : "No people") + "</small><small>" + site.coach + "</small></span>" +
        '<span class="site-track"><span class="site-fill" style="width:' + (subset.length ? share : 0) + '%"></span></span>' +
        "<b>" + (subset.length ? share + "%" : "—") + "</b></button>";
    }).join("");
    host.querySelectorAll(".site-bar").forEach(function (bar) {
      var site = siteById(bar.getAttribute("data-site"));
      var subset = compare.filter(function (p) { return p.site === site.id; });
      var ready = subset.filter(function (p) { return p.status === "ready"; }).length;
      bar.setAttribute("aria-label", site.name + (subset.length ? ", " + pct(ready, subset.length) + "% ready, " + ready + " of " + subset.length : ", no people") + ". Coach: " + site.coach);
      var html = tipHtml(site.name, subset.length ? pct(ready, subset.length) + "% ready, " + ready + " of " + subset.length + ". Coach: " + site.coach + ". Select to focus this site." : "No people in this comparison.");
      bar.addEventListener("mousemove", function (e) { showTip(e, html); });
      bar.addEventListener("mouseleave", hideTip);
      bar.addEventListener("focus", function (e) { showTip(e, html); });
      bar.addEventListener("blur", hideTip);
      bar.addEventListener("click", function (e) {
        showTip(e, html);
        setFilter("site", site.id, true);
      });
    });
  }

  function cellButton(role, skill, subset, selected) {
    if (!subset.length) return '<span class="matrix-empty">—</span>';
    var current = subset.filter(function (p) { return p.certs[skill.id]; }).length;
    var missing = subset.length - current;
    var share = pct(current, subset.length);
    var tone = share >= 85 ? "good" : share >= 70 ? "watch" : "risk";
    return '<button type="button" class="cell ' + tone + (selected ? " is-selected" : "") + '" data-skill="' + skill.id + '" data-role="' + role.id + '" aria-label="' + role.name + ", " + skill.name + ", " + share + "% current, " + missing + " missing of " + subset.length + '">' +
      share + "%<small>" + missing + " missing · n=" + subset.length + "</small></button>";
  }

  function bindMatrixButtons(root, compare) {
    root.querySelectorAll("[data-skill]").forEach(function (btn) {
      var role = roleById(btn.dataset.role);
      var skill = data.skills.filter(function (s) { return s.id === btn.dataset.skill; })[0];
      var subset = compare.filter(function (p) { return p.role === role.id; });
      var current = subset.filter(function (p) { return p.certs[skill.id]; }).length;
      var html = tipHtml(role.name + " · " + skill.name, pct(current, subset.length) + "% current, " + (subset.length - current) + " missing of " + subset.length + ". Select to open the people missing it.");
      btn.addEventListener("mousemove", function (e) { showTip(e, html); });
      btn.addEventListener("mouseleave", hideTip);
      btn.addEventListener("focus", function (e) { showTip(e, html); });
      btn.addEventListener("blur", hideTip);
      btn.addEventListener("click", function (e) {
        showTip(e, html);
        filters.role = role.id;
        filters.skill = skill.id;
        filters.status = "all";
        render();
        announce(role.name + ", missing " + skill.name);
        revealPlan();
      });
    });
  }

  function renderMatrix() {
    var compare = compareRows({ role: true, skill: true });
    var html = "<thead><tr><th>Role</th>";
    data.skills.forEach(function (s) { html += "<th>" + s.name + "</th>"; });
    html += "</tr></thead><tbody>";
    var cards = "";
    data.roles.forEach(function (role) {
      var subset = compare.filter(function (p) { return p.role === role.id; });
      html += "<tr><th>" + role.name + "</th>";
      cards += '<article class="role-card"><h3>' + role.name + "</h3><div class=\"skill-grid\">";
      data.skills.forEach(function (skill) {
        var selected = filters.role === role.id && filters.skill === skill.id;
        html += "<td>" + cellButton(role, skill, subset, selected) + "</td>";
        if (!subset.length) cards += '<span class="matrix-empty">' + skill.name + " —</span>";
        else {
          var current = subset.filter(function (p) { return p.certs[skill.id]; }).length;
          var missing = subset.length - current;
          var share = pct(current, subset.length);
          var tone = share >= 85 ? "good" : share >= 70 ? "watch" : "risk";
          cards += '<button type="button" class="skill-pill ' + tone + (selected ? " is-selected" : "") + '" data-skill="' + skill.id + '" data-role="' + role.id + '" aria-label="' + role.name + ", " + skill.name + ", " + share + "% current, " + missing + " missing of " + subset.length + '">' +
            skill.name + "<small>" + share + "% · " + missing + " missing · n=" + subset.length + "</small></button>";
        }
      });
      html += "</tr>";
      cards += "</div></article>";
    });
    html += "</tbody>";
    document.getElementById("matrix").innerHTML = html;
    document.getElementById("matrix-cards").innerHTML = cards;
    bindMatrixButtons(document.getElementById("matrix"), compare);
    bindMatrixButtons(document.getElementById("matrix-cards"), compare);
  }

  function visiblePeople(rows) {
    var q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(function (p) {
      return (p.name + " " + p.siteName + " " + p.roleName + " " + p.coach + " " + labelStatus(p.status)).toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderPeople(rows) {
    var list = visiblePeople(rows);
    var body = document.getElementById("people");
    var cards = document.getElementById("people-cards");
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="6">No people match these filters.</td></tr>';
      cards.innerHTML = emptyBlock("No people match these filters.");
      bindEmpty(cards);
      return;
    }
    if (!list.length) {
      body.innerHTML = '<tr><td colspan="6">No names match that search.</td></tr>';
      cards.innerHTML = '<p class="empty">No names match that search.</p>';
      return;
    }
    body.innerHTML = "";
    cards.innerHTML = "";
    var phoneCap = window.innerWidth < 860 && !showAllPeople && !search.trim() && list.length > 8;
    var cardList = phoneCap ? list.slice(0, 8) : list;
    list.forEach(function (p, index) {
      var tr = document.createElement("tr");
      tr.className = "people-row";
      tr.tabIndex = index === 0 ? 0 : -1;
      tr.innerHTML = "<td>" + p.name + "</td><td>" + p.siteName + "</td><td>" + p.coach + "</td><td>" + labelStatus(p.status) + "</td><td>" + why(p) + "</td><td>" + p.days + " / " + p.target + "</td>";
      tr.addEventListener("click", function () { openPerson(p, tr); });
      tr.addEventListener("keydown", function (e) { onPeopleKey(e, body, index, list); });
      body.appendChild(tr);
    });
    cardList.forEach(function (p, index) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "person-card";
      card.setAttribute("role", "listitem");
      card.tabIndex = index === 0 ? 0 : -1;
      card.innerHTML = "<strong>" + p.name + "</strong><span>" + p.roleName + " · " + p.siteName + " · " + p.coach + "</span>" +
        '<span class="status-pill ' + p.status + '">' + labelStatus(p.status) + '</span><span class="why-line">' + why(p) + "</span>";
      card.addEventListener("click", function () { openPerson(p, card); });
      card.addEventListener("keydown", function (e) { onPeopleKey(e, cards, index, cardList); });
      cards.appendChild(card);
    });
    if (phoneCap) {
      var more = document.createElement("button");
      more.type = "button";
      more.className = "btn";
      more.textContent = "Show all " + list.length + " people";
      more.addEventListener("click", function () {
        showAllPeople = true;
        renderPeople(filtered());
      });
      cards.appendChild(more);
    }
  }

  function onPeopleKey(e, host, index, list) {
    var items = host.querySelectorAll(".people-row, .person-card");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      var next = e.key === "ArrowDown" ? Math.min(items.length - 1, index + 1) : Math.max(0, index - 1);
      items[index].tabIndex = -1;
      items[next].tabIndex = 0;
      items[next].focus();
    }
    if (e.key === "Home") {
      e.preventDefault();
      items[index].tabIndex = -1;
      items[0].tabIndex = 0;
      items[0].focus();
    }
    if (e.key === "End") {
      e.preventDefault();
      items[index].tabIndex = -1;
      items[items.length - 1].tabIndex = 0;
      items[items.length - 1].focus();
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPerson(list[index], items[index]);
    }
  }

  function actionHtml(item, index) {
    var active = item.active ? " is-active" : "";
    return '<button type="button" class="action' + active + '" data-jump="' + item.id + '"><strong><span class="rank">' + (index + 1) + "</span>" + item.title + "</strong><span>" + item.text + "</span><small>" + item.meta + "</small></button>";
  }

  function withTarget(item, day) {
    item.meta = "Target: " + day + ", week 12. " + item.meta;
    return item;
  }

  function buildActions(rows) {
    var compare = compareRows();
    var source = groupActive() ? rows : compare;
    var overdue = source.filter(function (p) { return p.status === "overdue"; });
    var due = source.filter(dueSoon);
    var deviceHole = source.filter(function (p) { return !p.certs.device; });
    var docsHole = source.filter(function (p) { return !p.certs.docs; });
    var waiting = source.filter(waitingCoach);
    var courseOpen = source.filter(function (p) { return !p.courseComplete; });
    var items = [];
    if (overdue.length) {
      items.push(withTarget({
        id: "overdue",
        score: 100 + overdue.length,
        title: "Recover overdue recerts",
        text: plural(overdue.length, "person", "people") + " cannot take a full assignment until the annual recert is current.",
        meta: "Owner: site coaches. Done when the overdue recert count is back to zero.",
        active: filters.status === "overdue"
      }, "Wednesday"));
    }
    if (deviceHole.length) {
      var site = holeSite(source, "device");
      var siteNote = "";
      if (site && site.missing && filters.site === "all") {
        siteNote = deviceHole.length === 1
          ? " That person is at " + site.name + "."
          : " " + site.missing + " of them are at " + site.name + ".";
      }
      var deviceOwner = filters.site !== "all" ? siteById(filters.site).coach : (site && site.missing ? siteById(site.id).coach : "site coaches");
      items.push(withTarget({
        id: "device",
        score: 80 + deviceHole.length,
        title: "Run a device-check clinic",
        text: plural(deviceHole.length, "person", "people") + (deviceHole.length === 1 ? " is" : " are") + " missing a current device check." + siteNote,
        meta: "Owner: " + deviceOwner + ". Done when every device check in this group is current.",
        active: filters.skill === "device"
      }, "Thursday"));
    }
    if (waiting.length) {
      var over = data.sites.filter(function (site) {
        if (filters.site !== "all" && filters.site !== site.id) return false;
        var load = compare.filter(function (p) { return p.site === site.id && waitingCoach(p); }).length;
        return load > site.signoffSlots;
      });
      var capNote = over.length ? " " + over.map(function (s) { return s.coach; }).join(" and ") + " " + (over.length === 1 ? "is" : "are") + " over this week's sign-off slots." : "";
      items.push(withTarget({
        id: "coaching",
        score: 70 + waiting.length,
        title: "Book observed sign-off shifts",
        text: plural(waiting.length, "person has", "people have") + " current certifications and still need a coach sign-off." + capNote,
        meta: "Owner: site coaches. Done when those people have a coach sign-off and can take a full assignment.",
        active: filters.status === "coaching"
      }, "Friday"));
    }
    if (due.length) {
      var dueReady = due.filter(function (p) { return p.status === "ready"; }).length;
      var dueNot = due.length - dueReady;
      var dueText;
      if (!dueNot) dueText = plural(due.length, "person", "people") + " can work today and will lose that clearance if the annual recert lapses.";
      else if (!dueReady) dueText = plural(due.length, "person", "people") + " already cannot take a full assignment, and the annual recert is due within 21 days.";
      else dueText = dueReady + " can work today. " + dueNot + " already cannot. All " + due.length + " need the annual recert booked within 21 days.";
      items.push(withTarget({
        id: "due",
        score: 60 + due.length,
        title: "Schedule recerts due in 21 days",
        text: dueText,
        meta: "Owner: training lead with site coaches. Done when every recert due in 21 days has a booked date.",
        active: filters.status === "due"
      }, "Friday"));
    }
    if (docsHole.length) {
      items.push(withTarget({
        id: "docs",
        score: 50 + docsHole.length,
        title: "Clear documentation checks",
        text: plural(docsHole.length, "person", "people") + (docsHole.length === 1 ? " still needs" : " still need") + " a current documentation check.",
        meta: "Owner: site coaches. Done when every documentation check in this group is current.",
        active: filters.skill === "docs"
      }, "Friday"));
    }
    if (courseOpen.length) {
      items.push(withTarget({
        id: "course",
        score: 40 + courseOpen.length,
        title: "Finish open courses",
        text: plural(courseOpen.length, "person has", "people have") + " not finished the core course.",
        meta: "Owner: site coaches. Done when every person in this view has finished the core course.",
        active: false
      }, "Friday"));
    }
    if (filters.site === "all" && !groupActive()) {
      var west = compare.filter(function (p) { return p.site === "west"; });
      if (west.length) {
        var westReady = west.filter(function (p) { return p.status === "ready"; }).length;
        if (pct(westReady, west.length) <= 35) {
          items.push(withTarget({
            id: "west",
            score: 120,
            title: "Brief West clinic first",
            text: "West clinic is at " + pct(westReady, west.length) + "% ready. Device check and recert are the two largest gaps.",
            meta: "Owner: Owen Blake with the West operations partner. Done when the West ready-to-work rate moves up after the clinic and recert recovery.",
            active: false
          }, "Monday"));
        }
      }
    }
    var overloaded = data.sites.filter(function (site) {
      if (filters.site !== "all" && filters.site !== site.id) return false;
      var subset = compare.filter(function (p) { return p.site === site.id; });
      var waitingCount = subset.filter(waitingCoach).length;
      var clinicCount = subset.filter(function (p) { return !p.certs.device || !p.certs.recert || dueSoon(p); }).length;
      return waitingCount > site.signoffSlots || clinicCount > site.clinicSlots;
    });
    if (overloaded.length && !groupActive()) {
      items.push(withTarget({
        id: "capacity",
        score: 115,
        title: "Rebalance coach load this week",
        text: overloaded.map(function (site) {
          var subset = compare.filter(function (p) { return p.site === site.id; });
          var waitingCount = subset.filter(waitingCoach).length;
          var clinicCount = subset.filter(function (p) { return !p.certs.device || !p.certs.recert || dueSoon(p); }).length;
          var bits = [];
          if (clinicCount > site.clinicSlots) bits.push(clinicCount + " clinic checks against " + site.clinicSlots + " slots");
          if (waitingCount > site.signoffSlots) bits.push(waitingCount + " sign-offs against " + site.signoffSlots + " slots");
          return site.coach + " has " + bits.join(" and ");
        }).join(". ") + ".",
        meta: "Owner: training lead. Done when this week's clinic and sign-off demand fits the available slots, or the extra work moves to another coach.",
        active: false
      }, "Tuesday"));
    }
    items.sort(function (a, b) { return b.score - a.score; });
    return items;
  }

  function overloadedSite() {
    var compare = compareRows({ site: true });
    var worst = null;
    data.sites.forEach(function (site) {
      var subset = compare.filter(function (p) { return p.site === site.id; });
      var waitingCount = subset.filter(waitingCoach).length;
      var clinicCount = subset.filter(function (p) { return !p.certs.device || !p.certs.recert || dueSoon(p); }).length;
      var over = Math.max(0, clinicCount - site.clinicSlots) + Math.max(0, waitingCount - site.signoffSlots);
      if (over && (!worst || over > worst.over)) worst = { id: site.id, over: over };
    });
    return worst ? worst.id : "west";
  }

  function bindJumps(host) {
    host.querySelectorAll(".action[data-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var jump = btn.getAttribute("data-jump");
        filters.skill = null;
        if (jump === "overdue") filters.status = "overdue";
        if (jump === "device") { filters.skill = "device"; filters.status = "all"; }
        if (jump === "docs") { filters.skill = "docs"; filters.status = "all"; }
        if (jump === "coaching") filters.status = "coaching";
        if (jump === "due") filters.status = "due";
        if (jump === "west") filters.site = "west";
        if (jump === "capacity") filters.site = overloadedSite();
        if (jump === "course") filters.status = "blocked";
        render();
        revealPlan();
      });
    });
  }

  function renderActions(rows) {
    var week = document.getElementById("week-actions");
    if (!rows.length && !compareRows().length) {
      week.innerHTML = '<p class="empty">No one matches the current filters.</p>';
      document.getElementById("week-card").classList.remove("is-collapsed");
      return;
    }
    var items = buildActions(rows);
    if (!items.length) {
      week.innerHTML = '<p class="empty">Everyone in this view can take a full assignment. Keep the weekly check on recerts and coach sign-off.</p>';
      document.getElementById("week-card").classList.remove("is-collapsed");
      return;
    }
    week.innerHTML = items.map(actionHtml).join("");
    var phone = window.matchMedia("(max-width: 860px)").matches;
    var card = document.getElementById("week-card");
    if (phone && items.length > 1) {
      var more = document.createElement("button");
      more.type = "button";
      more.className = "btn week-more";
      more.textContent = weekOpen ? "Show fewer moves" : "Show the other " + (items.length - 1) + " moves";
      more.addEventListener("click", function () {
        weekOpen = !weekOpen;
        render();
      });
      week.appendChild(more);
      card.classList.toggle("is-collapsed", !weekOpen);
    } else {
      card.classList.remove("is-collapsed");
    }
    bindJumps(week);
  }

  function capacityLines() {
    var compare = compareRows({ site: true });
    return data.sites.map(function (site) {
      if (filters.site !== "all" && filters.site !== site.id) return null;
      var subset = compare.filter(function (p) { return p.site === site.id; });
      var waiting = subset.filter(waitingCoach).length;
      var clinic = subset.filter(function (p) { return !p.certs.device || !p.certs.recert || dueSoon(p); }).length;
      var over = waiting > site.signoffSlots || clinic > site.clinicSlots;
      return {
        coach: site.coach,
        site: site.name,
        over: over,
        text: site.coach + ", " + site.name + ": " + (over ? "over this week's capacity" : "within this week's capacity") +
          ". Sign-off shifts " + waiting + " of " + site.signoffSlots + ". Clinic checks " + clinic + " of " + site.clinicSlots + "."
      };
    }).filter(Boolean);
  }

  function briefingModel(rows) {
    var ready = rows.filter(function (p) { return p.status === "ready"; }).length;
    var blocked = rows.length - ready;
    var overdue = rows.filter(function (p) { return p.status === "overdue"; }).length;
    var due = rows.filter(dueSoon).length;
    var moves = buildActions(rows).slice(0, 4);
    var capacity = capacityLines();
    var scope = groupActive() || filters.site !== "all" || filters.role !== "all" || filters.cohort !== "all" || filters.status !== "all" || filters.skill
      ? "Current view"
      : "Full sample";
    return {
      scope: scope,
      headline: rows.length ? ready + " of " + rows.length + " can take a full assignment." : "No one matches the current filters.",
      detail: rows.length
        ? blocked + (blocked === 1 ? " person is" : " people are") + " not ready. " + overdue + " overdue recert" + (overdue === 1 ? "" : "s") + ". " + due + " recert" + (due === 1 ? "" : "s") + " due in 21 days."
        : "Clear a filter to restore the weekly picture.",
      moves: moves,
      capacity: capacity
    };
  }

  function briefingText(model) {
    var lines = [
      "Meridian Care · Week 12 briefing · sample data",
      model.scope + ". " + model.headline,
      model.detail,
      "Ready means the course is complete, every certification is current, and a coach has signed the person off.",
      "",
      "This week"
    ];
    if (!model.moves.length) lines.push("Everyone in this view can take a full assignment. Keep the weekly check on recerts and coach sign-off.");
    model.moves.forEach(function (item, i) {
      lines.push((i + 1) + ". " + item.title + ". " + item.text + " " + item.meta);
    });
    lines.push("", "Coach capacity");
    model.capacity.forEach(function (item) { lines.push(item.text); });
    lines.push("", "Fictional sample. These figures are not a live result.");
    return lines.join("\n");
  }

  function renderBriefing(rows) {
    var host = document.getElementById("briefing-body");
    var model = briefingModel(rows);
    host._text = briefingText(model);
    var moves = model.moves.length
      ? "<ol class=\"briefing-list\">" + model.moves.map(function (item) {
          var target = (item.meta.match(/Target: [^.]+\./) || [""])[0];
          var owner = (item.meta.match(/Owner: [^.]+\./) || [""])[0];
          return "<li><strong>" + item.title + ".</strong> " + target + " " + owner + "</li>";
        }).join("") + "</ol>"
      : "<p>Everyone in this view can take a full assignment. Keep the weekly check on recerts and coach sign-off.</p>";
    host.innerHTML =
      "<p><strong>" + model.headline + "</strong> " + model.detail + "</p>" +
      "<p class=\"note\">" + model.scope + " · sample data</p>" +
      "<div class=\"briefing-block\"><h3>This week</h3>" + moves + "</div>" +
      "<div class=\"briefing-block\"><h3>Coach capacity</h3><ul class=\"briefing-list\">" +
      model.capacity.map(function (item) {
        return "<li>" + item.coach + ", " + item.site + ": " + (item.over ? "over this week's capacity" : "within this week's capacity") + ".</li>";
      }).join("") + "</ul></div>";
  }

  function setBriefingStatus(text) {
    var status = document.getElementById("briefing-status");
    status.hidden = false;
    status.textContent = text;
    announce(text);
  }

  function copyBriefing() {
    var text = document.getElementById("briefing-body")._text || "";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        setBriefingStatus("Briefing copied.");
      }).catch(function () {
        fallbackCopy(text);
      });
      return;
    }
    fallbackCopy(text);
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      setBriefingStatus("Briefing copied.");
    } catch (e) {
      setBriefingStatus("Copy failed. Select the briefing text and copy it.");
    }
    document.body.removeChild(area);
  }

  function renderCapacity() {
    var host = document.getElementById("capacity");
    var compare = compareRows({ site: true });
    host.innerHTML = data.sites.map(function (site) {
      if (filters.site !== "all" && filters.site !== site.id) return "";
      var subset = compare.filter(function (p) { return p.site === site.id; });
      var waiting = subset.filter(waitingCoach).length;
      var clinic = subset.filter(function (p) { return !p.certs.device || !p.certs.recert || dueSoon(p); }).length;
      var blocked = subset.filter(function (p) { return p.status !== "ready"; }).length;
      var overSign = waiting > site.signoffSlots;
      var overClinic = clinic > site.clinicSlots;
      var flag = overSign || overClinic ? "over" : "ok";
      var flagText = overSign || overClinic ? "Over this week's capacity" : "Within this week's capacity";
      return '<article class="coach-card"><header><h3>' + site.coach + "</h3><span class=\"cap-flag " + flag + '">' + flagText + "</span></header>" +
        "<p class=\"note\">" + site.name + " · " + blocked + " not ready</p>" +
        '<div class="load"><p>Sign-off shifts needed <b>' + waiting + "</b> · slots <b>" + site.signoffSlots + "</b></p>" +
        "<p>Clinic checks needed <b>" + clinic + "</b> · slots <b>" + site.clinicSlots + "</b></p></div></article>";
    }).join("") || emptyBlock("No coach load for this comparison.");
  }

  function renderExpiring() {
    var host = document.getElementById("expiring");
    var rows = compareRows().filter(dueSoon).sort(function (a, b) { return a.recertDueIn - b.recertDueIn; });
    if (groupActive()) rows = filtered().filter(dueSoon);
    if (!rows.length) {
      host.innerHTML = '<p class="empty">No current recerts in this view expire within 21 days.</p>';
      return;
    }
    host.innerHTML = '<div class="expire-list">' + rows.map(function (p) {
      return '<button type="button" class="expire-row" data-person="' + p.id + '"><strong>' + p.name + '</strong><span>' + p.siteName + " · " + p.coach + " · " + labelStatus(p.status) + '</span><span class="due-soon">Due in ' + p.recertDueIn + " days</span></button>";
    }).join("") + "</div>";
    host.querySelectorAll("[data-person]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var person = data.people.filter(function (p) { return p.id === btn.getAttribute("data-person"); })[0];
        if (person) openPerson(person, btn);
      });
    });
  }

  function sparkline(person) {
    var w = 360, h = 86, step = w / 12;
    var bars = person.path.map(function (state, i) {
      var label = state === "pre" ? "not started" : state === "ready" ? "ready" : state === "lapsed" ? "lapsed" : "in training";
      var bh = state === "pre" ? 6 : state === "ready" ? 42 : state === "lapsed" ? 22 : 16;
      var fill = state === "pre" ? "#243444" : state === "ready" ? "#3dbeb0" : state === "lapsed" ? "#e07a6a" : "#6d7f90";
      return '<rect x="' + (i * step + 3) + '" y="' + (54 - bh) + '" width="' + (step - 6) + '" height="' + bh + '" fill="' + fill + '"><title>Week ' + (i + 1) + ": " + label + "</title></rect>" +
        '<text x="' + (i * step + step / 2) + '" y="74" text-anchor="middle" fill="#9aabba" font-size="9">W' + (i + 1) + "</text>";
    }).join("");
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Weekly ready-to-work history for ' + person.name + '">' + bars + "</svg>" +
      '<div class="spark-legend"><span><i style="background:#6d7f90"></i>In training</span><span><i style="background:#3dbeb0"></i>Ready</span><span><i style="background:#e07a6a"></i>Lapsed recert</span><span><i style="background:#243444"></i>Before start</span></div>';
  }
  function pathNote(p) {
    if (p.status === "ready") return "Signed off in week " + p.readyWeek + " and held ready through week 12. Role target: " + p.target + " days.";
    if (p.lapseWeek) return "Was ready, then the annual recert lapsed in week " + p.lapseWeek + ". Day " + p.days + " since start, against a " + p.target + "-day role target.";
    if (p.days > p.target) return "Still not ready at week 12. Day " + p.days + " since start, past the " + p.target + "-day role target.";
    return "Still in training at week 12. Day " + p.days + " of a " + p.target + "-day role target.";
  }

  function openPerson(p, source) {
    lastFocus = source || document.activeElement;
    var dialog = document.getElementById("person");
    document.getElementById("person-title").textContent = p.name;
    var gaps = data.skills.filter(function (s) { return !p.certs[s.id]; });
    var current = data.skills.filter(function (s) { return p.certs[s.id]; });
    var chips = gaps.concat(current).map(function (s) {
      return '<span class="chip ' + (p.certs[s.id] ? "ok" : "gap") + '">' + s.name + " · " + (p.certs[s.id] ? "current" : "not current") + "</span>";
    }).join("");
    document.getElementById("person-body").innerHTML =
      "<p>" + p.roleName + " · " + p.siteName + " · " + p.cohortName + "</p>" +
      '<p><span class="status-pill ' + p.status + '">' + labelStatus(p.status) + "</span></p>" +
      '<p class="why">' + why(p) + ".</p>" +
      "<p>Course: " + (p.courseComplete ? "complete" : "not complete") + ". Days since start: " + p.days + ". Role target: " + p.target + " days." +
      (p.daysToReady != null && p.status === "ready" ? " Days to ready: " + p.daysToReady + "." : "") + "</p>" +
      "<p>" + recertLine(p) + ".</p>" +
      "<p>Coach: " + p.coach + "</p>" +
      '<p class="next-step"><strong>Next step.</strong> ' + nextStep(p) + "</p>" +
      '<div class="chips">' + chips + "</div>" +
      '<p class="note">' + pathNote(p) + "</p>" +
      sparkline(p);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    dialog.scrollTop = 0;
    document.getElementById("close-person").focus();
  }

  function bindEmpty(root) {
    root.querySelectorAll("[data-clear-all]").forEach(function (btn) {
      btn.addEventListener("click", clearFilters);
    });
  }

  function render() {
    syncControls();
    var rows = filtered();
    var bits = activeBits();
    document.getElementById("filter-note").textContent = rows.length
      ? plural(rows.length, "person", "people") + (bits.length ? " · " + bits.map(function (b) { return b.label; }).join(" · ") : " · full sample")
      : "0 people · " + (bits.length ? bits.map(function (b) { return b.label; }).join(" · ") : "no matching sample");
    var banner = document.getElementById("empty-banner");
    if (!rows.length && bits.length) {
      banner.hidden = false;
      banner.innerHTML = "<p>No one matches every filter. Remove one chip to reopen the comparison, or clear the desk.</p><button type=\"button\" class=\"btn\" data-clear-all>Clear filters</button>";
      bindEmpty(banner);
    } else {
      banner.hidden = true;
      banner.innerHTML = "";
    }
    renderHero(rows);
    var caption = document.getElementById("compare-caption");
    caption.hidden = !(groupActive() && rows.length);
    if (!caption.hidden) {
      caption.textContent = plural(rows.length, "person is", "people are") + " in this view. The cards still describe the current site, role, and cohort comparison.";
    }
    var toggle = document.getElementById("filter-toggle");
    if (toggle && !document.getElementById("filter-dock").classList.contains("is-open")) {
      toggle.textContent = bits.length ? "Filter the desk · " + bits.length + " on" : "Filter the desk";
    }
    renderMetrics(!rows.length ? [] : (groupActive() ? compareRows() : rows));
    renderBriefing(rows);
    renderChips();
    renderSites();
    renderActions(rows);
    renderTrend();
    renderCohorts();
    renderCapacity();
    renderExpiring();
    renderMatrix();
    renderPeople(rows);
    announce(document.getElementById("filter-note").textContent);
  }

  function inspectTrend() {
    var host = document.getElementById("chart-trend");
    var series = host._series || [];
    if (!series.length) return;
    trendCursor.series = Math.max(0, Math.min(series.length - 1, trendCursor.series));
    var item = series[trendCursor.series];
    var point = item.points[trendCursor.week];
    if (!point) {
      for (var i = item.points.length - 1; i >= 0; i--) {
        if (item.points[i]) { trendCursor.week = i; point = item.points[i]; break; }
      }
    }
    if (!point) return;
    var hit = host.querySelector('.trend-hit[data-series="' + trendCursor.series + '"][data-week="' + trendCursor.week + '"]');
    var box = (hit || host).getBoundingClientRect();
    showTip({ clientX: box.left + box.width / 2, clientY: box.top, currentTarget: hit || host }, tipHtml(item.name + " · week " + point.week, point.ready + "% ready, " + point.count + " of " + point.n));
  }

  document.getElementById("chart-trend").addEventListener("keydown", function (e) {
    var series = this._series || [];
    if (!series.length) return;
    if (e.key === "ArrowRight") { trendCursor.week = Math.min(11, trendCursor.week + 1); inspectTrend(); e.preventDefault(); }
    if (e.key === "ArrowLeft") { trendCursor.week = Math.max(0, trendCursor.week - 1); inspectTrend(); e.preventDefault(); }
    if (e.key === "ArrowDown") { trendCursor.series = Math.min(series.length - 1, trendCursor.series + 1); inspectTrend(); e.preventDefault(); }
    if (e.key === "ArrowUp") { trendCursor.series = Math.max(0, trendCursor.series - 1); inspectTrend(); e.preventDefault(); }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setFilter("cohort", series[trendCursor.series].id, true);
    }
    if (e.key === "Escape") hideTip();
  });
  document.getElementById("chart-trend").addEventListener("focus", inspectTrend);
  document.getElementById("chart-trend").addEventListener("blur", hideTip);
  document.getElementById("chart-cohort").addEventListener("keydown", function (e) {
    var groups = this._groups || [];
    if (!groups.length) return;
    if (e.key === "ArrowRight") { cohortCursor = Math.min(groups.length - 1, cohortCursor + 1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { cohortCursor = Math.max(0, cohortCursor - 1); e.preventDefault(); }
    var g = groups[cohortCursor];
    if (g && (e.key.indexOf("Arrow") === 0)) {
      showTip({ currentTarget: this, clientX: 0, clientY: 0 }, tipHtml(g.name, (g.days == null ? "Nobody ready" : "Median " + g.days + " days") + ". " + g.n + " ready, " + g.stalled + " not ready."));
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setFilter("cohort", g.id, true);
    }
  });
  document.getElementById("chart-cohort").addEventListener("focus", function () {
    var groups = this._groups || [];
    var g = groups[cohortCursor];
    if (g) showTip({ currentTarget: this, clientX: 0, clientY: 0 }, tipHtml(g.name, (g.days == null ? "Nobody ready" : "Median " + g.days + " days") + ". " + g.n + " ready, " + g.stalled + " not ready."));
  });
  document.getElementById("chart-cohort").addEventListener("blur", hideTip);

  function focusItem(items, index) {
    if (!items.length) return;
    var next = Math.max(0, Math.min(items.length - 1, index));
    items[next].focus();
  }

  function onLinearKeys(host, selector) {
    host.addEventListener("keydown", function (e) {
      var items = Array.prototype.slice.call(host.querySelectorAll(selector));
      var index = items.indexOf(document.activeElement);
      if (index < 0) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        focusItem(items, index + 1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        focusItem(items, index - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        focusItem(items, 0);
      } else if (e.key === "End") {
        e.preventDefault();
        focusItem(items, items.length - 1);
      }
    });
  }

  function matrixRows(host) {
    if (host.id === "matrix") {
      return Array.prototype.map.call(host.querySelectorAll("tbody tr"), function (row) {
        return Array.prototype.slice.call(row.querySelectorAll(".cell"));
      }).filter(function (row) { return row.length; });
    }
    return Array.prototype.map.call(host.querySelectorAll(".role-card"), function (card) {
      return Array.prototype.slice.call(card.querySelectorAll(".skill-pill"));
    }).filter(function (row) { return row.length; });
  }

  function onMatrixKeys(host) {
    host.addEventListener("keydown", function (e) {
      var rows = matrixRows(host);
      var rowIndex = -1;
      var colIndex = -1;
      rows.forEach(function (row, r) {
        var c = row.indexOf(document.activeElement);
        if (c !== -1) {
          rowIndex = r;
          colIndex = c;
        }
      });
      if (rowIndex < 0) return;
      var nextRow = rowIndex;
      var nextCol = colIndex;
      if (e.key === "ArrowRight") nextCol += 1;
      else if (e.key === "ArrowLeft") nextCol -= 1;
      else if (e.key === "ArrowDown") nextRow += 1;
      else if (e.key === "ArrowUp") nextRow -= 1;
      else if (e.key === "Home") nextCol = 0;
      else if (e.key === "End") nextCol = rows[rowIndex].length - 1;
      else return;
      e.preventDefault();
      nextRow = Math.max(0, Math.min(rows.length - 1, nextRow));
      nextCol = Math.max(0, Math.min(rows[nextRow].length - 1, nextCol));
      rows[nextRow][nextCol].focus();
    });
  }

  onLinearKeys(document.getElementById("chart-site"), ".site-bar");
  onMatrixKeys(document.getElementById("matrix"));
  onMatrixKeys(document.getElementById("matrix-cards"));

  ["site", "role", "cohort", "status"].forEach(function (key) {
    document.getElementById("f-" + key).addEventListener("change", function () {
      filters[key] = this.value;
      if (key === "status") filters.skill = null;
      render();
    });
  });
  document.getElementById("copy-briefing").addEventListener("click", copyBriefing);
  document.getElementById("print-briefing").addEventListener("click", function () { window.print(); });
  document.getElementById("clear-filters").addEventListener("click", clearFilters);
  document.getElementById("filter-toggle").addEventListener("click", function () {
    var dock = document.getElementById("filter-dock");
    var open = dock.classList.toggle("is-open");
    this.setAttribute("aria-expanded", open ? "true" : "false");
    this.textContent = open ? "Hide filters" : (activeBits().length ? "Filter the desk · " + activeBits().length + " on" : "Filter the desk");
  });
  document.getElementById("people-search").addEventListener("input", function () {
    search = this.value;
    showAllPeople = false;
    renderPeople(filtered());
  });
  document.getElementById("close-person").addEventListener("click", function () {
    document.getElementById("person").close();
  });
  document.getElementById("person").addEventListener("close", function () {
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  });
  document.getElementById("person").addEventListener("click", function (e) {
    if (e.target === this) this.close();
  });
  document.getElementById("open-about").addEventListener("click", function () {
    var about = document.getElementById("about");
    about.showModal();
    about.scrollTop = 0;
    document.getElementById("close-about").focus();
  });
  document.getElementById("close-about").addEventListener("click", function () {
    document.getElementById("about").close();
  });
  document.getElementById("about").addEventListener("click", function (e) {
    if (e.target === this) this.close();
  });
  window.addEventListener("scroll", hideTip, { passive: true });
  var resizeTimer = null;
  window.addEventListener("resize", function () {
    hideTip();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(render, 120);
  });
  render();
})();

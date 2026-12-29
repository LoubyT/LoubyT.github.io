(function () {
  var data = window.TRAINING_DESK;
  var filters = { site: "all", role: "all", cohort: "all", status: "all", skill: null, story: null };
  var search = "";
  var tip = document.getElementById("tooltip");
  var live = document.getElementById("live");
  var lastFocus = null;
  var trendCursor = { series: 0, week: 11 };
  var cohortCursor = 0;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var showAllPeople = false;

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
  function labelStatus(status) {
    if (status === "ready") return "Ready to work";
    if (status === "coaching") return "In coaching";
    if (status === "gap") return "Certification gap";
    if (status === "overdue") return "Overdue recert";
    return status;
  }
  function skillGaps(p) {
    return p.missing.filter(function (id) { return id !== "recert"; }).map(skillName);
  }
  function why(p) {
    if (p.status === "ready") return "Signed off in " + p.daysToReady + " days";
    var holds = [];
    if (!p.courseComplete) holds.push("Course not finished");
    if (!p.certs.recert) holds.push(p.lapseWeek ? "Was ready, recert lapsed" : "Annual recert not current");
    if (skillGaps(p).length) holds.push("Missing " + skillGaps(p).join(", "));
    if (p.status === "coaching") holds.push(p.days > p.target ? "Past the " + p.target + "-day target" : "Waiting on coach sign-off");
    return holds.join(". ") || "Waiting on coach sign-off";
  }
  function nextStep(p) {
    if (p.status === "ready") return "Cleared for a full assignment. Keep the annual recert on the calendar.";
    var steps = [];
    if (!p.courseComplete) steps.push("finish the core course");
    if (!p.certs.recert) steps.push("bring the annual recert current");
    if (skillGaps(p).length) steps.push("complete " + skillGaps(p).join(" and "));
    if (p.status === "coaching" || steps.length) steps.push("book an observed shift with " + p.coach);
    return "To return this person to a full assignment, " + steps.join(", then ") + ".";
  }
  function holdActive() {
    return filters.status !== "all" || !!filters.skill || !!filters.story;
  }
  function compareRows(except) {
    return rowsFor(Object.assign({ status: true, skill: true, story: true }, except || {}));
  }

  function matches(p, except) {
    except = except || {};
    if (!except.site && filters.site !== "all" && p.site !== filters.site) return false;
    if (!except.role && filters.role !== "all" && p.role !== filters.role) return false;
    if (!except.cohort && filters.cohort !== "all" && p.cohort !== filters.cohort) return false;
    if (!except.status && filters.status !== "all" && p.status !== filters.status) return false;
    if (!except.skill && filters.skill && p.certs[filters.skill]) return false;
    if (!except.story && filters.story === "held" && !(p.courseComplete && p.status !== "ready")) return false;
    return true;
  }
  function filtered() { return data.people.filter(function (p) { return matches(p); }); }
  function rowsFor(except) { return data.people.filter(function (p) { return matches(p, except); }); }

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
    if (toggle && filters[key] === value) filters[key] = key === "skill" || key === "story" ? null : "all";
    else filters[key] = value;
    if (key === "role" && value === "all") filters.skill = filters.skill;
    render();
  }

  function clearFilters() {
    filters = { site: "all", role: "all", cohort: "all", status: "all", skill: null, story: null };
    search = "";
    showAllPeople = false;
    document.getElementById("people-search").value = "";
    syncControls();
    var person = document.getElementById("person");
    if (person.open) person.close();
    render();
  }

  function activeBits() {
    var bits = [];
    if (filters.site !== "all") bits.push({ key: "site", label: siteById(filters.site).name });
    if (filters.role !== "all") bits.push({ key: "role", label: roleById(filters.role).name });
    if (filters.cohort !== "all") bits.push({ key: "cohort", label: cohortById(filters.cohort).name });
    if (filters.status !== "all") bits.push({ key: "status", label: labelStatus(filters.status) });
    if (filters.skill) bits.push({ key: "skill", label: "Missing " + skillName(filters.skill) });
    if (filters.story === "held") bits.push({ key: "story", label: "Course complete, not ready" });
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
        filters[key] = key === "skill" || key === "story" ? null : "all";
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
      if (!worst || share < worst.share) worst = { id: site.id, name: site.name, share: share, ready: ready, n: subset.length };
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
    var complete = rows.filter(function (p) { return p.courseComplete; }).length;
    var held = rows.filter(function (p) { return p.courseComplete && p.status !== "ready"; }).length;
    var lede = document.getElementById("lede");
    var briefing = document.getElementById("briefing");
    if (!rows.length) {
      lede.textContent = "No one in the sample set matches this combination.";
      briefing.textContent = "Remove a filter to bring the comparison back. The board is more useful when at least one site or cohort stays in view.";
      return;
    }
    lede.textContent = complete + " of " + rows.length + " people finished the course. " + ready + " can take a full assignment.";
    var compare = compareRows({ site: true });
    var site = worstSite(compare);
    var skill = worstSkill(holdActive() ? compareRows() : rows);
    var bits = [];
    if (holdActive()) {
      bits.push("This view is a hold list: " + plural(rows.length, "person", "people") + " who cannot take a full assignment.");
      bits.push("The charts keep the readiness comparison for the current site, role, and cohort.");
    } else {
      bits.push("This week's briefing: " + plural(held, "person", "people") + " finished the course and still cannot work.");
      if (site && filters.site === "all") bits.push("Start with " + site.name + " at " + pct(site.ready, site.n) + "% ready.");
      if (skill && skill.missing) bits.push(skill.name + " is the widest certification gap, with " + plural(skill.missing, "person", "people") + " missing it.");
    }
    briefing.textContent = bits.join(" ");
  }

  function renderGap(rows) {
    var host = document.getElementById("gap");
    if (!rows.length) {
      host.innerHTML = '<article class="gap-card delta"><b>—</b><span>No people in this view</span><p>Clear a filter to restore the sample set.</p></article>';
      return;
    }
    var ready = rows.filter(function (p) { return p.status === "ready"; }).length;
    var complete = rows.filter(function (p) { return p.courseComplete; }).length;
    var held = rows.filter(function (p) { return p.courseComplete && p.status !== "ready"; }).length;
    var gap = pct(complete, rows.length) - pct(ready, rows.length);
    var hold = holdActive();
    host.innerHTML =
      '<article class="gap-card ready"><b>' + pct(ready, rows.length) + '%</b><span>' + (hold ? "Ready in this hold" : "Ready to work") + '</span><p>' + ready + " of " + rows.length + " can take a full assignment without a coach.</p></article>" +
      '<article class="gap-card complete"><b>' + pct(complete, rows.length) + '%</b><span>' + (hold ? "Course complete in this hold" : "Course complete") + '</span><p>' + complete + " of " + rows.length + " finished the core course.</p></article>" +
      '<button type="button" class="gap-card delta" id="open-held"><b>' + (hold ? rows.length : gap + " pts") + '</b><span>' + (hold ? "People in this hold" : "Completion ahead of readiness") + '</span><p>' + plural(held, "person", "people") + " finished the course and still cannot work. Select to open that group.</p></button>";
    var heldBtn = document.getElementById("open-held");
    if (heldBtn) heldBtn.addEventListener("click", function () {
      filters.story = "held";
      filters.status = "all";
      filters.skill = null;
      render();
      document.getElementById("filter-note").scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  function kpi(value, label, hint) {
    return '<article class="kpi" title="' + hint + '"><b>' + value + "</b><span>" + label + "</span></article>";
  }
  function renderKpis(rows) {
    var overdue = rows.filter(function (p) { return p.status === "overdue"; }).length;
    var gap = rows.filter(function (p) { return p.status === "gap"; }).length;
    var coaching = rows.filter(function (p) { return p.status === "coaching"; }).length;
    var readyDays = rows.filter(function (p) { return p.status === "ready" && p.daysToReady != null; }).map(function (p) { return p.daysToReady; });
    var days = median(readyDays);
    document.getElementById("kpis").innerHTML =
      kpi(days == null ? "—" : String(days), "Median days to ready", "Median days from start to coach sign-off, among people who are ready now.") +
      kpi(String(overdue), "Overdue recert", "People whose annual recert is not current. They cannot take a full assignment.") +
      kpi(String(gap), "Certification gap", "People missing a skill check, with the annual recert still current.") +
      kpi(String(coaching), "In coaching", "Certifications are current, and a coach has not signed the person off yet.");
  }

  function emptyBlock(message) {
    return '<div class="empty"><p>' + message + '</p><div class="empty-actions"><button type="button" class="btn" data-clear-all>Clear filters</button></div></div>';
  }

  function renderTrend(rows) {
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
    svg += '<text x="' + ((padL + width - padR) / 2) + '" y="' + (height - 8) + '" text-anchor="middle" fill="#9aabba" font-size="' + size.font + '">Week of the sample quarter</text>';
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
      svg += '<path d="' + line.trim() + '" fill="none" stroke="' + item.color + '" stroke-width="' + (filters.cohort === item.id ? 4 : 3) + '" opacity="' + (selected ? 1 : 0.28) + '"/>';
      item.points.forEach(function (p, i) {
        if (!p) return;
        var active = trendCursor.series === sIndex && trendCursor.week === i;
        svg += '<circle class="trend-hit" data-series="' + sIndex + '" data-week="' + i + '" data-cohort="' + item.id + '" cx="' + x(i) + '" cy="' + y(p.ready) + '" r="12" fill="transparent"/>';
        svg += '<circle cx="' + x(i) + '" cy="' + y(p.ready) + '" r="' + (active ? 6 : 4.5) + '" fill="' + item.color + '" opacity="' + (selected ? 1 : 0.28) + '" pointer-events="none"/>';
      });
      if (last && size.endLabels) {
        svg += '<text x="' + (x(last.i) + 8) + '" y="' + (y(last.p.ready) + 4) + '" fill="' + item.color + '" font-size="' + size.font + '" opacity="' + (selected ? 1 : 0.4) + '">' + last.p.ready + "%</text>";
      }
    });
    for (var w = 1; w <= 12; w++) {
      if (!size.endLabels && w % 2 === 0 && w !== 12) continue;
      svg += '<text x="' + x(w - 1) + '" y="' + (height - 22) + '" text-anchor="middle" fill="#9aabba" font-size="' + size.font + '">W' + w + "</text>";
    }
    svg += "</svg>";
    var legend = '<div class="legend-row">' + series.map(function (item) {
      return '<button type="button" class="legend-btn' + (filters.cohort === item.id ? " is-selected" : "") + '" data-cohort="' + item.id + '"><i style="background:' + item.color + '"></i>' + item.name + "</button>";
    }).join("") + "</div>";
    host.innerHTML = svg + legend;
    host._series = series;
    bindTrend(host, series, x, y);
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
    host.querySelectorAll("[data-cohort]").forEach(function (btn) {
      if (btn.classList.contains("trend-hit")) return;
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
      return {
        id: c.id,
        name: c.short,
        days: median(ready.map(function (p) { return p.daysToReady; })),
        n: ready.length,
        total: subset.length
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
    var targetRows = compare;
    var target = targetRows.length ? Math.round(targetRows.reduce(function (sum, p) { return sum + p.target; }, 0) / targetRows.length) : 0;
    var cohortNote = document.getElementById("cohort-note");
    if (cohortNote) {
      var role = filters.role !== "all" ? roleById(filters.role) : null;
      cohortNote.textContent = role
        ? "Median days from start to coach sign-off, among people who are ready now. Select a bar to focus that cohort. The gold line is the " + role.target + "-day target for " + role.name + "."
        : "Median days from start to coach sign-off, among people who are ready now. Select a bar to focus that cohort. The gold line is the average role target in this comparison.";
    }
    var ty = padT + (1 - target / max) * (height - padT - padB);
    svg += '<line x1="' + padL + '" x2="' + (width - padR) + '" y1="' + ty + '" y2="' + ty + '" stroke="#e0b15a" stroke-dasharray="4 4"/>';
    svg += '<text x="' + (width - padR) + '" y="16" text-anchor="end" fill="#e0b15a" font-size="' + size.font + '">Target ' + target + " days</text>";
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
      svg += '<text x="' + (x + bw / 2) + '" y="' + (height - 14) + '" text-anchor="middle" fill="#9aabba" font-size="' + size.font + '">' + (g.days == null ? "None ready" : g.days + "d · " + g.n + "/" + g.total) + "</text>";
    });
    svg += "</svg>";
    host.innerHTML = svg;
    host._groups = groups;
    host.querySelectorAll(".cohort-bar").forEach(function (bar) {
      var g = groups[Number(bar.getAttribute("data-index"))];
      var html = tipHtml(g.name, (g.days == null ? "Nobody is ready yet" : "Median " + g.days + " days") + ". " + g.n + " ready of " + g.total + ". Select to focus this cohort.");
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
        "<span>" + site.name + "<small>" + (subset.length ? ready + " of " + subset.length + " ready" : "No people") + "</small></span>" +
        '<span class="site-track"><span class="site-fill" style="width:' + (subset.length ? share : 0) + '%"></span></span>' +
        "<b>" + (subset.length ? share + "%" : "—") + "</b></button>";
    }).join("");
    host.querySelectorAll(".site-bar").forEach(function (bar) {
      var site = siteById(bar.getAttribute("data-site"));
      var subset = compare.filter(function (p) { return p.site === site.id; });
      var ready = subset.filter(function (p) { return p.status === "ready"; }).length;
      var html = tipHtml(site.name, subset.length ? pct(ready, subset.length) + "% ready, " + ready + " of " + subset.length + ". Select to focus this site." : "No people in this comparison.");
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
    return '<button type="button" class="cell ' + tone + (selected ? " is-selected" : "") + '" data-skill="' + skill.id + '" data-role="' + role.id + '">' +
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
        filters.story = null;
        render();
        announce(role.name + ", missing " + skill.name);
        if (window.innerWidth < 860) {
          document.getElementById("people-cards").scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
        }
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
          cards += '<button type="button" class="skill-pill ' + tone + (selected ? " is-selected" : "") + '" data-skill="' + skill.id + '" data-role="' + role.id + '">' +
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
      tr.innerHTML = "<td>" + p.name + "</td><td>" + p.siteName + "</td><td>" + p.roleName + "</td><td>" + labelStatus(p.status) + "</td><td>" + why(p) + "</td><td>" + p.days + "</td>";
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
      card.innerHTML = "<strong>" + p.name + "</strong><span>" + p.roleName + " · " + p.siteName + " · " + p.cohortName + "</span>" +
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
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPerson(list[index], items[index]);
    }
  }

  function action(title, text, jump) {
    if (!jump) return '<div class="action"><strong>' + title + "</strong><span>" + text + "</span></div>";
    var active = jump.active ? " is-active" : "";
    return '<button type="button" class="action' + active + '" data-jump="' + jump.id + '"><strong>' + title + "</strong><span>" + text + "</span></button>";
  }

  function renderActions(rows) {
    var host = document.getElementById("actions");
    if (!rows.length) {
      host.innerHTML = action("Widen the view", "No one matches the current filters. Clear a filter to see the sample set again.");
      return;
    }
    var held = rows.filter(function (p) { return p.courseComplete && p.status !== "ready"; });
    var overdue = rows.filter(function (p) { return p.status === "overdue"; });
    var deviceHole = rows.filter(function (p) { return !p.certs.device; });
    var slow = rows.filter(function (p) { return p.status === "coaching" && p.days > p.target; });
    var html = "";
    if (held.length && filters.story !== "held") {
      html += action("Review the completion gap", plural(held.length, "person", "people") + " finished the course and still cannot take a full assignment. Open that group and clear the hold that is keeping each person off a full assignment.", { id: "held", active: false });
    }
    if (overdue.length && filters.status !== "overdue") {
      html += action("Recover overdue recerts", plural(overdue.length, "person", "people") + " cannot take a full assignment until the annual recert is current. Hold independent work until that check is current.", { id: "overdue" });
    }
    if (deviceHole.length && filters.skill !== "device") {
      var site = holeSite(compareRows({ site: true }), "device");
      var siteNote = site && site.missing && filters.site === "all" ? " The heaviest gap is " + site.name + " (" + site.missing + ")." : "";
      html += action("Run a device-check clinic", plural(deviceHole.length, "person", "people") + (deviceHole.length === 1 ? " is" : " are") + " missing a current device check." + siteNote + " Run the check, then book coach sign-off.", { id: "device" });
    }
    if (slow.length && filters.status !== "coaching") {
      html += action("Assign coach time past the role target", plural(slow.length, "person", "people") + (slow.length === 1 ? " has" : " have") + " current certifications, " + (slow.length === 1 ? "is" : "are") + " past the role target, and still need a coach sign-off. Assign an observed shift. More course time will not clear this hold.", { id: "coaching" });
    }
    if (filters.site === "all" && filters.status === "all" && !filters.skill && !filters.story) {
      var west = rowsFor({ site: true, status: true, skill: true, story: true }).filter(function (p) { return p.site === "west"; });
      if (west.length) {
        var westReady = west.filter(function (p) { return p.status === "ready"; }).length;
        if (pct(westReady, west.length) <= 35) {
          html += action("Brief West clinic first", "West clinic is at " + pct(westReady, west.length) + "% ready. Device check and recert are the two holds. Brief Owen Blake, the West coach, and the operations partner for that site before treating the overall ready-to-work rate as the operating picture.", { id: "west" });
        }
      }
    }
    if (!html) html = action("Hold the current plan", "This view is inside the ready-to-work band. Keep the weekly check on overdue recerts and coach sign-off. Ready to work remains the measure, and course completion stays the comparison.");
    host.innerHTML = html;
    host.querySelectorAll(".action[data-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var jump = btn.getAttribute("data-jump");
        if (jump === "held") { filters.story = "held"; filters.status = "all"; filters.skill = null; }
        if (jump === "overdue") { filters.status = "overdue"; filters.story = null; }
        if (jump === "device") { filters.skill = "device"; filters.story = null; }
        if (jump === "coaching") { filters.status = "coaching"; filters.story = null; }
        if (jump === "west") { filters.site = "west"; }
        render();
        document.getElementById("filter-note").scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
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
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Weekly ready-to-work history for ' + person.name + '">' + bars + "</svg>";
  }
  function pathNote(p) {
    if (p.status === "ready") return "Signed off in week " + p.readyWeek + " and held ready through week 12.";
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
      "<p>Coach: " + p.coach + "</p>" +
      '<p class="next-step"><strong>Next step.</strong> ' + nextStep(p) + "</p>" +
      '<div class="chips">' + chips + "</div>" +
      '<p class="note">' + pathNote(p) + " Gray is in training, teal is ready, coral is a lapsed recert, and a short mark is before the start week.</p>" +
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

  function chartSize() {
    var phone = window.innerWidth < 860;
    return phone
      ? { width: 360, height: 268, padL: 38, padR: 16, padT: 20, padB: 40, font: 12, endLabels: false }
      : { width: 640, height: 292, padL: 48, padR: 78, padT: 22, padB: 42, font: 12, endLabels: true };
  }

  function render() {
    syncControls();
    var rows = filtered();
    var bits = activeBits();
    document.getElementById("filter-note").textContent = rows.length
      ? plural(rows.length, "person", "people") + (bits.length ? " · " + bits.map(function (b) { return b.label; }).join(" · ") : " · full sample set")
      : "0 people · " + (bits.length ? bits.map(function (b) { return b.label; }).join(" · ") : "no matching sample");
    var compareNote = document.getElementById("compare-note");
    compareNote.hidden = !holdActive() || !rows.length;
    var banner = document.getElementById("empty-banner");
    if (!rows.length && bits.length) {
      banner.hidden = false;
      banner.innerHTML = "<p>No one matches every filter. Remove one chip to reopen the comparison, or clear the board.</p><button type=\"button\" class=\"btn\" data-clear-all>Clear filters</button>";
      bindEmpty(banner);
    } else {
      banner.hidden = true;
      banner.innerHTML = "";
    }
    renderHero(rows);
    renderGap(rows);
    renderKpis(rows);
    renderChips();
    renderTrend(rows);
    renderCohorts();
    renderSites();
    renderMatrix();
    renderPeople(rows);
    renderActions(rows);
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
  document.getElementById("chart-trend").addEventListener("blur", hideTip);
  document.getElementById("chart-cohort").addEventListener("keydown", function (e) {
    var groups = this._groups || [];
    if (!groups.length) return;
    if (e.key === "ArrowRight") { cohortCursor = Math.min(groups.length - 1, cohortCursor + 1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { cohortCursor = Math.max(0, cohortCursor - 1); e.preventDefault(); }
    var g = groups[cohortCursor];
    if (g && (e.key.indexOf("Arrow") === 0)) {
      showTip({ currentTarget: this, clientX: 0, clientY: 0 }, tipHtml(g.name, (g.days == null ? "Nobody ready" : "Median " + g.days + " days") + ". " + g.n + " of " + g.total + " ready."));
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setFilter("cohort", g.id, true);
    }
  });
  document.getElementById("chart-cohort").addEventListener("blur", hideTip);

  ["site", "role", "cohort", "status"].forEach(function (key) {
    document.getElementById("f-" + key).addEventListener("change", function () {
      filters[key] = this.value;
      if (key === "status") filters.story = null;
      render();
    });
  });
  document.getElementById("clear-filters").addEventListener("click", clearFilters);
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

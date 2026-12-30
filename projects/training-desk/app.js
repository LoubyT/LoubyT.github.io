(function () {
  var data = window.TRAINING_DESK;
  var dueWindow = data.recertWindowDays || 21;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var live = document.getElementById("live");
  var ghost = document.getElementById("drag-ghost");
  var lastFocus = null;
  var playTimer = null;
  var introTimer = null;
  var changedIds = {};
  var search = "";
  var showAllPeople = false;
  var busy = false;
  var workingSite = null;
  var stationIds = {};
  var previewSite = null;
  var weekEnded = false;
  var actors = {};
  var coachPos = {};
  var hoverId = null;
  var focusId = null;
  var carry = null;
  var dropSite = null;
  var previewIds = {};
  var stationView = null;
  var doorsOpen = false;
  var floorTime = 0;
  var focusSite = null;
  var floorLoop = 0;
  var cameraSite = null;
  var cameraT = 0;
  var freshIds = {};
  var morning = 0;
  var lastReady = 35;
  var hintOpen = false;
  var mondayPlaced = false;

  var filters = { site: "all", role: "all", cohort: "all", status: "all", skill: null };
  var week = 12;
  var armed = null;
  var missText = "";
  var plan = [];
  var people = [];
  var baseline = [];

  var sessions = [
    { id: "device", name: "Device-check clinic", slot: "clinic", hint: "One device check" },
    { id: "recert", name: "Recert recovery", slot: "clinic", hint: "One overdue recert" },
    { id: "book", name: "Book due recerts", slot: "clinic", hint: "One recert due soon" },
    { id: "signoff", name: "Observed sign-off", slot: "signoff", hint: "One person already clear" }
  ];

  function pct(n, d) { return d ? Math.round((n / d) * 100) : 0; }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function skillName(id) {
    var skill = data.skills.filter(function (s) { return s.id === id; })[0];
    return skill ? skill.name : id;
  }
  function siteById(id) { return data.sites.filter(function (s) { return s.id === id; })[0]; }
  function roleById(id) { return data.roles.filter(function (s) { return s.id === id; })[0]; }
  function cohortById(id) { return data.cohorts.filter(function (s) { return s.id === id; })[0]; }
  function announce(text) { live.textContent = text; }
  function clonePerson(p) {
    return {
      id: p.id, name: p.name, site: p.site, siteName: p.siteName, role: p.role, roleName: p.roleName,
      target: p.target, cohort: p.cohort, cohortName: p.cohortName, startWeek: p.startWeek,
      days: p.days, daysToReady: p.daysToReady, courseComplete: p.courseComplete,
      signedOff: p.signedOff, certs: {
        privacy: p.certs.privacy, escalation: p.certs.escalation, device: p.certs.device,
        docs: p.certs.docs, recert: p.certs.recert
      },
      recertDueIn: p.recertDueIn, history: p.history.slice(), path: p.path.slice(),
      readyWeek: p.readyWeek, lapseWeek: p.lapseWeek, coach: p.coach, booked: false
    };
  }
  function missingOf(p) {
    return data.skills.filter(function (skill) { return !p.certs[skill.id]; }).map(function (skill) { return skill.id; });
  }
  function derive(p) {
    p.missing = missingOf(p);
    var skillGap = p.missing.some(function (id) { return id !== "recert"; });
    if (!p.certs.recert) p.status = "overdue";
    else if (skillGap) p.status = "gap";
    else if (p.signedOff && p.courseComplete) p.status = "ready";
    else p.status = "coaching";
    if (p.status !== "ready") p.signedOff = false;
    return p;
  }
  function dueSoon(p) { return p.certs.recert && p.recertDueIn >= 0 && p.recertDueIn <= dueWindow; }
  function skillGaps(p) {
    return p.missing.filter(function (id) { return id !== "recert"; }).map(skillName);
  }
  function labelStatus(status) {
    if (status === "ready") return "Ready to work";
    if (status === "coaching") return "Waiting on coach";
    if (status === "gap") return "Certification gap";
    if (status === "overdue") return "Overdue recert";
    if (status === "training") return "In training";
    if (status === "pre") return "Not started";
    if (status === "lapsed") return "Lapsed recert";
    return status;
  }
  function initials(name) {
    return name.split(" ").map(function (part) { return part.charAt(0); }).join("").slice(0, 2);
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
    if (p.booked) holds.push("Recert booked this week");
    return holds.join(". ") || "Waiting on coach sign-off";
  }
  function nextStep(p) {
    if (p.status === "ready" && dueSoon(p) && !p.booked) {
      return "Keep this person on a full assignment and book the annual recert before day " + p.recertDueIn + ".";
    }
    if (p.status === "ready" && p.booked) return "Cleared for a full assignment. The annual recert is booked in this sample plan.";
    if (p.status === "ready") return "Cleared for a full assignment. Keep the annual recert on the calendar.";
    var steps = [];
    if (!p.courseComplete) steps.push("finish the core course");
    if (!p.certs.recert) steps.push("bring the annual recert current");
    if (skillGaps(p).length) steps.push("complete " + skillGaps(p).join(" and "));
    if (p.status === "coaching" || steps.length) steps.push("book an observed shift with " + p.coach);
    return "To return this person to a full assignment, " + steps.join(", then ") + ".";
  }
  function recertLine(p) {
    if (!p.certs.recert) return "Annual recert lapsed " + Math.abs(p.recertDueIn) + " days ago";
    if (p.booked) return "Annual recert booked in this sample plan. It was due in " + p.recertDueIn + " days";
    if (dueSoon(p)) return "Annual recert due in " + p.recertDueIn + " days";
    return "Annual recert current for " + p.recertDueIn + " more days";
  }
  function statusRank(status) {
    if (status === "overdue" || status === "lapsed") return 0;
    if (status === "gap") return 1;
    if (status === "coaching" || status === "training") return 2;
    if (status === "pre") return 4;
    return 3;
  }
  function byNeed(a, b) {
    var aLate = a.days - a.target;
    var bLate = b.days - b.target;
    if (bLate !== aLate) return bLate - aLate;
    return a.name.localeCompare(b.name);
  }

  function resetPeople() {
    people = baseline.map(function (p) { return derive(clonePerson(p)); });
  }
  function personById(id) {
    return people.filter(function (p) { return p.id === id; })[0];
  }
  function livePeople() { return people; }

  function capacityFor(siteId) {
    var site = siteById(siteId);
    var clinic = site.clinicSlots;
    var signoff = site.signoffSlots;
    plan.forEach(function (move) {
      if (move.type === "lend") {
        if (move.from === siteId) {
          clinic -= move.clinic;
          signoff -= move.signoff;
        }
        if (move.to === siteId) {
          clinic += move.clinic;
          signoff += move.signoff;
        }
      }
      if (move.type === "session" && move.site === siteId) {
        if (move.slot === "clinic") clinic -= move.used;
        if (move.slot === "signoff") signoff -= move.used;
      }
    });
    return { clinic: Math.max(0, clinic), signoff: Math.max(0, signoff), clinicCap: clinic, signoffCap: signoff };
  }

  function usedSlots(siteId, slot) {
    var used = 0;
    plan.forEach(function (move) {
      if (move.type === "session" && move.site === siteId && move.slot === slot) used += move.used;
    });
    return used;
  }

  function demandFrom(rows, siteId) {
    var subset = rows.filter(function (p) { return p.site === siteId; });
    var clinic = subset.filter(function (p) {
      return !p.certs.device || !p.certs.recert || (dueSoon(p) && !p.booked);
    }).length;
    var signoff = subset.filter(function (p) {
      return p.status === "coaching" && p.courseComplete;
    }).length;
    return { clinic: clinic, signoff: signoff };
  }
  function demand(siteId) { return demandFrom(people, siteId); }
  function baselineDemand(siteId) { return demandFrom(baseline, siteId); }

  function eligible(sessionId, siteId) {
    var subset = people.filter(function (p) { return p.site === siteId; });
    if (sessionId === "device") return subset.filter(function (p) { return !p.certs.device; }).sort(byNeed);
    if (sessionId === "recert") return subset.filter(function (p) { return !p.certs.recert; }).sort(byNeed);
    if (sessionId === "book") return subset.filter(function (p) { return dueSoon(p) && !p.booked; }).sort(function (a, b) { return a.recertDueIn - b.recertDueIn; });
    if (sessionId === "signoff") {
      return subset.filter(function (p) {
        return p.courseComplete && p.certs.privacy && p.certs.escalation && p.certs.device && p.certs.docs && p.certs.recert && !p.signedOff;
      }).sort(byNeed);
    }
    return [];
  }

  function serve(sessionId, person) {
    if (sessionId === "device") person.certs.device = true;
    if (sessionId === "recert") {
      person.certs.recert = true;
      person.recertDueIn = 365;
    }
    if (sessionId === "book") person.booked = true;
    if (sessionId === "signoff") person.signedOff = true;
    derive(person);
  }

  function applySession(sessionId, siteId, silent) {
    if (busy) return false;
    if (week !== 12) {
      announce("Return to week 12 to place this week's moves.");
      return false;
    }
    var session = sessions.filter(function (s) { return s.id === sessionId; })[0];
    var site = siteById(siteId);
    var cap = capacityFor(siteId);
    var slots = session.slot === "clinic" ? cap.clinic : cap.signoff;
    var pool = eligible(sessionId, siteId);
    if (!pool.length) {
      announce(site.name + " has no one waiting for " + session.name.toLowerCase() + ".");
      return false;
    }
    if (!slots) {
      announce(site.coach + " has no " + (session.slot === "clinic" ? "clinic" : "sign-off") + " slots left this week.");
      return false;
    }
    var take = pool.slice(0, slots);
    var beforeReady = people.filter(function (p) { return p.status === "ready"; }).length;
    var animate = !silent && !reduceMotion;
    if (!animate) {
      changedIds = {};
      take.forEach(function (p) {
        serve(sessionId, p);
        changedIds[p.id] = true;
      });
    }
    var move = {
      type: "session",
      session: sessionId,
      slot: session.slot,
      site: siteId,
      used: take.length,
      names: take.map(function (p) { return p.name; }),
      readyDelta: 0,
      text: session.name + " at " + site.name + " is underway."
    };
    plan.push(move);
    armed = null;
    missText = "";
    previewSite = null;
    weekEnded = false;
    mondayPlaced = false;
    if (!silent) dismissHint();
    if (animate) {
      playServe(sessionId, siteId, take.map(function (p) { return p.id; }), move, beforeReady);
    } else {
      finishMove(move, session, site, take, beforeReady);
      if (!silent) {
        render();
        announce(move.text);
      }
    }
    return true;
  }

  function finishMove(move, session, site, take, beforeReady) {
    var afterReady = people.filter(function (p) { return p.status === "ready"; }).length;
    var becameCoach = take.filter(function (p) { return p.status === "coaching"; }).length;
    var stillBlocked = take.filter(function (p) { return p.status !== "ready" && p.status !== "coaching"; }).length;
    move.readyDelta = afterReady - beforeReady;
    if (session.id === "book") {
      move.text = session.name + " at " + site.name + ": " + take.length + " booked. Ready count stays " + afterReady +
        " of 72, because a due recert is still current this week. " + site.coach + " used " + take.length + " clinic slot" + (take.length === 1 ? "" : "s") + ".";
      move.short = take.length + " recerts booked. Ready stays " + afterReady + ".";
    } else {
      move.text = session.name + " at " + site.name + ": " + take.length + " served, " +
        (afterReady - beforeReady) + " newly ready" +
        (becameCoach ? ", " + becameCoach + " now waiting on coach" : "") +
        (stillBlocked ? ", " + stillBlocked + " still blocked" : "") +
        ". " + site.coach + " used " + take.length + " " + (session.slot === "clinic" ? "clinic" : "sign-off") + " slot" + (take.length === 1 ? "" : "s") + ".";
      if (session.id === "signoff") move.short = take.length + " signed off. " + afterReady + " can take a full assignment.";
      else if (becameCoach) move.short = take.length + " checked. " + becameCoach + " are now waiting for " + site.coach.split(" ")[0] + "'s sign-off.";
      else move.short = take.length + " checked. Ready stays " + afterReady + ".";
    }
    take.forEach(function (p) {
      if (p.status === "ready") freshIds[p.id] = true;
    });
  }

  function easeCamera(siteId, to, done) {
    if (reduceMotion || window.innerWidth < 860) {
      cameraSite = null;
      cameraT = 0;
      if (done) done();
      return;
    }
    cameraSite = siteId;
    var from = cameraT;
    var t0 = performance.now();
    function frame(now) {
      var t = Math.min(1, (now - t0) / 420);
      var ease = t * (2 - t);
      cameraT = from + (to - from) * ease;
      renderFloor();
      if (t < 1) requestAnimationFrame(frame);
      else if (done) done();
    }
    requestAnimationFrame(frame);
  }

  function walkPerson(person, dest, done) {
    var start = actors[person.id] || window.TRAINING_FLOOR.homeOf(person, people, week);
    if (reduceMotion) {
      actors[person.id] = { x: dest.x, y: dest.y, pose: dest.pose || "stand" };
      renderFloor();
      done();
      return;
    }
    var t0 = performance.now();
    var dur = 460;
    function frame(now) {
      var t = Math.min(1, (now - t0) / dur);
      var ease = t * (2 - t);
      actors[person.id] = {
        x: start.x + (dest.x - start.x) * ease,
        y: start.y + (dest.y - start.y) * ease,
        pose: "stand"
      };
      renderFloor();
      if (t < 1) requestAnimationFrame(frame);
      else done();
    }
    requestAnimationFrame(frame);
  }

  function playServe(sessionId, siteId, ids, move, beforeReady) {
    busy = true;
    workingSite = siteId;
    var session = sessions.filter(function (s) { return s.id === sessionId; })[0];
    var site = siteById(siteId);
    var index = 0;
    stationView = { site: siteId, slot: session.slot, label: session.name };
    renderDock();
    revealSite(siteId);
    easeCamera(siteId, 1);
    function next() {
      if (index >= ids.length) {
        var served = ids.map(function (id) { return personById(id); });
        finishMove(move, session, site, served, beforeReady);
        busy = false;
        workingSite = null;
        stationIds = {};
        stationView = null;
        actors = {};
        easeCamera(siteId, 0, function () {
          cameraSite = null;
          render();
          announce(move.text);
        });
        render();
        return;
      }
      var person = personById(ids[index]);
      var dest = window.TRAINING_FLOOR.stationSpot(siteId, session.slot);
      walkPerson(person, dest, function () {
        serve(sessionId, person);
        changedIds = {};
        changedIds[person.id] = true;
        renderCommand();
        var home = window.TRAINING_FLOOR.homeOf(person, people, week);
        walkPerson(person, home, function () {
          delete actors[person.id];
          index += 1;
          renderFloor();
          next();
        });
      });
    }
    next();
  }

  function applyLend(fromId, toId, silent) {
    if (busy) return false;
    if (week !== 12) {
      announce("Return to week 12 to lend coach slots.");
      return false;
    }
    if (fromId === toId) {
      announce("That coach is already at this site.");
      return false;
    }
    var from = siteById(fromId);
    var to = siteById(toId);
    var cap = capacityFor(fromId);
    var need = demand(fromId);
    var spareClinic = Math.max(0, cap.clinic - need.clinic);
    var spareSign = Math.max(0, cap.signoff - need.signoff);
    if (!spareClinic && !spareSign) {
      announce(from.coach + " has no spare slots. " + from.name + " still needs the slots that are left.");
      return false;
    }
    var move = {
      type: "lend",
      from: fromId,
      to: toId,
      clinic: spareClinic,
      signoff: spareSign,
      text: from.coach + " lent " +
        (spareClinic ? spareClinic + " spare clinic slot" + (spareClinic === 1 ? "" : "s") : "") +
        (spareClinic && spareSign ? " and " : "") +
        (spareSign ? spareSign + " spare sign-off slot" + (spareSign === 1 ? "" : "s") : "") +
        " to " + to.name + ". " + from.name + " keeps the slots its own queue still needs.",
      short: from.coach.split(" ")[0] + " lent spare slots to " + to.name + "."
    };
    plan.push(move);
    armed = null;
    missText = "";
    previewSite = null;
    mondayPlaced = false;
    if (!silent) dismissHint();
    if (!silent) {
      easeCamera(toId, 1);
      walkCoach(fromId, toId, function () {
        easeCamera(toId, 0, function () {
          cameraSite = null;
          render();
          revealSite(toId);
          announce(move.text);
        });
        render();
      });
    }
    return true;
  }

  function coachSite(siteId) {
    var at = siteId;
    plan.forEach(function (move) {
      if (move.type === "lend" && move.from === siteId) at = move.to;
    });
    return at;
  }

  function walkCoach(fromId, toId, done) {
    var destSite = toId;
    var start = coachPos[fromId] || window.TRAINING_FLOOR.coachHome(fromId, { time: 0, reduced: true });
    var dest = visitorSpotFor(fromId, destSite);
    if (reduceMotion) {
      coachPos[fromId] = dest;
      done();
      return;
    }
    busy = true;
    renderDock();
    var t0 = performance.now();
    function frame(now) {
      var t = Math.min(1, (now - t0) / 700);
      coachPos[fromId] = {
        x: start.x + (dest.x - start.x) * t,
        y: start.y + (dest.y - start.y) * t
      };
      renderFloor();
      if (t < 1) requestAnimationFrame(frame);
      else {
        busy = false;
        done();
      }
    }
    requestAnimationFrame(frame);
  }

  function revealSite(siteId) {
    if (window.innerWidth >= 860) return;
    focusSite = siteId;
    renderFloor();
  }

  function resetPlan() {
    plan = [];
    changedIds = {};
    stationIds = {};
    workingSite = null;
    previewSite = null;
    weekEnded = false;
    busy = false;
    actors = {};
    coachPos = {};
    carry = null;
    dropSite = null;
    previewIds = {};
    stationView = null;
    doorsOpen = false;
    morning = 0;
    cameraSite = null;
    cameraT = 0;
    freshIds = {};
    lastReady = 35;
    mondayPlaced = false;
    resetPeople();
    armed = null;
    missText = "";
    week = 12;
    stopPlay();
    render();
    announce("Plan reset. Week 12 sample restored.");
  }

  function placeMondayPlan() {
    if (busy) return;
    if (week !== 12) week = 12;
    weekEnded = false;
    mondayPlaced = false;
    plan = [];
    changedIds = {};
    resetPeople();
    data.sites.forEach(function (site) {
      if (site.id === "west") return;
      var need = demand(site.id);
      var cap = capacityFor(site.id);
      var spareClinic = Math.max(0, cap.clinic - need.clinic);
      var spareSign = Math.max(0, cap.signoff - need.signoff);
      if (spareClinic || spareSign) {
        plan.push({
          type: "lend",
          from: site.id,
          to: "west",
          clinic: spareClinic,
          signoff: spareSign,
          text: site.coach + " lent " +
            (spareClinic ? spareClinic + " spare clinic slot" + (spareClinic === 1 ? "" : "s") : "") +
            (spareClinic && spareSign ? " and " : "") +
            (spareSign ? spareSign + " spare sign-off slot" + (spareSign === 1 ? "" : "s") : "") +
            " to West clinic. " + site.name + " keeps the slots its own queue still needs.",
          short: site.coach.split(" ")[0] + " lent spare slots to West clinic."
        });
      }
    });
    ["west", "east", "mobile"].forEach(function (siteId) {
      applySession("recert", siteId, true);
      applySession("device", siteId, true);
      applySession("signoff", siteId, true);
      applySession("book", siteId, true);
    });
    plan = plan.filter(function (move) { return move.type === "lend" || move.used; });
    mondayPlaced = true;
    missText = "";
    dismissHint();
    freshIds = {};
    people.forEach(function (p) {
      var before = baseline.filter(function (row) { return row.id === p.id; })[0];
      if (p.status === "ready" && (!before || before.status !== "ready")) freshIds[p.id] = true;
    });
    render();
    announce("Monday plan placed. The forecast uses the sample capacity model.");
  }

  function viewPerson(p) {
    if (week === 12) return personById(p.id) || p;
    var path = p.path[week - 1];
    var historical = clonePerson(baseline.filter(function (row) { return row.id === p.id; })[0] || p);
    historical.viewStatus = path === "ready" ? "ready" : path === "lapsed" ? "lapsed" : path === "pre" ? "pre" : "training";
    historical.historical = true;
    return historical;
  }

  function matches(p, except) {
    except = except || {};
    var current = week === 12 ? (personById(p.id) || p) : p;
    if (!except.site && filters.site !== "all" && current.site !== filters.site) return false;
    if (!except.role && filters.role !== "all" && current.role !== filters.role) return false;
    if (!except.cohort && filters.cohort !== "all" && current.cohort !== filters.cohort) return false;
    if (week !== 12) {
      var path = current.path[week - 1];
      var ready = path === "ready";
      if (!except.status && filters.status === "ready" && !ready) return false;
      if (!except.status && filters.status !== "all" && filters.status !== "ready" && ready) return false;
      return true;
    }
    if (!except.status && filters.status === "ready" && current.status !== "ready") return false;
    if (!except.status && filters.status === "blocked" && current.status === "ready") return false;
    if (!except.status && filters.status === "coaching" && current.status !== "coaching") return false;
    if (!except.status && filters.status === "gap" && current.status !== "gap") return false;
    if (!except.status && filters.status === "overdue" && current.status !== "overdue") return false;
    if (!except.status && filters.status === "due" && !dueSoon(current)) return false;
    if (!except.skill && filters.skill && current.certs[filters.skill]) return false;
    return true;
  }
  function filtered() {
    return livePeople().filter(function (p) { return matches(p); });
  }
  function compareRows(except) {
    return livePeople().filter(function (p) { return matches(p, Object.assign({ status: true, skill: true }, except || {})); });
  }
  function groupActive() { return filters.status !== "all" || !!filters.skill; }
  function anyFilter() {
    return filters.site !== "all" || filters.role !== "all" || filters.cohort !== "all" || groupActive();
  }

  function readyCount(rows) {
    if (week !== 12) {
      return rows.filter(function (p) { return p.history[week - 1]; }).length;
    }
    return rows.filter(function (p) { return p.status === "ready"; }).length;
  }

  function renderCommand() {
    var rows = filtered();
    var ready = readyCount(week === 12 ? people : baseline);
    var total = 72;
    var headline = document.getElementById("headline");
    var lede = document.getElementById("lede");
    document.getElementById("kicker").textContent = weekEnded && week === 12 ? "Monday · sample shifts" : "Week " + week + " · sample quarter";
    if (week !== 12) {
      var started = baseline.filter(function (p) { return p.startWeek <= week; }).length;
      headline.textContent = ready + " of " + started + " were ready in week " + week;
      lede.textContent = "Sample history. Return to week 12 to plan.";
      renderGoal(ready);
      return;
    }
    headline.textContent = ready + " of " + total + " can take a full assignment";
    headline.classList.toggle("is-up", ready > lastReady);
    if (ready !== lastReady) lastReady = ready;
    var queue = people.filter(function (p) { return p.status === "coaching"; }).length;
    if (weekEnded) {
      lede.textContent = "Monday is open. Filled posts are running.";
    } else if (mondayPlaced) {
      lede.textContent = "Monday plan placed. " + ready + " can take a full assignment.";
    } else if (plan.length) {
      lede.textContent = plan[plan.length - 1].short || plan[plan.length - 1].text;
    } else if (queue) {
      lede.textContent = "West clinic is mostly dark. " + queue + " wait for a coach.";
    } else {
      lede.textContent = "West clinic is mostly dark.";
    }
    if (anyFilter() && rows.length !== 72) {
      lede.textContent = plural(rows.length, "person", "people") + " match the floor filter.";
    }
    if (missText && armed && week === 12 && !weekEnded) lede.textContent = missText;
    renderGoal(ready);
  }

  function renderGoal(ready) {
    var host = document.getElementById("goal-count");
    var bar = document.getElementById("seat-bar");
    if (!host || !bar) return;
    var filled = week === 12 ? people.filter(function (p) { return p.status === "ready"; }).length : ready;
    host.textContent = filled + " of 72 seats filled";
    var html = "";
    for (var i = 0; i < 72; i++) html += '<i class="' + (i < filled ? "is-filled" : "") + '"></i>';
    bar.innerHTML = html;
  }

  function renderQuarter() {
    var scrub = document.getElementById("week-scrub");
    scrub.value = String(week);
    scrub.setAttribute("aria-valuenow", String(week));
    scrub.setAttribute("aria-valuetext", "Week " + week + " of the sample quarter");
    document.getElementById("week-readout").textContent = String(week);
    document.getElementById("play-quarter").textContent = playTimer ? "Pause" : "Play the quarter";
    var note = document.getElementById("week-note");
    if (week === 12) {
      var lapsed = baseline.filter(function (p) { return p.history[10] && !p.history[11]; }).length;
      note.textContent = lapsed
        ? "Week 12 is the staffing week. " + lapsed + " people lost ready status this week when a recert lapsed."
        : "Week 12 is the staffing week.";
    } else {
      note.textContent = "Week " + week + " is sample history. Moves can be placed only on week 12.";
    }
  }

  function tokenClass(p) {
    if (week !== 12) {
      var path = p.path[week - 1];
      return path === "ready" ? "ready" : path === "lapsed" ? "lapsed" : path === "pre" ? "pre" : "training";
    }
    return p.status;
  }

  function slotCaps(siteId) {
    var site = siteById(siteId);
    var clinicCap = site.clinicSlots;
    var signCap = site.signoffSlots;
    if (week === 12) {
      plan.forEach(function (move) {
        if (move.type !== "lend") return;
        if (move.from === siteId) { clinicCap -= move.clinic; signCap -= move.signoff; }
        if (move.to === siteId) { clinicCap += move.clinic; signCap += move.signoff; }
      });
    }
    return { clinic: Math.max(0, clinicCap), signoff: Math.max(0, signCap) };
  }

  function slotPips(used, cap, need) {
    var html = "";
    var n = Math.max(cap, 0);
    for (var i = 0; i < n; i++) {
      html += '<i class="' + (i < used ? "is-used" : "") + (need > cap && i === n - 1 ? " is-short" : "") + '"></i>';
    }
    return '<div class="slots" aria-hidden="true">' + html + "</div>";
  }

  function slotLine(label, left, waiting) {
    if (!left && waiting) return label + ": no slots left, " + waiting + " still waiting";
    if (!left) return label + ": no slots left, nobody waiting";
    if (!waiting) return label + ": " + left + " slot" + (left === 1 ? "" : "s") + " left, nobody waiting";
    return label + ": " + left + " slot" + (left === 1 ? "" : "s") + " left, " + waiting + " waiting";
  }

  function spareFor(siteId) {
    var cap = capacityFor(siteId);
    var need = demand(siteId);
    return {
      clinic: Math.max(0, cap.clinic - need.clinic),
      signoff: Math.max(0, cap.signoff - need.signoff)
    };
  }

  function loanPreview(fromId, toId) {
    var from = siteById(fromId);
    var to = siteById(toId);
    if (fromId === toId) return from.coach + " is already in this room.";
    var spare = spareFor(fromId);
    if (!spare.clinic && !spare.signoff) return from.coach + " has no spare slots. " + from.name + " still needs the slots that are left.";
    return from.coach + " would lend " +
      (spare.clinic ? spare.clinic + " spare clinic slot" + (spare.clinic === 1 ? "" : "s") : "") +
      (spare.clinic && spare.signoff ? " and " : "") +
      (spare.signoff ? spare.signoff + " spare sign-off slot" + (spare.signoff === 1 ? "" : "s") : "") +
      " to " + to.name + ". " + from.name + " keeps the rest.";
  }

  function figureButton(p, site) {
    var cls = "person-fig " + tokenClass(p);
    if (week === 12 && dueSoon(p) && !p.booked) cls += " is-due";
    if (week === 12 && p.booked) cls += " is-booked";
    if (anyFilter() && !matches(p)) cls += " is-out";
    if (changedIds[p.id]) cls += " just-changed";
    if (stationIds[p.id]) cls += " at-station";
    var status = week === 12 ? labelStatus(p.status) : labelStatus(tokenClass(p));
    var mark = "";
    if (week === 12 && p.status === "gap") mark = " Certification gap.";
    if (week === 12 && (p.status === "overdue" || tokenClass(p) === "lapsed")) mark = " Overdue recert.";
    return '<button type="button" class="' + cls + '" data-person="' + p.id + '" aria-label="' + p.name + ", " + site.name + ", " + status + mark + '">' +
      '<span class="fig" aria-hidden="true"><span class="head"></span><span class="body"></span></span>' +
      '<span class="init">' + initials(p.name) + "</span></button>";
  }

  function zonePeople(subset, kind) {
    return subset.filter(function (p) {
      var status = tokenClass(p);
      if (stationIds[p.id]) return false;
      if (kind === "ready") return status === "ready";
      if (kind === "queue") return status === "coaching";
      return status !== "ready" && status !== "coaching";
    }).sort(function (a, b) {
      var aMatch = matches(a) ? 0 : 1;
      var bMatch = matches(b) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.name.localeCompare(b.name);
    });
  }

  function roomLights(siteId) {
    var rows = (week === 12 ? people : baseline).filter(function (p) { return p.site === siteId; });
    var ready = readyCount(rows);
    if (ready >= 16) return 3;
    if (ready >= 10) return 2;
    return 1;
  }

  function visitorSpotFor(fromId, toId) {
    var visitors = [];
    data.sites.forEach(function (site) {
      if (site.id === fromId) return;
      if (week === 12 && coachSite(site.id) === toId && site.id !== toId) visitors.push(site.id);
    });
    var index = visitors.indexOf(fromId);
    if (index < 0) index = visitors.length;
    return window.TRAINING_FLOOR.visitorSpot(toId, index);
  }

  function syncCoaches() {
    var visitorCount = { east: 0, west: 0, mobile: 0 };
    data.sites.forEach(function (site) {
      if (carry && carry.id === site.id) return;
      var at = week === 12 ? coachSite(site.id) : site.id;
      var home;
      if (at !== site.id) {
        home = window.TRAINING_FLOOR.visitorSpot(at, visitorCount[at]);
        visitorCount[at] += 1;
      } else {
        home = window.TRAINING_FLOOR.coachHome(at, { time: floorTime, reduced: reduceMotion || document.hidden });
      }
      if (!coachPos[site.id] || !busy) coachPos[site.id] = home;
    });
  }

  function renderFloor() {
    var canvas = document.getElementById("stage");
    if (canvas && window.TRAINING_FLOOR) {
      var roster = week === 12 ? people : baseline;
      var phone = window.innerWidth < 860;
      if (phone && !focusSite) focusSite = "east";
      if (!phone) focusSite = null;
      syncCoaches();
      window.TRAINING_FLOOR.draw(canvas, {
        people: roster,
        week: week,
        actors: actors,
        coaches: coachPos,
        hoverId: hoverId,
        focusId: focusId,
        carry: carry,
        dropSite: dropSite,
        previewIds: previewIds,
        station: stationView,
        lights: { east: roomLights("east"), west: roomLights("west"), mobile: roomLights("mobile") },
        doorsOpen: doorsOpen,
        time: floorTime,
        reduced: reduceMotion || document.hidden,
        insetBottom: phone ? 8 : 118,
        focusSite: phone ? focusSite : null,
        cameraSite: cameraSite,
        cameraT: cameraT,
        freshIds: freshIds,
        morning: morning
      });
      renderFloorAccess(roster);
      renderAreaChrome();
      return;
    }
    var host = document.getElementById("floor");
    var canPlace = week === 12 && !!armed && !busy;
    host.innerHTML = data.sites.map(function (site) {
      var roster = week === 12 ? people : baseline;
      var subset = roster.filter(function (p) { return p.site === site.id; });
      var ready = readyCount(subset);
      var share = pct(ready, subset.length);
      var need = week === 12 ? demand(site.id) : baselineDemand(site.id);
      var dim = filters.site !== "all" && filters.site !== site.id;
      var caps = slotCaps(site.id);
      var clinicUsed = week === 12 ? usedSlots(site.id, "clinic") : 0;
      var signUsed = week === 12 ? usedSlots(site.id, "signoff") : 0;
      var clinicLeft = Math.max(0, caps.clinic - clinicUsed);
      var signLeft = Math.max(0, caps.signoff - signUsed);
      var mood = site.id === "west" ? "Strained" : site.id === "east" ? "Calm" : "On the road";
      var stationPeople = subset.filter(function (p) { return stationIds[p.id]; });
      var stationText = workingSite === site.id
        ? (stationPeople.length ? stationPeople[0].name + " is at the station" : "Working the station")
        : "Station idle";
      var queue = zonePeople(subset, "queue");
      var hold = zonePeople(subset, "hold");
      var bay = zonePeople(subset, "ready");
      var coachArmed = armed === "coach:" + site.id;
      var preview = "";
      if (armed && armed.indexOf("coach:") === 0 && previewSite === site.id) {
        preview = '<p class="preview">' + loanPreview(armed.slice(6), site.id) + "</p>";
      }
      return '<article class="room ' + site.id + (dim ? " is-dim" : "") + (canPlace ? " is-armed-target" : "") + (workingSite === site.id ? " is-working" : "") + '" data-site="' + site.id + '" tabindex="0">' +
        "<header><h2>" + site.name + '</h2><span class="ready-share">' + ready + " of " + subset.length + " ready</span></header>" +
        '<p class="room-meta">' + mood + " · " + share + "% ready</p>" +
        '<button type="button" class="coach' + (coachArmed ? " is-armed" : "") + '" data-coach="' + site.id + '"' + (week !== 12 || busy ? " disabled" : "") + ' aria-pressed="' + (coachArmed ? "true" : "false") + '">' +
          '<span class="coach-figure" aria-hidden="true"><span class="head"></span><span class="body"></span></span>' +
          "<span><strong>" + site.coach + "</strong><small>" + (week === 12 ? "Drag to lend spare slots" : "On the floor") + "</small></span>" +
        "</button>" +
        preview +
        (canPlace ? '<button type="button" class="btn place-btn" data-place="' + site.id + '">Place on ' + site.name + "</button>" : "") +
        '<div class="station"><span>' + stationText + "</span>" +
          '<div class="figures station-figures">' + stationPeople.map(function (p) { return figureButton(p, site); }).join("") + "</div>" +
          "<span>" + slotLine("Clinic", clinicLeft, need.clinic) + "</span>" + slotPips(clinicUsed, caps.clinic, need.clinic) +
          "<span>" + slotLine("Sign-off", signLeft, need.signoff) + "</span>" + slotPips(signUsed, caps.signoff, need.signoff) +
        "</div>" +
        '<div class="zone queue"><h3>Sign-off queue · ' + queue.length + "</h3><div class=\"figures\">" + queue.map(function (p) { return figureButton(p, site); }).join("") + "</div></div>" +
        '<div class="zone hold"><h3>Hold · ' + hold.length + "</h3><div class=\"figures\">" + hold.map(function (p) { return figureButton(p, site); }).join("") + "</div></div>" +
        '<div class="zone ready-bay"><h3>Ready bay · ' + bay.length + "</h3><div class=\"figures\">" + bay.map(function (p) { return figureButton(p, site); }).join("") + "</div></div>" +
        "</article>";
    }).join("");
    host.querySelectorAll("[data-person]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var person = (week === 12 ? people : baseline).filter(function (p) { return p.id === btn.getAttribute("data-person"); })[0];
        if (person) openPerson(person, btn);
      });
    });
    host.querySelectorAll("[data-place]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        placeArmed(btn.getAttribute("data-place"));
      });
    });
    host.querySelectorAll("[data-coach]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (btn.disabled) return;
        if (btn._dragged) { btn._dragged = false; e.preventDefault(); return; }
        var id = "coach:" + btn.getAttribute("data-coach");
        armed = armed === id ? null : id;
        previewSite = null;
        render();
        announce(armed ? "Coach selected. Choose a room to lend spare slots." : "Coach cleared.");
      });
      bindDrag(btn, "coach:" + btn.getAttribute("data-coach"));
    });
    host.querySelectorAll(".room").forEach(function (board) {
      board.addEventListener("click", function (e) {
        if (!armed || week !== 12 || busy) return;
        if (e.target.closest(".person-fig, .place-btn, .coach")) return;
        placeArmed(board.getAttribute("data-site"));
      });
    });
  }

  function renderDock() {
    var locked = week !== 12;
    document.getElementById("dock").classList.toggle("is-armed", !!armed && !locked);
    document.getElementById("dock-note").textContent = locked
      ? "Return to week 12 to place this week's moves."
      : (busy ? "The station is working through this move." : armed ? "Now tap a room, or use Place on that room." : "Drag a session onto a room, or select it and then tap the room.");
    document.getElementById("sessions").innerHTML = sessions.map(function (session) {
      var waiting = people.filter(function (p) {
        if (session.id === "device") return !p.certs.device;
        if (session.id === "recert") return !p.certs.recert;
        if (session.id === "book") return dueSoon(p) && !p.booked;
        return p.courseComplete && p.certs.recert && p.certs.device && p.certs.docs && p.certs.privacy && p.certs.escalation && !p.signedOff;
      }).length;
      return '<button type="button" class="session' + (armed === session.id ? " is-armed" : "") + '" data-session="' + session.id + '"' +
        (locked || busy ? " disabled" : "") + ' aria-pressed="' + (armed === session.id ? "true" : "false") + '">' +
        session.name + "<small>" + waiting + " waiting</small></button>";
    }).join("");
    document.getElementById("monday-plan").disabled = locked || busy;
    document.getElementById("reset-plan").disabled = (!plan.length && week === 12) || busy;
    var run = document.getElementById("run-week");
    if (run) run.disabled = locked || busy;
    renderForecast();
    document.getElementById("move-log").innerHTML = plan.map(function (move) {
      return "<li>" + move.text + "</li>";
    }).join("");
    bindDock();
  }

  function renderForecast() {
    var host = document.getElementById("forecast");
    var ready = people.filter(function (p) { return p.status === "ready"; }).length;
    var baseReady = baseline.filter(function (p) { return p.status === "ready"; }).length;
    var west = people.filter(function (p) { return p.site === "west"; });
    var westReady = west.filter(function (p) { return p.status === "ready"; }).length;
    var lines = [];
    if (week !== 12) {
      host.innerHTML = "<p><strong>Sample model paused.</strong> The forecast applies only to week 12.</p>";
      return;
    }
    if (!plan.length) {
      lines.push("<p><strong>Sample model.</strong> No moves placed. Ready stays " + baseReady + " of 72 unless clinics and sign-offs run.</p>");
    } else {
      lines.push("<p><strong>Sample model.</strong> If this plan is the week: " + ready + " of 72 can take a full assignment. That is " +
        (ready - baseReady >= 0 ? "+" : "") + (ready - baseReady) + " from the week 12 start. West clinic would be at " + pct(westReady, west.length) + "% ready.</p>");
    }
    lines.push("<ul class=\"assumptions\">" +
      "<li>A clinic slot clears one need for one person: a missing device check, an overdue recert, or a recert due in 21 days.</li>" +
      "<li>Clearing a check does not sign the person off. A sign-off slot clears one person whose course and certifications are already current.</li>" +
      "<li>People with an unfinished course stay blocked. People are served farthest past the role target first.</li>" +
      "<li>Booking a due recert does not add anyone to ready this week. It marks the recert as booked in this sample.</li>" +
      "<li>Capacity starts at East 8 clinic and 4 sign-off, West 8 and 4, Mobile 6 and 3. A loan moves unused slots and removes them from the home site.</li>" +
      "<li>This is a sample model for the rest of week 12, not a live result.</li>" +
      "</ul>");
    host.innerHTML = lines.join("");
  }

  function placeArmed(siteId) {
    if (!armed) return;
    if (armed.indexOf("coach:") === 0) applyLend(armed.slice(6), siteId);
    else applySession(armed, siteId);
  }

  function bindDock() {
    document.querySelectorAll("[data-session]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        if (btn.disabled) return;
        if (btn._dragged) { btn._dragged = false; e.preventDefault(); return; }
        var id = btn.getAttribute("data-session");
        armed = armed === id ? null : id;
        missText = "";
        render();
        announce(armed ? "Session selected. Choose a site." : "Session cleared.");
      });
      bindDrag(btn, btn.getAttribute("data-session"));
    });
  }

  function bindDrag(btn, payload) {
    var start = null;
    var dragging = false;
    function stopTracking() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", cancelDrag);
    }
    function onMove(e) {
      if (!start || e.pointerId !== start.id) return;
      var dx = e.clientX - start.x;
      var dy = e.clientY - start.y;
      if (!dragging && (dx * dx + dy * dy) < 64) return;
      if (!dragging) {
        dragging = true;
        armed = payload;
        ghost.hidden = false;
        var label = btn.querySelector("strong");
        ghost.textContent = label ? label.textContent : (btn.childNodes[0].textContent || btn.textContent);
      }
      ghost.style.left = (e.clientX + 12) + "px";
      ghost.style.top = (e.clientY + 12) + "px";
      highlightDrop(e.clientX, e.clientY);
    }
    function endDrag(e) {
      if (!start || (e.pointerId != null && e.pointerId !== start.id)) return;
      var siteId = dragging ? siteAt(e.clientX, e.clientY) : null;
      start = null;
      stopTracking();
      ghost.hidden = true;
      clearDrop();
      if (dragging && siteId) {
        dragging = false;
        btn._dragged = true;
        placeArmed(siteId);
        return;
      }
      if (dragging) btn._dragged = true;
      dragging = false;
    }
    function cancelDrag() {
      start = null;
      dragging = false;
      stopTracking();
      ghost.hidden = true;
      clearDrop();
    }
    btn.addEventListener("pointerdown", function (e) {
      if (btn.disabled || e.button) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      dragging = false;
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", cancelDrag);
    });
  }

  function siteAt(x, y) {
    var canvas = document.getElementById("stage");
    if (canvas && window.TRAINING_FLOOR) return window.TRAINING_FLOOR.siteAt(canvas, x, y);
    return null;
  }
  function signoffPreview(fromId, toId) {
    var spare = spareFor(fromId);
    var pool = eligible("signoff", toId);
    var ids = {};
    pool.slice(0, spare.signoff).forEach(function (p) { ids[p.id] = true; });
    return ids;
  }
  function highlightDrop(x, y) {
    var id = siteAt(x, y);
    previewSite = id;
    dropSite = id;
    if (armed && armed.indexOf("coach:") === 0 && id) previewIds = signoffPreview(armed.slice(6), id);
    else previewIds = {};
    renderFloor();
    if (armed && armed.indexOf("coach:") === 0 && id) announce(loanPreview(armed.slice(6), id));
  }
  function clearDrop() {
    previewSite = null;
    dropSite = null;
    previewIds = {};
  }

  function renderAreaChrome() {
    var tabs = document.getElementById("area-tabs");
    if (!tabs) return;
    tabs.querySelectorAll("[data-area]").forEach(function (btn) {
      btn.classList.toggle("is-on", btn.getAttribute("data-area") === focusSite);
    });
    var mini = document.getElementById("mini-floor");
    if (!mini) return;
    mini.innerHTML = data.sites.map(function (site) {
      var ready = readyCount((week === 12 ? people : baseline).filter(function (p) { return p.site === site.id; }));
      var cls = ready < 10 ? "is-dark" : "is-lit";
      return '<i class="' + cls + '" title="' + site.name + '"></i>';
    }).join("");
  }

  function renderFloorAccess(roster) {
    var host = document.getElementById("floor-sr");
    if (!host) return;
    var html = '<p>Clinic floor list. Each person can be opened. Coaches can be selected, then a site chosen to lend spare slots.</p>';
    data.sites.forEach(function (site) {
      html += '<button type="button" class="btn" data-place="' + site.id + '">Place on ' + site.name + "</button>";
      html += '<button type="button" class="btn" data-coach="' + site.id + '">' + site.coach + ", coach at " + site.name + "</button>";
    });
    roster.forEach(function (p) {
      var status = week === 12 ? labelStatus(p.status) : labelStatus(window.TRAINING_FLOOR.statusOf(p, week));
      html += '<button type="button" data-person="' + p.id + '">' + p.name + ", " + p.siteName + ", " + status + "</button>";
    });
    if (host.getAttribute("data-sig") === html) return;
    host.setAttribute("data-sig", html);
    host.innerHTML = html;
    host.querySelectorAll("[data-person]").forEach(function (btn) {
      btn.addEventListener("focus", function () {
        focusId = btn.getAttribute("data-person");
        renderFloor();
      });
      btn.addEventListener("click", function () {
        var person = roster.filter(function (p) { return p.id === btn.getAttribute("data-person"); })[0];
        if (person) openPerson(person, btn);
      });
    });
    host.querySelectorAll("[data-coach]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        armed = "coach:" + btn.getAttribute("data-coach");
        render();
        announce(siteById(btn.getAttribute("data-coach")).coach + " selected. Choose a site to lend spare slots.");
      });
    });
    host.querySelectorAll("[data-place]").forEach(function (btn) {
      btn.addEventListener("click", function () { placeArmed(btn.getAttribute("data-place")); });
    });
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

  function renderFilters() {
    document.getElementById("f-site").value = filters.site;
    document.getElementById("f-role").value = filters.role;
    document.getElementById("f-cohort").value = filters.cohort;
    document.getElementById("f-status").value = filters.status;
    var bits = activeBits();
    var rows = filtered();
    document.getElementById("filter-note").textContent = rows.length
      ? plural(rows.length, "person", "people") + (bits.length ? " · " + bits.map(function (b) { return b.label; }).join(" · ") : " · full sample")
      : "0 people · no matching sample";
    var row = document.getElementById("chip-row");
    if (!bits.length) {
      row.hidden = true;
      row.innerHTML = "";
    } else {
      row.hidden = false;
      row.innerHTML = bits.map(function (bit) {
        return '<button type="button" class="chip-btn" data-clear="' + bit.key + '">' + bit.label + "<span>Remove</span></button>";
      }).join("");
      row.querySelectorAll("[data-clear]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-clear");
          filters[key] = key === "skill" ? null : "all";
          render();
        });
      });
    }
    document.querySelectorAll("#quick-filters [data-status]").forEach(function (btn) {
      btn.classList.toggle("is-on", filters.status === btn.getAttribute("data-status"));
    });
    document.querySelectorAll("#quick-filters [data-skill]").forEach(function (btn) {
      btn.classList.toggle("is-on", filters.skill === btn.getAttribute("data-skill"));
    });
    document.querySelectorAll("#quick-filters [data-filter-site]").forEach(function (btn) {
      btn.classList.toggle("is-on", filters.site === btn.getAttribute("data-filter-site"));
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
    document.querySelectorAll("#matrix [data-skill], #matrix-cards [data-skill]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filters.role = btn.getAttribute("data-role");
        filters.skill = btn.getAttribute("data-skill");
        filters.status = "all";
        document.getElementById("notes").open = true;
        render();
        announce(roleById(filters.role).name + ", missing " + skillName(filters.skill));
        document.getElementById("floor").scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
      });
    });
  }

  function renderCapacity() {
    var host = document.getElementById("capacity");
    host.innerHTML = data.sites.map(function (site) {
      var subset = people.filter(function (p) { return p.site === site.id; });
      var need = demand(site.id);
      var cap = capacityFor(site.id);
      var clinicCap = cap.clinic + usedSlots(site.id, "clinic");
      var signCap = cap.signoff + usedSlots(site.id, "signoff");
      var over = need.clinic > clinicCap || need.signoff > signCap;
      return '<article class="coach-card"><header><h3>' + site.coach + '</h3><span class="cap-flag ' + (over ? "over" : "ok") + '">' +
        (over ? "Over this week's capacity" : "Within this week's capacity") + "</span></header>" +
        '<p class="note">' + site.name + "</p>" +
        '<div class="load"><p>Sign-off waiting <b>' + need.signoff + "</b> · slots <b>" + signCap + "</b></p>" +
        "<p>Clinic checks <b>" + need.clinic + "</b> · slots <b>" + clinicCap + "</b></p></div></article>";
    }).join("");
  }

  function renderExpiring() {
    var host = document.getElementById("expiring");
    var rows = people.filter(dueSoon).sort(function (a, b) { return a.recertDueIn - b.recertDueIn; });
    if (!rows.length) {
      host.innerHTML = '<p class="empty">No current recerts expire within 21 days.</p>';
      return;
    }
    host.innerHTML = '<div class="expire-list">' + rows.map(function (p) {
      return '<button type="button" class="expire-row" data-person="' + p.id + '"><strong>' + p.name + "</strong><span>" + p.siteName + " · " + p.coach + " · " + labelStatus(p.status) + '</span><span class="due-soon">' + (p.booked ? "Booked in this plan" : "Due in " + p.recertDueIn + " days") + "</span></button>";
    }).join("") + "</div>";
    host.querySelectorAll("[data-person]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var person = personById(btn.getAttribute("data-person"));
        if (person) openPerson(person, btn);
      });
    });
  }

  function visiblePeople(rows) {
    var q = search.trim().toLowerCase();
    var list = rows.slice().sort(function (a, b) {
      var rank = statusRank(a.status) - statusRank(b.status);
      if (rank) return rank;
      return a.name.localeCompare(b.name);
    });
    if (!q) return list;
    return list.filter(function (p) {
      return (p.name + " " + p.siteName + " " + p.roleName + " " + p.coach + " " + labelStatus(p.status)).toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderPeople() {
    var rows = filtered();
    var list = visiblePeople(rows);
    var body = document.getElementById("people");
    var cards = document.getElementById("people-cards");
    if (!list.length) {
      body.innerHTML = '<tr><td colspan="6">No people match these filters.</td></tr>';
      cards.innerHTML = '<p class="empty">No people match these filters.</p>';
      return;
    }
    body.innerHTML = "";
    cards.innerHTML = "";
    var phoneCap = window.innerWidth < 860 && !showAllPeople && !search.trim() && list.length > 8;
    var cardList = phoneCap ? list.slice(0, 8) : list;
    list.forEach(function (p) {
      var tr = document.createElement("tr");
      tr.className = "people-row";
      tr.tabIndex = 0;
      tr.innerHTML = "<td>" + p.name + "</td><td>" + p.siteName + "</td><td>" + p.coach + "</td><td>" + labelStatus(p.status) + "</td><td>" + why(p) + "</td><td>" + p.days + " / " + p.target + "</td>";
      tr.addEventListener("click", function () { openPerson(p, tr); });
      tr.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPerson(p, tr); }
      });
      body.appendChild(tr);
    });
    cardList.forEach(function (p) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "person-card";
      card.setAttribute("role", "listitem");
      card.innerHTML = "<strong>" + p.name + "</strong><span>" + p.roleName + " · " + p.siteName + " · " + p.coach + "</span>" +
        '<span class="status-pill ' + p.status + '">' + labelStatus(p.status) + '</span><span>' + why(p) + "</span>";
      card.addEventListener("click", function () { openPerson(p, card); });
      cards.appendChild(card);
    });
    if (phoneCap) {
      var more = document.createElement("button");
      more.type = "button";
      more.className = "btn";
      more.textContent = "Show all " + list.length + " people";
      more.addEventListener("click", function () {
        showAllPeople = true;
        renderPeople();
      });
      cards.appendChild(more);
    }
  }

  function briefingModel() {
    var ready = people.filter(function (p) { return p.status === "ready"; }).length;
    var blocked = people.length - ready;
    var overdue = people.filter(function (p) { return p.status === "overdue"; }).length;
    var due = people.filter(dueSoon).length;
    return { ready: ready, blocked: blocked, overdue: overdue, due: due };
  }

  function briefingText() {
    var model = briefingModel();
    var lines = [
      "Meridian Care · Week 12 briefing · sample data",
      model.ready + " of 72 can take a full assignment.",
      model.blocked + " people are not ready. " + model.overdue + " overdue recerts. " + model.due + " recerts due in 21 days.",
      "Ready means the course is complete, every certification is current, and a coach has signed the person off.",
      "",
      "This week's sample plan"
    ];
    if (!plan.length) lines.push("No moves placed. West clinic is at 25% ready. Owen Blake is over this week's clinic capacity.");
    plan.forEach(function (move, i) { lines.push((i + 1) + ". " + move.text); });
    lines.push("", "Sample model forecast");
    lines.push(model.ready + " of 72 ready if this plan is the week. This is a sample model, not a live result.");
    lines.push("A clinic slot clears one need. Clearing a check does not sign the person off. Capacity: East 8 clinic and 4 sign-off, West 8 and 4, Mobile 6 and 3.");
    lines.push("", "Coach capacity");
    data.sites.forEach(function (site) {
      var need = demand(site.id);
      var cap = capacityFor(site.id);
      var clinicCap = cap.clinic + usedSlots(site.id, "clinic");
      var signCap = cap.signoff + usedSlots(site.id, "signoff");
      var over = need.clinic > clinicCap || need.signoff > signCap;
      lines.push(site.coach + ", " + site.name + ": " + (over ? "over this week's capacity" : "within this week's capacity") +
        ". Clinic checks " + need.clinic + " of " + clinicCap + ". Sign-off " + need.signoff + " of " + signCap + ".");
    });
    lines.push("", "Fictional sample. These figures are not a live result.");
    return lines.join("\n");
  }

  function renderBriefing() {
    var host = document.getElementById("briefing-body");
    var model = briefingModel();
    host._text = briefingText();
    var moves = plan.length
      ? "<ol class=\"briefing-list\">" + plan.map(function (move) { return "<li>" + move.text + "</li>"; }).join("") + "</ol>"
      : "<p>No moves placed yet. West clinic is at 25% ready. Owen Blake has 16 clinic checks against 8 slots.</p>";
    host.innerHTML =
      "<p><strong>" + model.ready + " of 72 can take a full assignment.</strong> " + model.blocked + " people are not ready. " +
      model.overdue + " overdue recerts. " + model.due + " recerts due in 21 days.</p>" +
      "<p class=\"note\">Full sample · sample data</p>" +
      "<div class=\"briefing-block\"><h3>This week's sample plan</h3>" + moves + "</div>" +
      "<div class=\"briefing-block\"><h3>Sample model forecast</h3><p>" + model.ready +
      " of 72 ready if this plan is the week. Clearing a check does not sign the person off. This is a sample model, not a live result.</p></div>" +
      "<div class=\"briefing-block\"><h3>Coach capacity</h3><ul class=\"briefing-list\">" +
      data.sites.map(function (site) {
        var need = demand(site.id);
        var cap = capacityFor(site.id);
        var clinicCap = cap.clinic + usedSlots(site.id, "clinic");
        var signCap = cap.signoff + usedSlots(site.id, "signoff");
        var over = need.clinic > clinicCap || need.signoff > signCap;
        return "<li>" + site.coach + ", " + site.name + ": " + (over ? "over this week's capacity" : "within this week's capacity") + ".</li>";
      }).join("") + "</ul></div>";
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

  function openPerson(p, source) {
    lastFocus = source || document.activeElement;
    var current = week === 12 ? (personById(p.id) || p) : viewPerson(p);
    var dialog = document.getElementById("person");
    document.getElementById("person-title").textContent = current.name;
    var gaps = data.skills.filter(function (s) { return !current.certs[s.id]; });
    var ok = data.skills.filter(function (s) { return current.certs[s.id]; });
    var chips = gaps.concat(ok).map(function (s) {
      return '<span class="chip ' + (current.certs[s.id] ? "ok" : "gap") + '">' + s.name + " · " + (current.certs[s.id] ? "current" : "not current") + "</span>";
    }).join("");
    var status = current.historical ? current.viewStatus : current.status;
    document.getElementById("person-body").innerHTML =
      "<p>" + current.roleName + " · " + current.siteName + " · " + current.cohortName + "</p>" +
      '<p><span class="status-pill ' + (status === "ready" ? "ready" : status === "coaching" || status === "training" ? "coaching" : status === "gap" ? "gap" : "overdue") + '">' + labelStatus(status) + "</span></p>" +
      (current.historical
        ? '<p class="why">Week ' + week + " sample history. The week 12 record is the staffing record.</p>"
        : '<p class="why">' + why(current) + ".</p>") +
      "<p>Course: " + (current.courseComplete ? "complete" : "not complete") + ". Days since start: " + current.days + ". Role target: " + current.target + " days.</p>" +
      "<p>" + recertLine(current) + ".</p>" +
      "<p>Coach: " + current.coach + "</p>" +
      (current.historical ? "" : '<p class="next-step"><strong>Next step.</strong> ' + nextStep(current) + "</p>") +
      '<div class="chips">' + chips + "</div>" +
      sparkline(baseline.filter(function (row) { return row.id === current.id; })[0] || current);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    dialog.scrollTop = 0;
    document.getElementById("close-person").focus();
  }

  function render() {
    renderCommand();
    renderQuarter();
    renderFloor();
    renderDock();
    renderFilters();
    renderCapacity();
    renderExpiring();
    renderMatrix();
    renderPeople();
    renderBriefing();
    renderEnding();
    document.body.classList.toggle("is-planning", week === 12);
    document.body.classList.toggle("phone-armed", week === 12 && !!armed && window.innerWidth < 860);
  }

  function renderEnding() {
    var box = document.getElementById("ending");
    var line = document.getElementById("ending-line");
    if (!box || !line) return;
    if (!weekEnded || week !== 12) {
      box.hidden = true;
      line.textContent = "";
      return;
    }
    box.hidden = false;
    line.textContent = window.innerWidth < 860 ? endingText(true) : endingText();
  }

  function endingText(short) {
    var ready = people.filter(function (p) { return p.status === "ready"; }).length;
    var queue = people.filter(function (p) { return p.status === "coaching"; }).length;
    var overdue = people.filter(function (p) { return p.status === "overdue"; }).length;
    var gap = people.filter(function (p) { return p.status === "gap"; }).length;
    var west = people.filter(function (p) { return p.site === "west"; });
    var westReady = west.filter(function (p) { return p.status === "ready"; }).length;
    var gained = ready - baseline.filter(function (p) { return p.status === "ready"; }).length;
    var covered = !plan.length
      ? "No moves were placed, so 35 of 72 Monday seats stay filled."
      : "The plan covered " + ready + " of 72 Monday seats" + (gained ? ", " + gained + " more than the week 12 start" : "") + ".";
    var blocks = [];
    if (queue) blocks.push(queue + " still waiting on coach sign-off");
    if (gap) blocks.push(gap + " still missing a certification");
    if (overdue) blocks.push(overdue + " still overdue for recert");
    var blocked = blocks.length ? "What still blocks people: " + blocks.join(", ") + "." : "Every person on this sample roster can take a full assignment.";
    if (short) {
      var shortBlocks = [];
      if (queue) shortBlocks.push(queue + " wait on sign-off");
      if (gap) shortBlocks.push(gap + " missing a certification");
      if (overdue) shortBlocks.push(overdue + " overdue");
      return ready + " of 72 Monday seats. " + (shortBlocks.length ? shortBlocks.join(", ") + "." : "Every seat can take a full assignment.");
    }
    return covered + " " + blocked;
  }

  function runWeek() {
    if (busy) return;
    if (week !== 12) {
      announce("Return to week 12 to run the week.");
      return;
    }
    if (reduceMotion) {
      doorsOpen = true;
      morning = 1;
      weekEnded = true;
      render();
      announce(endingText());
      return;
    }
    busy = true;
    doorsOpen = false;
    morning = 0;
    weekEnded = false;
    cameraSite = null;
    cameraT = 0;
    renderDock();
    var t0 = performance.now();
    function frame(now) {
      var t = Math.min(1, (now - t0) / 2400);
      floorTime = now;
      morning = Math.min(1, t / 0.42);
      doorsOpen = t > 0.48;
      renderFloor();
      document.getElementById("kicker").textContent = t < 0.48 ? "Week 12 · night closing" : "Monday · sample shifts";
      if (t < 1) requestAnimationFrame(frame);
      else {
        busy = false;
        morning = 1;
        doorsOpen = true;
        weekEnded = true;
        render();
        announce(endingText());
      }
    }
    requestAnimationFrame(frame);
  }

  function setWeek(next, fromPlay) {
    week = Math.max(1, Math.min(12, next));
    if (!fromPlay) stopPlay();
    changedIds = {};
    weekEnded = false;
    morning = 0;
    doorsOpen = false;
    render();
    if (fromPlay && window.innerWidth < 860) {
      var floor = document.getElementById("floor");
      var top = floor.getBoundingClientRect().top;
      if (top < 48 || top > window.innerHeight * 0.5) floor.scrollIntoView({ block: "start", behavior: "auto" });
    }
    announce("Week " + week);
  }

  function stopPlay() {
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
    }
  }

  function playQuarter() {
    if (playTimer) {
      stopPlay();
      renderQuarter();
      return;
    }
    if (reduceMotion) {
      setWeek(week === 12 ? 1 : 12);
      return;
    }
    if (week === 12) week = 1;
    render();
    playTimer = setInterval(function () {
      if (week >= 12) {
        stopPlay();
        renderQuarter();
        announce("Week 12. Three people lost ready status when a recert lapsed.");
        return;
      }
      setWeek(week + 1, true);
    }, 520);
  }

  function runIntro() {
    if (reduceMotion) return;
    var lapsed = baseline.filter(function (p) { return p.history[10] && !p.history[11]; });
    if (!lapsed.length) return;
    week = 11;
    render();
    document.getElementById("lede").textContent = "Week 11 closed with 38 ready.";
    introTimer = setTimeout(function () {
      week = 12;
      changedIds = {};
      lapsed.forEach(function (p) { changedIds[p.id] = true; });
      render();
      announce("Week 12. " + lapsed.length + " people lost ready status when a recert lapsed.");
      introTimer = setTimeout(function () {
        changedIds = {};
        renderFloor();
      }, 1400);
    }, 1100);
  }

  baseline = data.people.map(function (p) { return derive(clonePerson(p)); });
  resetPeople();

  document.getElementById("week-scrub").addEventListener("input", function () {
    setWeek(Number(this.value));
  });
  document.getElementById("play-quarter").addEventListener("click", playQuarter);
  document.getElementById("monday-plan").addEventListener("click", placeMondayPlan);
  document.getElementById("reset-plan").addEventListener("click", resetPlan);
  document.getElementById("run-week").addEventListener("click", runWeek);
  document.getElementById("try-again").addEventListener("click", function () {
    resetPlan();
  });
  document.getElementById("area-tabs").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-area]");
    if (!btn) return;
    focusSite = btn.getAttribute("data-area");
    renderFloor();
  });

  (function bindStage() {
    var canvas = document.getElementById("stage");
    var dragCoach = null;
    var dragStart = null;
    function moveCoach(e) {
      if (!dragCoach) return;
      var world = window.TRAINING_FLOOR.worldFromClient(canvas, e.clientX, e.clientY);
      if (world) carry = { id: dragCoach, x: world.x, y: world.y };
      armed = "coach:" + dragCoach;
      highlightDrop(e.clientX, e.clientY);
    }
    function finishCoach(e) {
      if (!dragCoach) return;
      var siteId = siteAt(e.clientX, e.clientY);
      var from = dragCoach;
      var moved = dragStart && (Math.abs(e.clientX - dragStart.x) + Math.abs(e.clientY - dragStart.y) > 8);
      dragCoach = null;
      dragStart = null;
      carry = null;
      clearDrop();
      window.removeEventListener("pointermove", moveCoach);
      window.removeEventListener("pointerup", finishCoach);
      window.removeEventListener("pointercancel", cancelCoach);
      if (moved && siteId) applyLend(from, siteId);
      else {
        armed = armed === "coach:" + from ? null : "coach:" + from;
        render();
        announce(armed ? "Coach selected. Choose a site to lend spare slots." : "Coach cleared.");
      }
    }
    function cancelCoach() {
      dragCoach = null;
      dragStart = null;
      carry = null;
      clearDrop();
      window.removeEventListener("pointermove", moveCoach);
      window.removeEventListener("pointerup", finishCoach);
      window.removeEventListener("pointercancel", cancelCoach);
      renderFloor();
    }
    canvas.addEventListener("pointermove", function (e) {
      if (dragCoach) {
        moveCoach(e);
        return;
      }
      var hit = window.TRAINING_FLOOR.hit(canvas, e.clientX, e.clientY);
      canvas.style.cursor = hit && hit.kind === "coach" ? "grab" : "default";
      var next = hit && hit.kind === "person" ? hit.id : null;
      if (next !== hoverId) {
        hoverId = next;
        renderFloor();
      }
    });
    canvas.addEventListener("pointerleave", function () {
      if (!dragCoach) {
        hoverId = null;
        renderFloor();
      }
    });
    canvas.addEventListener("pointerdown", function (e) {
      if (armed && week === 12 && !busy) return;
      var hit = window.TRAINING_FLOOR.hit(canvas, e.clientX, e.clientY);
      if (hit && hit.kind === "coach" && week === 12 && !busy) {
        dragCoach = hit.id;
        dragStart = { x: e.clientX, y: e.clientY };
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        window.addEventListener("pointermove", moveCoach);
        window.addEventListener("pointerup", finishCoach);
        window.addEventListener("pointercancel", cancelCoach);
      }
    });
    canvas.addEventListener("pointerup", function (e) {
      if (dragCoach) {
        finishCoach(e);
        return;
      }
      if (armed && week === 12 && !busy) {
        var siteId = siteAt(e.clientX, e.clientY);
        if (siteId) {
          missText = "";
          placeArmed(siteId);
        } else {
          missText = "That tap missed the room. The move is still selected.";
          renderCommand();
          announce(missText);
        }
        return;
      }
      var hit = window.TRAINING_FLOOR.hit(canvas, e.clientX, e.clientY);
      if (hit && hit.kind === "person") {
        var person = (week === 12 ? people : baseline).filter(function (p) { return p.id === hit.id; })[0];
        if (person) openPerson(person, canvas);
        return;
      }
      if (hit && hit.kind === "coach" && week === 12 && !busy) {
        armed = armed === "coach:" + hit.id ? null : "coach:" + hit.id;
        render();
        announce(armed ? "Coach selected. Choose a site to lend spare slots." : "Coach cleared.");
      }
    });
    var touchX = null;
    canvas.addEventListener("touchstart", function (e) {
      touchX = e.changedTouches[0].clientX;
    }, { passive: true });
    canvas.addEventListener("touchend", function (e) {
      if (touchX == null || window.innerWidth >= 860) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) < 40) return;
      var order = ["east", "west", "mobile"];
      var i = order.indexOf(focusSite || "east");
      focusSite = order[Math.max(0, Math.min(2, i + (dx < 0 ? 1 : -1)))];
      renderFloor();
    }, { passive: true });
  })();

  function startFloorLoop() {
    if (floorLoop) return;
    function tick(now) {
      floorLoop = requestAnimationFrame(tick);
      if (document.hidden || reduceMotion || busy || carry) return;
      if (now - floorTime < 80) return;
      floorTime = now;
      if (document.getElementById("stage")) renderFloor();
    }
    floorLoop = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) renderFloor();
  });
  startFloorLoop();
  document.getElementById("open-notes").addEventListener("click", function () {
    var notes = document.getElementById("notes");
    notes.open = true;
    notes.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  });
  document.getElementById("copy-briefing").addEventListener("click", function () {
    var text = document.getElementById("briefing-body")._text || "";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        setBriefingStatus("Briefing copied.");
      }).catch(function () { fallbackCopy(text); });
      return;
    }
    fallbackCopy(text);
  });
  document.getElementById("print-briefing").addEventListener("click", function () { window.print(); });
  function setBriefingStatus(text) {
    var status = document.getElementById("briefing-status");
    status.hidden = false;
    status.textContent = text;
    announce(text);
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

  ["site", "role", "cohort", "status"].forEach(function (key) {
    document.getElementById("f-" + key).addEventListener("change", function () {
      filters[key] = this.value;
      if (key === "status") filters.skill = null;
      render();
    });
  });
  document.getElementById("clear-filters").addEventListener("click", function () {
    filters = { site: "all", role: "all", cohort: "all", status: "all", skill: null };
    search = "";
    showAllPeople = false;
    document.getElementById("people-search").value = "";
    render();
  });
  document.getElementById("quick-filters").addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    if (btn.hasAttribute("data-status")) {
      var status = btn.getAttribute("data-status");
      filters.status = filters.status === status ? "all" : status;
      filters.skill = null;
    }
    if (btn.hasAttribute("data-skill")) {
      var skill = btn.getAttribute("data-skill");
      filters.skill = filters.skill === skill ? null : skill;
      filters.status = "all";
    }
    if (btn.hasAttribute("data-filter-site")) {
      var site = btn.getAttribute("data-filter-site");
      filters.site = filters.site === site ? "all" : site;
    }
    render();
    document.getElementById("floor").scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  });
  document.getElementById("people-search").addEventListener("input", function () {
    search = this.value;
    showAllPeople = false;
    renderPeople();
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
  document.getElementById("floor").addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && armed && e.target.classList.contains("room")) {
      e.preventDefault();
      placeArmed(e.target.getAttribute("data-site"));
    }
  });
  window.addEventListener("resize", function () {
    clearTimeout(window._deskResize);
    window._deskResize = setTimeout(render, 120);
  });

  function dismissHint() {
    if (!document.getElementById("drag-hint")) return;
    hintOpen = false;
    var hint = document.getElementById("drag-hint");
    if (hint) hint.hidden = true;
    try { localStorage.setItem("training-desk-hint", "seen"); } catch (e) {}
  }

  function showHint() {
    var seen = false;
    try { seen = localStorage.getItem("training-desk-hint") === "seen"; } catch (e) {}
    var hint = document.getElementById("drag-hint");
    if (!hint || seen) return;
    var copy = hint.querySelector("p");
    if (copy) {
      copy.textContent = window.innerWidth < 860
        ? "Tap a kit, then tap the room."
        : "Drag a kit onto a clinic, or pick up a coach.";
    }
    hintOpen = true;
    hint.hidden = false;
  }

  var hintClose = document.getElementById("dismiss-hint");
  if (hintClose) hintClose.addEventListener("click", dismissHint);

  render();
  runIntro();
  showHint();
})();

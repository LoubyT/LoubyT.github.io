(function () {
  var sites = [
    { id: "east", name: "East clinic" },
    { id: "west", name: "West clinic" },
    { id: "mobile", name: "Mobile team" }
  ];
  var roles = [
    { id: "coord", name: "Care coordinator", target: 12 },
    { id: "nurse", name: "Nurse educator", target: 16 },
    { id: "desk", name: "Front desk", target: 8 },
    { id: "field", name: "Field clinician", target: 18 }
  ];
  var cohorts = [
    { id: "sep", name: "September start", startWeek: 1, daysSince: 84 },
    { id: "oct", name: "October start", startWeek: 5, daysSince: 56 },
    { id: "nov", name: "November start", startWeek: 9, daysSince: 28 }
  ];
  var skills = [
    { id: "privacy", name: "Privacy" },
    { id: "escalation", name: "Escalation" },
    { id: "device", name: "Device check" },
    { id: "docs", name: "Documentation" },
    { id: "recert", name: "Annual recert" }
  ];
  var names = [
    "Amara Okoye", "Benito Alvarez", "Celine Park", "Darius Holt", "Elena Vasquez", "Farid Rahman",
    "Greta Solberg", "Hassan Malik", "Imani Brooks", "Jonah Ellis", "Keiko Tanaka", "Luis Romero",
    "Mei Chen", "Nadia Petrova", "Owen Gallagher", "Priya Nair", "Quinn Adler", "Rosa Delgado",
    "Samir Haddad", "Tessa Nguyen", "Uma Krishnan", "Victor Lang", "Willa Brennan", "Yusuf Demir",
    "Aisha Mensah", "Bruno Costa", "Clara Jensen", "Diego Morales", "Esme Laurent", "Felix Okada",
    "Gina Moretti", "Hugo Berg", "Isabel Cruz", "Jamal Wright", "Kira Novak", "Leo Fischer",
    "Mara Singh", "Nico Alvarez", "Olive Hart", "Pavel Novak", "Renee Dubois", "Sofia Marin",
    "Theo Walsh", "Valentina Ruiz", "Wes Coleman", "Ximena Flores", "Yara Haddad", "Zane Porter",
    "Anika Shah", "Bea Laurent", "Caleb Owens", "Dina Farouk", "Evan Cho", "Freya Lind",
    "Gabe Rossi", "Hana Suzuki", "Ira Kaplan", "Jules Moreau", "Kenji Sato", "Lila Okoye",
    "Mateo Silva", "Noor Rahman", "Oscar Bennett", "Pia Holm", "Rafi Khan", "Soren Dahl",
    "Tess Romero", "Uri Levin", "Vera Novak", "Will Adeyemi", "Yara Costa", "Zoe Brennan"
  ];
  var coaches = ["Priya Shah", "Owen Blake", "Marisol Vega", "Jonah Reed"];

  function hash(n) {
    var x = Math.sin(n * 999) * 10000;
    return x - Math.floor(x);
  }

  var people = [];
  for (var i = 0; i < 72; i++) {
    var site = sites[i % 3];
    var role = roles[i % 4];
    var cohort = cohorts[Math.floor(i / 24)];
    var days = cohort.daysSince + Math.round(hash(i + 3) * 4) - 2;
    var certs = {};
    skills.forEach(function (skill, s) {
      var missRate = 0.04;
      if (site.id === "west" && skill.id === "device") missRate = 0.42;
      if (cohort.id === "nov" && skill.id === "docs") missRate = 0.28;
      if (skill.id === "recert") missRate = site.id === "east" ? 0.06 : 0.14;
      certs[skill.id] = hash(i * 11 + s + 4) > missRate;
    });
    var missing = skills.some(function (skill) { return !certs[skill.id]; });
    var slip = (site.id === "mobile" ? 2 : 0) + (cohort.id === "nov" ? 5 : 0) + (cohort.id === "oct" ? 1 : 0);
    var daysToReady = Math.round(role.target - 2 + hash(i + 19) * 4 + slip);
    if (daysToReady > days) daysToReady = days;
    var stillCoaching = hash(i + 27) > (cohort.id === "nov" ? 0.48 : 0.78);
    var ready = !missing && !stillCoaching && days >= daysToReady;
    var status = !certs.recert ? "overdue" : (ready ? "ready" : "coaching");
    var courseComplete = hash(i + 9) > 0.07;
    var readyWeek = status === "ready" ? Math.min(12, cohort.startWeek + Math.max(0, Math.ceil(daysToReady / 7) - 1)) : 13;
    var history = [];
    for (var w = 1; w <= 12; w++) {
      if (w < cohort.startWeek) history.push(null);
      else history.push(w >= readyWeek);
    }
    people.push({
      id: "p" + i,
      name: names[i],
      site: site.id,
      siteName: site.name,
      role: role.id,
      roleName: role.name,
      target: role.target,
      cohort: cohort.id,
      cohortName: cohort.name,
      startWeek: cohort.startWeek,
      days: days,
      daysToReady: status === "ready" ? daysToReady : null,
      status: status,
      courseComplete: courseComplete,
      certs: certs,
      history: history,
      coach: coaches[i % coaches.length]
    });
  }

  sites.forEach(function (site) {
    cohorts.forEach(function (cohort) {
      var subset = people.filter(function (p) { return p.site === site.id && p.cohort === cohort.id; });
      if (subset.some(function (p) { return p.status === "ready"; })) return;
      var candidate = subset.filter(function (p) {
        return p.status === "coaching" && skills.every(function (skill) { return p.certs[skill.id]; });
      })[0];
      if (!candidate) return;
      candidate.status = "ready";
      candidate.daysToReady = Math.min(candidate.days, candidate.target);
      var readyWeek = Math.min(12, candidate.startWeek + Math.max(0, Math.ceil(candidate.daysToReady / 7) - 1));
      candidate.history = candidate.history.map(function (value, idx) {
        var week = idx + 1;
        if (week < candidate.startWeek) return null;
        return week >= readyWeek;
      });
    });
  });

  window.TRAINING_DESK = { sites: sites, roles: roles, cohorts: cohorts, skills: skills, people: people };
})();

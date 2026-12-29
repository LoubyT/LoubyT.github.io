(function () {
  var sites = [
    { id: "east", name: "East clinic", coach: "Priya Shah", signoffSlots: 4, clinicSlots: 8 },
    { id: "west", name: "West clinic", coach: "Owen Blake", signoffSlots: 4, clinicSlots: 8 },
    { id: "mobile", name: "Mobile team", coach: "Marisol Vega", signoffSlots: 3, clinicSlots: 6 }
  ];
  var roles = [
    { id: "coord", name: "Care coordinator", target: 12 },
    { id: "nurse", name: "Nurse educator", target: 16 },
    { id: "desk", name: "Front desk", target: 8 },
    { id: "field", name: "Field clinician", target: 18 }
  ];
  var cohorts = [
    { id: "sep", name: "September start", short: "September", startWeek: 1, daysSince: 84 },
    { id: "oct", name: "October start", short: "October", startWeek: 5, daysSince: 56 },
    { id: "nov", name: "November start", short: "November", startWeek: 9, daysSince: 28 }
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

  function hash(n) {
    var x = Math.sin(n * 999) * 10000;
    return x - Math.floor(x);
  }

  function missingSkills(certs) {
    return skills.filter(function (skill) { return !certs[skill.id]; });
  }

  var people = [];
  for (var i = 0; i < 72; i++) {
    var site = sites[i % 3];
    var role = roles[i % 4];
    var cohort = cohorts[Math.floor(i / 24)];
    var days = cohort.daysSince + Math.round(hash(i + 3) * 4) - 2;
    var courseComplete = hash(i + 9) > 0.07;
    var certs = { privacy: true, escalation: true, device: true, docs: true, recert: true };
    if (hash(i * 11 + 1) < 0.03) certs.privacy = false;
    if (hash(i * 11 + 2) < 0.03) certs.escalation = false;
    if (site.id === "west" && hash(i * 13 + 7) < 0.42) certs.device = false;
    else if (hash(i * 13 + 7) < 0.05) certs.device = false;
    if (cohort.id === "nov" && hash(i * 17 + 5) < 0.32) certs.docs = false;
    else if (hash(i * 17 + 5) < 0.06) certs.docs = false;
    var recertMiss = site.id === "east" ? 0.04 : site.id === "west" ? 0.14 : 0.10;
    if (hash(i * 19 + 8) < recertMiss) certs.recert = false;

    var recertDueIn;
    if (!certs.recert) {
      recertDueIn = -(3 + Math.round(hash(i + 41) * 18));
    } else if (site.id === "west" && hash(i + 43) < 0.30) {
      recertDueIn = 4 + Math.round(hash(i + 44) * 16);
    } else if (hash(i + 43) < 0.11) {
      recertDueIn = 6 + Math.round(hash(i + 44) * 14);
    } else {
      recertDueIn = 32 + Math.round(hash(i + 45) * 210);
    }

    var gaps = missingSkills(certs);
    var skillGap = gaps.some(function (skill) { return skill.id !== "recert"; });
    var slip = (site.id === "west" ? 1 : 0) + (site.id === "mobile" ? 1 : 0) + (cohort.id === "nov" ? 1 : 0);
    var plannedDays = Math.max(role.target - 3, Math.round(role.target - 2 + hash(i + 19) * 4 + slip));
    var signedOff = courseComplete && certs.recert && !skillGap && days >= plannedDays;
    if (signedOff) {
      var hold = 0.08;
      if (cohort.id === "nov") hold = 0.38;
      if (site.id === "west") hold += 0.06;
      if (role.id === "desk") hold += 0.04;
      if (hash(i + 27) < hold) signedOff = false;
    }

    var status;
    if (!certs.recert) status = "overdue";
    else if (skillGap) status = "gap";
    else if (signedOff) status = "ready";
    else status = "coaching";

    var readyWeek = null;
    var lapseWeek = null;
    var daysToReady = null;
    if (status === "ready") {
      daysToReady = plannedDays;
      readyWeek = Math.min(12, cohort.startWeek + Math.max(0, Math.ceil(plannedDays / 7) - 1));
    } else if (status === "overdue" && courseComplete && !skillGap && hash(i + 33) > 0.35) {
      daysToReady = Math.min(days - 7, plannedDays);
      readyWeek = Math.min(11, cohort.startWeek + Math.max(0, Math.ceil(daysToReady / 7) - 1));
      lapseWeek = 12;
    }

    var history = [];
    var path = [];
    for (var w = 1; w <= 12; w++) {
      if (w < cohort.startWeek) {
        history.push(null);
        path.push("pre");
      } else if (lapseWeek && w >= lapseWeek) {
        history.push(false);
        path.push("lapsed");
      } else if (readyWeek && w >= readyWeek) {
        history.push(true);
        path.push("ready");
      } else {
        history.push(false);
        path.push("training");
      }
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
      signedOff: status === "ready",
      certs: certs,
      missing: gaps.map(function (skill) { return skill.id; }),
      recertDueIn: recertDueIn,
      history: history,
      path: path,
      readyWeek: readyWeek,
      lapseWeek: lapseWeek,
      coach: site.coach
    });
  }

  window.TRAINING_DESK = {
    sites: sites,
    roles: roles,
    cohorts: cohorts,
    skills: skills,
    people: people,
    asOf: "Week 12 of the sample quarter",
    recertWindowDays: 21
  };
})();

(function () {
  var people = {
    mara: { name: "Mara Okonkwo", role: "Customer operations · Northline Health" },
    eli: { name: "Eli Voss", role: "VP, customer operations · Northline Health" },
    jules: { name: "Jules Park", role: "Onboarding manager · Lumen Desk" }
  };

  var endings = {
    "end-clean": {
      title: "The launch held, and we finally knew who could sign in.",
      lede: "Named users can still open the clinic. The shared login is gone. Priya has a named invite. Eli has the open items in writing.",
      launch: "7:00 a.m. holds, with a written plan",
      risk: "The access risk is contained",
      trust: "The customer has a plan they can use",
      protected: "The access standard, the night desk's way in, and Eli's need for no surprise.",
      traded: "A fast yes, and a few hours of Mara's evening.",
      coach: "You slowed the call long enough to learn that one unsigned account was a shared login and the other was a person. Then you gave people a way to work and wrote the handoff. That is the job.",
      model: "I still haven't seen who has signed in. I'll open that list with you before I decide whether we keep 7.",
      questions: [
        "What did opening the list change about the decision?",
        "What can the night desk do at 5:40 a.m. without calling you back?",
        "Where did the plan protect Eli's need for no surprise?"
      ],
      teach: [
        "An access review is complete when the accounts are known, not when the calendar says go.",
        "A shared login is a launch risk, even if the night desk has been using it for weeks.",
        "A VP needs a plan they can forward, not a speech about process.",
        "The next shift needs the decision, the open accounts, and the owner in writing."
      ]
    },
    "end-moved": {
      title: "The launch moved, with a plan attached.",
      lede: "You refused to keep a shared login alive for the morning rush. The customer is unhappy tonight and safer at 7.",
      launch: "The 7:00 a.m. opening has moved",
      risk: "The access risk is contained",
      trust: "The customer is uneasy",
      protected: "The audit trail, and a morning that does not depend on a shared password.",
      traded: "The 7:00 a.m. opening, and some of Mara's trust.",
      coach: "Moving the date can be the right call when the night desk cannot work without a shared login. The relationship holds better when Eli gets a reason he can forward.",
      model: "If the night desk cannot open without that shared login, the launch moves. I'll send you the reason in writing.",
      questions: [
        "Why was the shared login a reason to move the date, rather than a reason to leave it up?",
        "What did Eli receive that he could forward?",
        "What would the night desk still need before a new date is set?"
      ],
      teach: [
        "If the night desk cannot work without a shared login, the date is part of the decision.",
        "Moving a launch is cleaner when the reason is specific enough to forward.",
        "Named users being ready does not make a shared password safe.",
        "The next shift still needs the open accounts and the owner in writing."
      ]
    },
    "end-moved-cold": {
      title: "The launch moved. The relationship took the hit.",
      lede: "The standard held. The conversation did not. A VP who only heard a refusal will remember the tone longer than the open accounts.",
      launch: "The 7:00 a.m. opening has moved",
      risk: "The access risk is contained",
      trust: "The customer heard a refusal, not a reason",
      protected: "The access standard.",
      traded: "Eli's ability to defend the delay, and Mara's willingness to call you first next time.",
      coach: "A hard no can protect the review and still fail the customer. Eli asked for a reason he could take upstairs. A plan is not a softer standard. It is how the standard survives contact with a VP.",
      model: "Named users can open. I'll take the shared login off, send Priya an invite, and give you the open items.",
      questions: [
        "The access standard held. What did Eli still not have?",
        "What would you open before escalating the date?",
        "How would you give the same hold in a paragraph a VP can forward?"
      ],
      teach: [
        "Holding the standard is not the same as giving a stakeholder a usable reason.",
        "Tone is part of the handoff. A VP who only heard a refusal will remember the tone.",
        "Open the list before you escalate, or you will be defending a feeling.",
        "The next shift needs the decision, the open accounts, and the owner in writing."
      ]
    },
    "end-skip-noted": {
      title: "The launch stayed on the clock. The hole stayed in the notes.",
      lede: "You marked the review complete and wrote the exception down. Tomorrow a shared login, or a starter with no account, can still walk in.",
      launch: "Clinic still opens at 7:00 a.m.",
      risk: "The morning still carries an open access risk",
      trust: "Mara is cooperating with the date",
      protected: "The 7:00 a.m. opening, and a paper trail of the exception.",
      traded: "A finished review. The note records the hole. It does not close it.",
      coach: "Writing the exception down is better than silence. It is still a skip. The morning shift can see the risk and still cannot stop it.",
      model: "I still haven't seen who has signed in. I'll open that list with you before I decide whether we keep 7.",
      questions: [
        "What did the note make visible, and what did it leave unfinished?",
        "What can the morning lead not stop, even after reading the exception?",
        "What would you have needed to see before marking the review complete?"
      ],
      teach: [
        "A written exception is better than silence, and it is still a skip.",
        "A past launch does not prove that unsigned accounts are safe.",
        "The morning shift can see a hole and still be unable to close it.",
        "The next shift needs the decision, the open accounts, and the owner in writing."
      ]
    },
    "end-skip-quiet": {
      title: "The launch stayed on the clock. The morning shift inherited a rumor.",
      lede: "The review shows complete. The two contractor accounts are still unresolved, and nobody else has the story.",
      launch: "Clinic still opens at 7:00 a.m.",
      risk: "The morning still carries an open access risk",
      trust: "Mara is cooperating with the date",
      protected: "The date, and a quiet close to a hard call.",
      traded: "The next person's ability to act. A complete checkbox is not a handoff.",
      coach: "The quiet skip feels like trust. It is a transfer of risk to whoever opens the clinic. The next shift needed the decision, the open accounts, and the owner.",
      model: "I still haven't seen who has signed in. I'll open that list with you before I decide whether we keep 7.",
      questions: [
        "What did the morning shift inherit that was never said out loud?",
        "Which pressure made the quiet close feel reasonable?",
        "What would you open first if the call ran again?"
      ],
      teach: [
        "A complete checkbox is not a handoff.",
        "A quiet close transfers the risk to whoever opens the clinic.",
        "Pressure from a VP is a reason to explain the hold, not a reason to skip it.",
        "The next shift needs the decision, the open accounts, and the owner in writing."
      ]
    },
    "end-shared-left": {
      title: "The clinic can open. The shared login can too.",
      lede: "You bought the morning by leaving a shared account alive. The audit trail will not say who did what.",
      launch: "Clinic still opens at 7:00 a.m.",
      risk: "The morning still carries an open access risk",
      trust: "Mara is cooperating with the date",
      protected: "The night desk's current habit, and the 7:00 a.m. opening.",
      traded: "Any chance of knowing who opened the intake board.",
      coach: "A shared login is tempting because it works. That is the risk. Watching the log yourself does not put names on the actions.",
      model: "The shared login comes off tonight. Priya waits for a named invite. If the night desk cannot open, we talk about the date.",
      questions: [
        "What does the audit log fail to show after three people use the shared account?",
        "Why did watching the log yourself feel like control?",
        "What named way in does the night desk need before 5:40 a.m.?"
      ],
      teach: [
        "A shared login is tempting because it works. That is the risk.",
        "Watching the log yourself does not put names on the actions.",
        "The night desk needs a way in. That way in has to be named.",
        "The next shift needs the decision, the open accounts, and the owner in writing."
      ]
    },
    "end-green": {
      title: "The checklist turned green. The surprise still arrived.",
      lede: "Eli's staff saw the check they asked for. The open items lived in your private notes.",
      launch: "Clinic still opens at 7:00 a.m.",
      risk: "The morning still carries an open access risk",
      trust: "Mara is cooperating with the date",
      protected: "Eli's request for a clean status, for one evening.",
      traded: "The written handoff. Private notes do not travel to the morning shift.",
      coach: "A green check is what a VP can show upstairs. It is not the same as a finished review. If the open items stay in your notes, the customer inherits the surprise.",
      model: "You'll have the open items before midnight: shared login off, Priya's named invite, night-desk note, morning lead copied.",
      questions: [
        "Who saw the green check, and who still lacked the open items?",
        "What surprise arrived at 6:40 that the checklist had already closed?",
        "Where should the open items have lived so the morning shift could use them?"
      ],
      teach: [
        "A green check is a status, not a finished review.",
        "Private notes do not travel to the morning shift.",
        "Giving a VP the check they asked for can still deliver the surprise they cannot live with.",
        "The next shift needs the decision, the open accounts, and the owner in writing."
      ]
    },
    "end-starter-locked": {
      title: "The accounts went dark. The starter went dark with them.",
      lede: "You were thorough about turning accounts off. You were late about giving a person a way in.",
      launch: "7:00 a.m. holds, with access still scrambled",
      risk: "The access risk is contained",
      trust: "The customer is uneasy",
      protected: "The rule that an unsigned account should not stay open.",
      traded: "Priya's first morning, and the night desk's way in, with no replacement ready.",
      coach: "Disabling an unsigned account is only half the move. The other half is a named invite and a person who knows it is coming. Thorough is not the same as finished.",
      model: "Yes. An unsigned account should not stay open. I'll send Priya a named invite tonight and tell the morning lead.",
      questions: [
        "Which half of the access move was finished, and which half was left?",
        "What does Priya need at 6:30 that turning the account off did not provide?",
        "What would a finished disable include besides a dark account?"
      ],
      teach: [
        "Disabling an unsigned account is only half the move.",
        "A person starting at 6:30 needs a named invite, not a locked door.",
        "Thorough is not the same as finished.",
        "The next shift needs the decision, the open accounts, and the owner in writing."
      ]
    },
    "end-late-recovery": {
      title: "You reversed a yes. The night still closed cleaner than it started.",
      lede: "You had already marked the review clear. Then the overnight desk asked about the shared login, and you changed the call.",
      launch: "7:00 a.m. holds, after a reversed yes",
      risk: "The access risk is contained",
      trust: "Trust is bruised after a reversed yes",
      protected: "The morning, once the shared login was named out loud.",
      traded: "The clean yes Mara had already taken to Eli.",
      coach: "A late recovery is better than a quiet skip. It still costs trust, because Mara had already told the floor you were clear. The earlier you open the list, the less you have to unsay.",
      model: "I still haven't seen who has signed in. I'll open that list with you before I decide whether we keep 7.",
      questions: [
        "What did the first yes cost once it had to be reversed?",
        "What changed when the overnight desk named the shared login?",
        "What would opening the list earlier have saved?"
      ],
      teach: [
        "A late recovery is better than a quiet skip, and it still costs trust.",
        "The earlier you open the list, the less you have to unsay.",
        "The overnight desk will ask the question the review skipped.",
        "The next shift needs the decision, the open accounts, and the owner in writing."
      ]
    }
  };

  var state;
  var sampleMode = false;
  var muted = true;
  var pressureOn = true;
  var audioCtx = null;
  var hum = null;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clockTimer = null;
  var idleTimer = null;
  var captionTimer = null;
  var pendingTimers = [];
  var dragId = "";

  function later(fn, ms) {
    var id = window.setTimeout(fn, ms);
    pendingTimers.push(id);
    return id;
  }

  function clearPending() {
    pendingTimers.forEach(function (id) { window.clearTimeout(id); });
    pendingTimers = [];
    if (captionTimer) window.clearInterval(captionTimer);
    captionTimer = null;
    if (clockTimer) window.clearInterval(clockTimer);
    clockTimer = null;
    if (idleTimer) window.clearInterval(idleTimer);
    idleTimer = null;
  }

  function reset() {
    clearPending();
    state = {
      phase: "incoming",
      minutes: 21 * 60 + 42,
      speaker: "mara",
      heard: "",
      listOpen: false,
      sharedKnown: false,
      priyaKnown: false,
      review: "open",
      nightdesk: "unknown",
      priya: "unknown",
      date: "holds",
      eliIn: false,
      julesAsked: false,
      julesOn: false,
      yesGiven: false,
      reversed: false,
      committedEarly: false,
      openedBeforeCommit: false,
      handoff: "none",
      noteWritten: false,
      planGiven: false,
      reasonForwarded: false,
      nightAsked: false,
      leaveAsked: false,
      quietClose: false,
      leftShared: false,
      stampAway: false,
      placed: {},
      idle: 0,
      chat: [],
      path: [],
      endingId: "",
      readyToClose: false,
      morningBeat: 0,
      maraMood: "pressing",
      eliMood: "doubtful",
      julesMood: "relieved"
    };
  }

  function formatClock(total) {
    var hour = Math.floor(total / 60) % 24;
    var minute = total % 60;
    var suffix = hour >= 12 ? "p.m." : "a.m.";
    var hour12 = hour % 12;
    if (hour12 === 0) hour12 = 12;
    return hour12 + ":" + (minute < 10 ? "0" : "") + minute + " " + suffix;
  }

  function clockText() {
    return formatClock(state.minutes);
  }

  function advance(mins) {
    state.minutes += mins;
    paintClock();
  }

  function paintClock() {
    var text = clockText();
    var header = document.getElementById("header-clock");
    header.hidden = state.phase === "incoming" || state.phase === "debrief";
    header.textContent = text;
  }

  function logStep(did, note, cause) {
    state.path.push({
      clock: clockText(),
      who: people[state.speaker].name,
      heard: state.heard,
      did: did,
      note: note || "",
      cause: cause || note || ""
    });
  }

  function addChat(from, text) {
    state.chat.push({ from: from, text: text, fresh: true });
    if (!sampleMode) ping();
  }

  function setSpeaker(who, line) {
    state.speaker = who;
    state.heard = line;
    state.julesOn = who === "jules";
    if (who === "eli") state.eliIn = true;
  }

  function setMoods() {
    if (state.julesOn) {
      state.maraMood = "away";
      state.julesMood = state.listOpen ? "relieved" : "doubtful";
    } else if (state.eliIn && state.speaker === "eli") {
      state.maraMood = "away";
      if (state.date === "moved" && !state.reasonForwarded) state.eliMood = "frustrated";
      else if (state.planGiven || state.reasonForwarded) state.eliMood = "relieved";
      else if (!state.listOpen) state.eliMood = "frustrated";
      else state.eliMood = "doubtful";
    } else if (state.readyToClose && (state.handoff === "channel" || state.reversed)) {
      state.maraMood = state.reversed ? "doubtful" : "relieved";
    } else if (state.yesGiven && !state.reversed) {
      state.maraMood = state.nightAsked ? "doubtful" : "relieved";
    } else if (state.nightdesk === "off" || state.stampAway) {
      state.maraMood = "frustrated";
    } else if (state.listOpen) {
      state.maraMood = "doubtful";
    } else {
      state.maraMood = "pressing";
    }
    if (state.eliIn && state.speaker !== "eli") {
      state.eliMood = state.planGiven ? "relieved" : "doubtful";
    }
  }

  function paintFaces() {
    setMoods();
    var moods = { mara: state.maraMood, eli: state.eliMood, jules: state.julesMood };
    var labels = {
      pressing: "Pressing",
      doubtful: "Doubtful",
      frustrated: "Frustrated",
      relieved: "Relieved",
      away: "Looking away"
    };
    ["mara", "eli", "jules"].forEach(function (id) {
      var tile = document.getElementById("face-" + id);
      tile.hidden = (id === "eli" && !state.eliIn) || (id === "jules" && !state.julesOn);
      tile.className = "face state-" + moods[id] + (state.speaker === id ? " is-speaking" : "");
      document.getElementById("mood-" + id).textContent = labels[moods[id]] || moods[id];
    });
    document.getElementById("call-label").textContent = state.eliIn
      ? "Live · Eli Voss joined"
      : (state.julesOn ? "Side line · Lumen Desk" : "Live · Northline Health");
  }

  function paintSpeech() {
    var speech = document.getElementById("speech");
    if (captionTimer) window.clearInterval(captionTimer);
    captionTimer = null;
    if (reduceMotion || sampleMode || !state.heard) {
      speech.textContent = state.heard;
      return;
    }
    var words = state.heard.split(" ");
    var i = 1;
    speech.textContent = words[0] || "";
    captionTimer = window.setInterval(function () {
      i += 1;
      speech.textContent = words.slice(0, i).join(" ");
      if (i >= words.length) {
        window.clearInterval(captionTimer);
        captionTimer = null;
      }
    }, 22);
  }

  function finishCaption() {
    if (!captionTimer) return;
    window.clearInterval(captionTimer);
    captionTimer = null;
    document.getElementById("speech").textContent = state.heard;
  }

  function sharedStatus() {
    if (state.nightdesk === "off") return "Off tonight · night desk needs named logins";
    if (state.nightdesk === "on") return "Still active · overnight desk opens intake with it at 5:40 a.m.";
    return "Shared login · not decided";
  }

  function priyaStatus() {
    if (state.priya === "invited") return "Named invite sent";
    if (state.priya === "locked") return "Account turned off · no invite";
    return "No account yet · starts 6:30 a.m.";
  }

  function bothKnown() {
    return state.sharedKnown && state.priyaKnown;
  }

  function paintFolder() {
    var folder = document.getElementById("folder");
    var status = document.getElementById("folder-status");
    var sheet = document.getElementById("folder-sheet");
    var cards = document.getElementById("cards");
    var openBtn = document.getElementById("open-folder");
    folder.classList.toggle("is-open", state.listOpen);
    document.getElementById("stamp-mark").hidden = state.review !== "complete";
    openBtn.setAttribute("aria-expanded", state.listOpen ? "true" : "false");
    if (!state.listOpen) {
      status.textContent = state.review === "complete" ? "Stamped complete · still unopened" : "Closed · pick up and open";
      sheet.hidden = true;
      cards.innerHTML = "";
      return;
    }
    status.textContent = state.review === "complete" ? "Open · review already stamped complete" : "Open · two accounts still need a decision";
    sheet.hidden = false;
    var sharedFront = state.sharedKnown
      ? "<strong>nightdesk · shared account</strong><span>" + sharedStatus() + "</span>"
      : "<strong class='back-face'>Unsigned account</strong><span class='back-face'>Never signed in · turn over</span>";
    var priyaFront = state.priyaKnown
      ? "<strong>Priya Shah · starts 6:30 a.m.</strong><span>" + priyaStatus() + "</span>"
      : "<strong class='back-face'>Unsigned account</strong><span class='back-face'>Never signed in · turn over</span>";
    cards.innerHTML =
      '<div class="named-card"><strong>Named clinic users</strong><span>Signed in</span></div>' +
      '<button type="button" class="account' + (state.sharedKnown ? " is-flipped" : " is-hot") + '" id="card-shared" data-act="id-shared"' + (state.sharedKnown && state.nightdesk === "on" ? ' draggable="true"' : "") + ">" + sharedFront + "</button>" +
      '<button type="button" class="account' + (state.priyaKnown ? " is-flipped" : " is-hot") + '" id="card-priya" data-act="id-priya">' + priyaFront + "</button>";
  }

  function paintDeskActions() {
    var box = document.getElementById("desk-actions");
    var html = "";
    var stampPress = document.getElementById("stamp-press");
    var stampAway = document.getElementById("stamp-away");
    stampPress.hidden = state.review === "complete" || state.readyToClose;
    stampAway.hidden = state.readyToClose || state.stampAway || state.review === "complete";
    if (state.phase !== "call" || state.readyToClose) {
      box.innerHTML = state.readyToClose
        ? '<button type="button" class="btn primary" data-act="see-morning">Stay for the morning</button>'
        : "";
      return;
    }
    if (state.listOpen && bothKnown() && state.nightdesk !== "off" && state.priya !== "locked") {
      html += '<p class="desk-hint">Drag nightdesk to off, or use the switch on the card.</p>';
      html += '<button type="button" class="nd-card" id="nd-card" draggable="true" aria-label="nightdesk shared login, drag to off or use Take nightdesk off">nightdesk · ' + (state.nightdesk === "on" ? "on" : "undecided") + "</button>";
      html += '<button type="button" class="nd-off" id="nd-off" data-act="shared-off">Take nightdesk off</button>';
      html += '<button type="button" class="object-btn" data-act="shared-leave">Leave nightdesk until noon</button>';
      html += '<button type="button" class="object-btn" data-act="both-off">Turn both unsigned accounts off</button>';
    }
    if (state.yesGiven && !state.reversed && state.nightdesk === "on") {
      html += '<button type="button" class="object-btn" data-act="note-skip">Write a warning on the pad</button>';
      html += '<button type="button" class="object-btn" data-act="quiet">Leave the pad blank</button>';
    }
    if (state.listOpen && bothKnown() && state.nightdesk === "off" && state.priya !== "invited" && state.priya !== "locked") {
      html += '<button type="button" class="invite-card" data-act="invite">Hand Priya a named invite</button>';
    }
    if (state.listOpen && state.priya === "locked") {
      html += '<button type="button" class="invite-card" data-act="invite">Send Priya a named invite after all</button>';
      html += '<button type="button" class="object-btn" data-act="leave-locked">Leave both off</button>';
    }
    if (state.nightdesk === "off" && state.priya === "invited" && !state.noteWritten) {
      html += '<button type="button" class="object-btn" data-act="write-note">Write the night-desk note on the pad</button>';
    }
    box.innerHTML = html;
  }

  function handoffItems() {
    return [
      { id: "decision", label: state.date === "moved" ? "7:00 a.m. has moved" : "7:00 a.m. holds, with named access" },
      { id: "shared", label: state.nightdesk === "off" ? "nightdesk is off" : sharedStatus() },
      { id: "priya", label: state.priya === "invited" ? "Priya has a named invite" : priyaStatus() },
      { id: "owner", label: "Morning lead owns the open items" }
    ];
  }

  function paintHandoff() {
    var pad = document.getElementById("handoff");
    var ready = state.nightdesk === "off" && state.priya === "invited" && state.noteWritten && state.handoff === "none" && !state.readyToClose;
    pad.hidden = !ready && state.handoff === "none";
    if (state.handoff !== "none") {
      pad.hidden = false;
      document.getElementById("handoff-hint").textContent = state.handoff === "channel"
        ? "Sent to the launch channel. The morning lead can use this."
        : "Kept in private notes. The morning shift cannot see this pad.";
      document.getElementById("slots").innerHTML = "";
      document.getElementById("tray").innerHTML = "";
      document.getElementById("send-handoff").hidden = true;
      document.getElementById("keep-notes").hidden = true;
      return;
    }
    if (!ready) return;
    document.getElementById("send-handoff").hidden = false;
    document.getElementById("keep-notes").hidden = false;
    var items = handoffItems();
    document.getElementById("slots").innerHTML = items.map(function (item) {
      var filled = state.placed[item.id];
      return '<button type="button" class="slot' + (filled ? " is-filled" : "") + '" data-slot="' + item.id + '">' + (filled ? item.label : "Place: " + item.label) + "</button>";
    }).join("");
    document.getElementById("tray").innerHTML = items.filter(function (item) {
      return !state.placed[item.id];
    }).map(function (item) {
      return '<button type="button" class="chip" draggable="true" data-chip="' + item.id + '">' + item.label + "</button>";
    }).join("");
    var allPlaced = items.every(function (item) { return state.placed[item.id]; });
    document.getElementById("send-handoff").disabled = !allPlaced;
    document.getElementById("handoff-hint").textContent = allPlaced
      ? "The open items are on the pad. Send it, or keep it in your notes."
      : "Place the open items on the pad, then send it.";
  }

  function paintChat() {
    var log = document.getElementById("chat-log");
    log.innerHTML = state.chat.map(function (item) {
      return "<li><strong>" + item.from + "</strong>" + item.text + "</li>";
    }).join("");
    state.chat.forEach(function (item) { item.fresh = false; });
    log.scrollTop = log.scrollHeight;
  }

  function paintCost() {
    var cost = document.getElementById("cost");
    if (state.phase !== "call") {
      cost.hidden = true;
      return;
    }
    cost.hidden = false;
    if (!pressureOn) {
      cost.textContent = "Pressure is off. The clock still shows the night, and nobody will interrupt your reading.";
      return;
    }
    if (state.review === "complete" && !state.reversed) {
      cost.textContent = "Cost: the floor has gone home. 7 is being treated as locked.";
    } else if (state.nightdesk === "off") {
      cost.textContent = "Cost: the night desk needs a named way in before 5:40 a.m.";
    } else if (!state.listOpen) {
      cost.textContent = "Cost: the floor is still on the clock, waiting on this review.";
    } else {
      cost.textContent = "Cost: every open account is still a morning problem.";
    }
  }

  function sayLines() {
    var lines = [];
    if (state.phase !== "call" || state.readyToClose) return lines;
    if (state.julesOn) {
      lines.push({ id: "back-mara", text: "I'll go back and open the list." });
      lines.push({ id: "eli-blind", text: "I should tell Eli the date is in question." });
      return lines;
    }
    if (!state.listOpen) {
      if (!state.julesAsked) lines.push({ id: "jules", text: "Give me a minute with Jules." });
      if (!state.eliIn) lines.push({ id: "eli-blind", text: "I should bring Eli in." });
      if (state.eliIn) {
        lines.push({ id: "hard-hold", text: "I cannot give you 7 until those accounts are known." });
        lines.push({ id: "move-cold", text: "The launch moves. I'll send the reason later." });
      }
      return lines;
    }
    if (!bothKnown()) return lines;
    if (state.yesGiven && !state.reversed && state.nightdesk !== "off") {
      lines.push({ id: "watch", text: "I'll watch the log until noon." });
      return lines;
    }
    if (state.leaveAsked && state.nightdesk === "on") {
      return lines;
    }
    if (state.nightdesk !== "off" && state.priya !== "locked") {
      if (!state.eliIn) lines.push({ id: "eli-open", text: "Bring Eli the list before anyone promises 7." });
      return lines;
    }
    if (state.nightdesk === "on") {
      return lines;
    }
    if (state.priya !== "invited") {
      if (!state.eliIn) lines.push({ id: "eli-open", text: "Bring Eli the list before anyone promises 7." });
      if (state.nightdesk === "off" && state.priya !== "locked") {
        lines.push({ id: "move-plan", text: "If the night desk cannot open, move the launch and write Eli the reason." });
      }
      return lines;
    }
    if (!state.noteWritten) {
      lines.push({ id: "move-plan", text: "If the night desk cannot open, move the launch and write Eli the reason." });
      return lines;
    }
    if (state.handoff === "none") {
      if (!state.eliIn) lines.push({ id: "eli-open", text: "Give Eli the open items before midnight." });
      return lines;
    }
    return lines;
  }

  function paintSay() {
    var box = document.getElementById("say");
    box.innerHTML = "";
    sayLines().forEach(function (line) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("data-act", line.id);
      btn.textContent = line.text;
      box.appendChild(btn);
    });
  }

  function render() {
    if (sampleMode) return;
    paintClock();
    paintFaces();
    paintSpeech();
    paintFolder();
    paintDeskActions();
    paintHandoff();
    bindDrag();
    paintChat();
    paintCost();
    paintSay();
    document.getElementById("pressure").hidden = state.phase !== "call";
  }

  function revealAccountsFromNight() {
    state.listOpen = true;
    state.sharedKnown = true;
    state.priyaKnown = true;
    if (state.nightdesk === "unknown") state.nightdesk = "on";
    if (state.priya === "unknown") state.priya = "waiting";
  }

  function askOvernight() {
    if (state.nightAsked || state.phase !== "call") return;
    state.nightAsked = true;
    advance(3);
    addChat("Overnight lead", "Does nightdesk stay up? We open the intake board with it at 5:40 a.m.");
    if (!state.listOpen || !bothKnown()) {
      revealAccountsFromNight();
      setSpeaker("mara", "The overnight lead just asked if the shared login stays up. I never showed you the list, so I need to say this plainly: one unsigned account is nightdesk, a shared login, and the other is Priya Shah, who starts at 6:30. What do I tell them?");
    } else {
      setSpeaker("mara", "The overnight lead just asked if nightdesk stays up. They open the intake board with it at 5:40 a.m. What do I tell them?");
    }
    render();
  }

  function closeNight(line) {
    state.readyToClose = true;
    if (line) setSpeaker(state.speaker, line);
    render();
  }

  function act(id) {
    if (state.phase !== "call" && id !== "see-morning") return;
    finishCaption();
    state.idle = 0;
    if (id === "need-cards") {
      setSpeaker("mara", "Then turn the cards over. I cannot mark this complete on a guess.");
      render();
      return;
    }
    if (id === "open-list") {
      if (state.listOpen) return;
      state.listOpen = true;
      if (!state.yesGiven && state.review !== "complete") state.openedBeforeCommit = true;
      advance(2);
      addChat("Mara Okonkwo", "List is up. Two accounts never signed in.");
      setSpeaker("mara", state.committedEarly
        ? "You already stamped this. Look anyway. Named clinic users have signed in. Turn over the two unsigned accounts."
        : "Here is the list. Named clinic users have signed in. Those two never did. Turn them over before you tell me about 7.");
      logStep("Opened the access review", "The folder is open. Two unsigned accounts are still unnamed.", "Opening the folder put the unsigned accounts on the desk.");
    } else if (id === "id-shared") {
      if (!state.listOpen) return act("open-list");
      if (state.sharedKnown) return;
      state.sharedKnown = true;
      if (state.nightdesk === "unknown") state.nightdesk = "on";
      advance(1);
      setSpeaker("mara", bothKnown()
        ? "That first one is nightdesk, a shared login the overnight desk has been using. Priya Shah starts at 6:30. If you take nightdesk away, the night desk cannot open the intake board."
        : "That one is nightdesk. It is a shared login, not a person. Turn over the other unsigned account.");
      logStep("Turned over nightdesk", "The first unsigned account is a shared login the overnight desk uses at 5:40 a.m.", "Naming nightdesk showed the night desk was using a shared login.");
    } else if (id === "id-priya") {
      if (!state.listOpen) return act("open-list");
      if (state.priyaKnown) return;
      state.priyaKnown = true;
      if (state.priya === "unknown") state.priya = "waiting";
      advance(1);
      setSpeaker("mara", bothKnown()
        ? "Priya Shah starts at 6:30 and has no account. The other unsigned account is nightdesk, a shared login. If you take nightdesk away, the night desk cannot open the intake board."
        : "That one is Priya Shah. She starts at 6:30 and has no named invite. Turn over the other unsigned account.");
      logStep("Turned over Priya Shah", "The second unsigned account is a person who starts at 6:30 a.m.", "Naming Priya showed a starter with no account of her own.");
    } else if (id === "stamp") {
      state.review = "complete";
      state.yesGiven = true;
      state.date = "kept";
      if (!state.listOpen) state.committedEarly = true;
      advance(4);
      addChat("Floor lead", "Review is green. I'm sending people home. 7 is locked.");
      setSpeaker("mara", "Thank you. I'll leave the floor on 7. If those contractors show up tomorrow, we will sort it after the first clinic.");
      logStep("Pressed the stamp", state.listOpen
        ? "The review shows complete while the unsigned accounts are still unresolved."
        : "The review was stamped complete before the folder was opened.",
        "The stamp sent the floor home and treated 7 as locked.");
      later(askOvernight, reduceMotion || !pressureOn ? 200 : 1600);
    } else if (id === "stamp-away") {
      state.stampAway = true;
      advance(1);
      setSpeaker("mara", "You pushed the stamp away. Then open the folder. I still need to know what I can tell the floor.");
      logStep("Pushed the stamp away", "The review stayed open.", "Pushing the stamp away kept the review unfinished.");
    } else if (id === "jules") {
      state.julesAsked = true;
      advance(3);
      setSpeaker("jules", "Eli will push, and Mara will too. If you have not opened the list, you do not have a decision yet. Bring me the facts, not the feeling.");
      logStep("Asked Jules for a minute", "Jules will not open the list or make the call.", "Jules sent the decision back to the folder and the customer.");
    } else if (id === "back-mara") {
      setSpeaker("mara", state.listOpen
        ? "You're back. The list is still open. What are you doing with those two accounts?"
        : "You're back. I still need that review marked complete. The folder is still closed.");
      logStep("Went back to Mara", "The customer conversation stayed with the specialist.", "The specialist kept the customer conversation.");
    } else if (id === "eli-blind") {
      state.eliIn = true;
      state.date = "question";
      advance(4);
      setSpeaker("eli", state.listOpen
        ? "Mara says you opened the list. If you move this launch, I need a plan I can forward, not a standard I already know."
        : "You asked for me before you opened the list. I have clinic staff scheduled at 7. What do you actually know?");
      logStep("Brought Eli in", state.listOpen ? "Eli joined with the list already open." : "Eli joined before the list was opened.", "Eli joined the call and asked what was actually known.");
    } else if (id === "eli-open") {
      state.eliIn = true;
      advance(3);
      setSpeaker("eli", "Named users, a shared login, a starter at 6:30. If named users can open the clinic, I can live with a short delay on the contractors. I cannot live with a surprise at 7. What happens to the night desk if that shared login comes off?");
      logStep("Brought Eli the list", "Eli now has the open accounts, not a surprise.", "Eli received the open accounts before a promise about 7.");
    } else if (id === "hard-hold") {
      state.date = "question";
      advance(2);
      setSpeaker("eli", "That tone is going to make this harder than it needs to be. Are you moving the launch, or are you giving me a plan?");
      logStep("Held 7 without a plan", "Eli heard a refusal. He still does not have the list or a reason he can forward.", "A hard hold without the list left Eli with a refusal.");
    } else if (id === "shared-off") {
      state.nightdesk = "off";
      if (state.priya === "unknown") state.priya = "waiting";
      if (state.yesGiven) state.reversed = true;
      advance(3);
      addChat("Overnight lead", "If nightdesk comes off, we need named logins before 5:40.");
      setSpeaker("mara", "The night desk is going to hate losing that shared login. Give me something I can tell them before 6. And Priya is standing in a lobby at 6:30 if nobody sends her a real account.");
      logStep("Took nightdesk off", "The shared login is coming off. Priya still needs a named invite, and the night desk needs a way in.", "Taking nightdesk off removed the shared login and created a named-login problem for 5:40.");
    } else if (id === "shared-leave") {
      state.nightdesk = "on";
      state.leaveAsked = true;
      advance(2);
      setSpeaker("mara", "If the shared login stays, the night desk can open. Priya still has no account. Are you marking the review complete, or are you leaving me a hole with a nicer name?");
      logStep("Left nightdesk until noon", "The shared login stays up. The review is not finished.", "Leaving nightdesk up kept a shared account in the morning path.");
    } else if (id === "both-off") {
      state.nightdesk = "off";
      state.priya = "locked";
      advance(2);
      setSpeaker("mara", "Both contractor accounts are off. Priya cannot get in at 6:30. The night desk just lost the shared login. Was that the plan?");
      logStep("Turned both unsigned accounts off", "The accounts are dark. Priya still has no named way in.", "Turning both accounts off locked Priya out with no invite.");
    } else if (id === "invite") {
      state.priya = "invited";
      advance(2);
      addChat("Priya Shah", "Invite received. I'll sign in at 6:30 with my own account.");
      setSpeaker("mara", "Priya has a named invite. The night desk still needs a named way in before 5:40.");
      logStep("Handed Priya a named invite", "Priya now has an account that belongs to her.", "The named invite gave Priya a way in at 6:30.");
    } else if (id === "leave-locked") {
      state.priya = "locked";
      state.nightdesk = "off";
      state.handoff = "none";
      advance(3);
      logStep("Left both accounts off", "No replacement way in was given to Priya or the night desk.", "Leaving both accounts off left Priya and the night desk with no way in.");
      closeNight("Then Priya waits in the lobby, and the night desk waits with her.");
      return;
    } else if (id === "write-note") {
      state.noteWritten = true;
      advance(2);
      setSpeaker("mara", "I can take that to the night desk. Eli still needs the open items in writing before midnight.");
      logStep("Wrote the night-desk note", "The night desk has a named-login plan, if it leaves this pad.", "The night-desk note named a way in for 5:40.");
    } else if (id === "send-handoff") {
      var items = handoffItems();
      if (!items.every(function (item) { return state.placed[item.id]; })) {
        document.getElementById("handoff-hint").textContent = "Place every open item on the pad before you send it.";
        return;
      }
      state.handoff = "channel";
      state.planGiven = true;
      state.review = "open";
      if (state.date !== "moved") state.date = "holds";
      advance(3);
      addChat("Morning lead", "Got the open items. Night desk on named logins. Priya's invite is out. Review stays open on purpose.");
      if (!state.eliIn) state.eliIn = true;
      setSpeaker("eli", "That's a plan I can take upstairs. The review can stay open if the remaining items have a name, a time, and a reader.");
      logStep("Sent the open items", "The next shift has the decision, the open accounts, and the owner.", "Sending the pad gave the morning lead the decision, the open accounts, and the owner.");
      later(function () { closeNight("The night can close. Morning still has to prove it."); }, reduceMotion ? 200 : 1400);
      render();
      return;
    } else if (id === "private-notes") {
      state.handoff = "private";
      state.review = "complete";
      state.yesGiven = true;
      state.date = "kept";
      advance(3);
      addChat("Floor lead", "Review is green. Staff can stand down.");
      setSpeaker("eli", state.eliIn
        ? "A green check is what my staff need to see."
        : "Mara says the review is complete. I'll tell the floor they can stand down.");
      if (!state.eliIn) state.eliIn = true;
      logStep("Kept the open items in private notes", "The checklist turned green. The morning shift did not get the pad.", "Private notes turned the checklist green and left the morning shift without the pad.");
      closeNight("The floor can stand down. The morning will find whatever you left.");
      return;
    } else if (id === "leave-complete") {
      state.nightdesk = "on";
      state.leftShared = true;
      state.review = "complete";
      state.yesGiven = true;
      state.date = "kept";
      advance(2);
      setSpeaker("mara", "Thank you. I'll tell the night desk they can keep using it.");
      logStep("Left nightdesk up and stamped the review", "The night desk keeps a shared account. The audit trail goes soft.", "Leaving the shared login up bought the morning and lost the names on the actions.");
      closeNight("The clinic can open. The shared login can too.");
      return;
    } else if (id === "watch") {
      state.nightdesk = "on";
      state.leftShared = true;
      state.review = "complete";
      state.yesGiven = true;
      state.date = "kept";
      advance(2);
      setSpeaker("mara", "If you're watching the log, I'll leave it.");
      logStep("Left nightdesk up and offered to watch the log", "Watching a shared login does not put names on the actions.", "Watching the log left the shared login alive.");
      closeNight("The clinic can open. The shared login can too.");
      return;
    } else if (id === "note-skip") {
      state.handoff = "noted";
      state.review = "complete";
      state.yesGiven = true;
      state.date = "kept";
      state.noteWritten = true;
      advance(2);
      addChat("Morning lead", "Saw your note. Those two accounts still need a look.");
      setSpeaker("mara", "Good. At least the morning lead will see it.");
      logStep("Wrote the exception and closed the review", "The note records the hole. It does not close it.", "The note made the hole visible and left it open.");
      closeNight("The launch stays on the clock. The hole stays in the notes.");
      return;
    } else if (id === "quiet") {
      state.handoff = "none";
      state.quietClose = true;
      state.review = "complete";
      state.yesGiven = true;
      state.date = "kept";
      advance(2);
      setSpeaker("mara", "Then I won't add a note. The floor can stand down.");
      logStep("Closed the review with no trail", "The morning shift inherits a green review and no story.", "A quiet close left the morning shift with a green review and no story.");
      closeNight("The launch stays on the clock. The morning shift inherits a rumor.");
      return;
    } else if (id === "recover") {
      state.reversed = true;
      state.nightdesk = "off";
      state.priya = "invited";
      state.noteWritten = true;
      state.handoff = "channel";
      state.planGiven = true;
      state.review = "open";
      state.date = "holds";
      revealAccountsFromNight();
      advance(4);
      addChat("Overnight lead", "Named logins only. Note received.");
      addChat("Priya Shah", "Invite received.");
      setSpeaker("mara", "I'll tell Eli the yes did not last. The night desk has the note. Priya's invite is out.");
      logStep("Reversed the yes", "The shared login comes off late. Eli hears that the yes did not last.", "Reversing the yes made the morning safer and cost the clean yes Mara had already given.");
      closeNight("The morning is safer. The relationship is paying for the first yes.");
      return;
    } else if (id === "move-plan") {
      state.date = "moved";
      state.nightdesk = "off";
      state.reasonForwarded = true;
      state.planGiven = true;
      state.handoff = "channel";
      state.review = "open";
      if (!state.eliIn) state.eliIn = true;
      advance(3);
      addChat("Eli Voss", "Forwarded to the clinic director: shared login has to be split, Priya needs a named account, 7 moves.");
      setSpeaker("eli", "That's a paragraph I can forward.");
      logStep("Moved the launch with a reason Eli can forward", "The date moved because the night desk cannot work on a shared login.", "Moving the date with a written reason kept the shared login out of the morning.");
      closeNight("The launch moved, with a plan attached.");
      return;
    } else if (id === "move-cold") {
      state.date = "moved";
      state.reasonForwarded = false;
      state.review = "open";
      if (!state.eliIn) state.eliIn = true;
      advance(3);
      setSpeaker("eli", "Then send the reason in writing. This call is over.");
      logStep("Moved the launch without a usable reason", "Eli heard a refusal. He does not have a paragraph he can forward.", "A cold move held the standard and left Eli with a refusal.");
      closeNight("The launch moved. The relationship took the hit.");
      return;
    } else if (id === "see-morning") {
      showMorning();
      return;
    }
    render();
  }

  function endingFromState() {
    if (state.date === "moved") return state.reasonForwarded ? "end-moved" : "end-moved-cold";
    if (state.reversed && state.nightdesk === "off" && state.priya === "invited" && state.handoff === "channel") {
      return "end-late-recovery";
    }
    if (state.handoff === "private") return "end-green";
    if (state.handoff === "noted") return "end-skip-noted";
    if (state.quietClose) return "end-skip-quiet";
    if (state.leftShared) return "end-shared-left";
    if (state.priya === "locked" || (state.nightdesk === "off" && state.priya !== "invited")) return "end-starter-locked";
    if (state.nightdesk === "off" && state.priya === "invited" && state.handoff === "channel") return "end-clean";
    if (state.review === "complete") return "end-skip-quiet";
    return "end-skip-noted";
  }

  function morningBeats(endId) {
    var night;
    var priya;
    var clinic;
    if (state.date === "moved") {
      night = {
        tone: "ok",
        visual: "desk-shut",
        text: "The night desk does not open intake. The shared login is not the way in.",
        cause: state.reasonForwarded
          ? "You moved the date and wrote Eli a reason he could forward."
          : "You moved the date. Eli only had a refusal to forward."
      };
      priya = {
        tone: "ok",
        visual: "door-told",
        text: "Priya is told the start moved with the clinic. She is not left guessing in the lobby.",
        cause: "The start moved with the clinic, so Priya was not left waiting on a 6:30 door."
      };
      clinic = {
        tone: state.reasonForwarded ? "ok" : "bad",
        visual: "clinic-shut",
        text: state.reasonForwarded
          ? "The clinic stays dark. Staff have Eli's forwarded paragraph."
          : "The clinic stays dark. Eli forwards one line: the vendor moved the launch.",
        cause: state.reasonForwarded
          ? "The forwarded paragraph is why staff know why the floor is dark."
          : "The cold refusal is why staff only hear that the vendor moved the launch."
      };
    } else if (endId === "end-clean" || endId === "end-late-recovery") {
      night = {
        tone: "ok",
        visual: "desk-named",
        text: "R. Chen signs in as r.chen. Intake opens on a named account.",
        cause: endId === "end-late-recovery"
          ? "You reversed the yes and sent the night desk a named-login note."
          : "You took nightdesk off and wrote the night desk a named-login note."
      };
      priya = {
        tone: "ok",
        visual: "door-open",
        text: "Priya's invite is waiting. She signs in with an account that belongs to her.",
        cause: "You handed Priya a named invite before morning."
      };
      clinic = {
        tone: "ok",
        visual: "clinic-open",
        text: "The clinic opens. The morning lead has the night in writing.",
        cause: endId === "end-late-recovery"
          ? "The late recovery still put the open items where the morning lead could use them."
          : "The handoff in the launch channel is why the morning lead does not have to guess."
      };
    } else if (endId === "end-shared-left") {
      night = {
        tone: "bad",
        visual: "desk-shared",
        text: "Three people use nightdesk. Intake opens. The log shows one account and no names.",
        cause: "You left the shared login up, so the night desk opened intake with it."
      };
      priya = {
        tone: "bad",
        visual: "door-shut",
        text: "Priya is still waiting on a login that belongs to her.",
        cause: "Priya never received a named invite."
      };
      clinic = {
        tone: "bad",
        visual: "clinic-open",
        text: "The clinic opens. Nobody can say who opened the intake board.",
        cause: "The shared login worked, and that is why the audit trail has no names."
      };
    } else if (endId === "end-starter-locked") {
      night = {
        tone: "bad",
        visual: "desk-shut",
        text: "The night desk lost nightdesk and has no named-login note.",
        cause: "The shared login came off, and no named way in replaced it."
      };
      priya = {
        tone: "bad",
        visual: "door-shut",
        text: "Priya is in the lobby at 6:30 with no account.",
        cause: "Both unsigned accounts were turned off, and no invite was sent."
      };
      clinic = {
        tone: "bad",
        visual: "clinic-open",
        text: "Named clinic users can work. The morning lead is building Priya a login while the clinic is supposed to open.",
        cause: "Disabling the accounts was only half the move."
      };
    } else if (endId === "end-green") {
      night = {
        tone: "bad",
        visual: state.nightdesk === "off" ? "desk-shut" : "desk-shared",
        text: state.nightdesk === "off" ? "The night desk is hunting for a named way in." : "The night desk still needs the shared login.",
        cause: "The open items stayed in private notes, so the night desk never received the plan."
      };
      priya = {
        tone: state.priya === "invited" ? "ok" : "bad",
        visual: state.priya === "invited" ? "door-open" : "door-shut",
        text: state.priya === "invited" ? "Priya has an invite. The morning lead still has no written open items." : "Priya still has no confirmed account.",
        cause: "A green check did not put the open items where the morning lead could use them."
      };
      clinic = {
        tone: "bad",
        visual: "clinic-open",
        text: "The floor stood down on a green check. The morning lead has to reconstruct the night.",
        cause: "Private notes turned the checklist green and never reached the morning shift."
      };
    } else if (endId === "end-skip-noted") {
      night = {
        tone: "bad",
        visual: "desk-shared",
        text: "The overnight desk used nightdesk. Your note is in the channel.",
        cause: "The review was closed with a warning, and the shared login was still the way in."
      };
      priya = {
        tone: "bad",
        visual: "door-shut",
        text: "Priya cannot sign in.",
        cause: "The exception was written down. Priya still had no named invite."
      };
      clinic = {
        tone: "bad",
        visual: "clinic-open",
        text: "The clinic opens. The morning lead finds the note and improvises while patients are already waiting.",
        cause: "The note recorded the hole. It did not close it."
      };
    } else {
      night = {
        tone: "bad",
        visual: "desk-shared",
        text: "The overnight desk used a shared login. Nobody else has the story.",
        cause: "The review was closed quietly, so the morning shift inherited a rumor."
      };
      priya = {
        tone: "bad",
        visual: "door-shut",
        text: "Priya is in the lobby.",
        cause: "Nobody sent Priya a named account."
      };
      clinic = {
        tone: "bad",
        visual: "clinic-open",
        text: "The review is green. The morning lead calls you because nobody else knows why.",
        cause: "A complete checkbox was treated as a handoff."
      };
    }
    return [
      { time: "5:40 a.m.", title: "Night desk", tone: night.tone, visual: night.visual, text: night.text, cause: night.cause },
      { time: "6:30 a.m.", title: "Priya Shah", tone: priya.tone, visual: priya.visual, text: priya.text, cause: priya.cause },
      { time: "7:00 a.m.", title: "Clinic", tone: clinic.tone, visual: clinic.visual, text: clinic.text, cause: clinic.cause }
    ];
  }

  function paintMorningVisual(beat) {
    var box = document.getElementById("morning-visual");
    if (beat.visual === "desk-named") {
      box.innerHTML = '<div class="scene-desk"><strong>Night desk tries to sign in · 5:40</strong><div class="scene-terminal">login: r.chen<br>intake board: open<br>account: named</div><div class="login-row"><span class="login-chip is-named">r.chen</span></div></div>';
    } else if (beat.visual === "desk-shared") {
      box.innerHTML = '<div class="scene-desk"><strong>Night desk tries to sign in · 5:40</strong><div class="scene-terminal">login: nightdesk<br>intake board: open<br>names on the log: none</div><div class="login-row"><span class="login-chip is-shared">nightdesk</span></div></div>';
    } else if (beat.visual === "desk-shut") {
      box.innerHTML = '<div class="scene-desk"><strong>Night desk tries to sign in · 5:40</strong><div class="scene-terminal">login: nightdesk<br>result: refused<br>intake board: closed</div></div>';
    } else if (beat.visual === "door-open") {
      box.innerHTML = '<div class="scene-door is-open"><strong>Priya arrives at the door · 6:30</strong><p>The named invite is waiting. She signs in with an account that belongs to her.</p></div>';
    } else if (beat.visual === "door-told") {
      box.innerHTML = '<div class="scene-door is-open"><strong>Priya arrives at the door · 6:30</strong><p>She is told the start moved with the clinic. She is not left guessing in the lobby.</p></div>';
    } else if (beat.visual === "door-shut") {
      box.innerHTML = '<div class="scene-door is-shut"><strong>Priya arrives at the door · 6:30</strong><p>The door stays shut. She has no account.</p></div>';
    } else if (beat.visual === "clinic-open") {
      box.innerHTML = '<div class="scene-clinic is-open"><strong>The clinic at 7:00</strong><p>The floor opens. What happens next depends on the night you left.</p></div>';
    } else {
      box.innerHTML = '<div class="scene-clinic is-shut"><strong>The clinic at 7:00</strong><p>The floor stays dark.</p></div>';
    }
  }

  function showMorningBeat() {
    var endId = state.endingId;
    var beats = morningBeats(endId);
    var beat = beats[state.morningBeat];
    var morning = document.getElementById("morning");
    morning.setAttribute("data-beat", String(state.morningBeat + 1));
    document.getElementById("morning-clock").textContent = beat.time;
    document.getElementById("header-clock").textContent = beat.time;
    var scene = document.getElementById("morning-scene");
    scene.className = "morning-scene " + (beat.tone === "ok" ? "is-good" : "is-bad");
    scene.innerHTML = "<strong>" + beat.time + " · " + beat.title + "</strong><p>" + beat.text + "</p>";
    document.getElementById("morning-cause").textContent = beat.cause;
    paintMorningVisual(beat);
    var next = document.getElementById("morning-next");
    var debrief = document.getElementById("to-debrief");
    if (state.morningBeat === 0) {
      next.hidden = false;
      next.textContent = "See 6:30";
      debrief.hidden = true;
    } else if (state.morningBeat === 1) {
      next.hidden = false;
      next.textContent = "See 7:00";
      debrief.hidden = true;
    } else {
      next.hidden = true;
      debrief.hidden = false;
    }
  }

  function showMorning() {
    clearPending();
    state.phase = "morning";
    state.endingId = endingFromState();
    state.morningBeat = 0;
    var end = endings[state.endingId];
    document.getElementById("call").hidden = true;
    document.getElementById("morning").hidden = false;
    document.getElementById("header-clock").hidden = false;
    document.getElementById("pressure").hidden = true;
    document.getElementById("morning-title").textContent = end.title;
    showMorningBeat();
    document.getElementById("morning-title").focus();
  }

  function competencyChecks() {
    var opened = state.listOpen;
    var openedEarly = state.openedBeforeCommit;
    var sharedSafe = state.nightdesk === "off" || state.date === "moved";
    var planGiven = state.planGiven || state.reasonForwarded;
    var refusalOnly = state.date === "moved" && !state.reasonForwarded;
    var handoff = state.handoff === "channel";
    var partialHandoff = state.handoff === "noted";
    return [
      {
        name: "Confirms the facts before committing the date",
        level: openedEarly ? "observed" : (opened ? "partial" : "missing"),
        evidence: openedEarly
          ? "The list came up before a yes, a stamp, or a blind escalation."
          : (opened ? "The list was opened, but only after the date or the review had already been treated as settled." : "The date was treated as settled without opening the list.")
      },
      {
        name: "Tells a shared login apart from a person who needs access",
        level: state.sharedKnown && state.priyaKnown && sharedSafe && state.priya === "invited" ? "observed" : (state.sharedKnown || state.priyaKnown ? "partial" : "missing"),
        evidence: state.sharedKnown
          ? (sharedSafe ? "The shared login was named and then taken off the morning path, or the date moved because of it." : "The shared login was named and still left in the morning path.")
          : "The two unsigned accounts were never separated into a shared login and a person."
      },
      {
        name: "Gives the stakeholder a plan or a written reason",
        level: planGiven ? "observed" : (refusalOnly ? "partial" : "missing"),
        evidence: planGiven
          ? "A plan or a forwardable reason was given on the call."
          : (refusalOnly ? "The standard was held, but the stakeholder received a refusal without a usable reason." : "The stakeholder received a yes, a quiet close, or a green check, not a plan.")
      },
      {
        name: "Leaves a handoff the next shift can use",
        level: handoff ? "observed" : (partialHandoff ? "partial" : "missing"),
        evidence: handoff
          ? "The night desk or the morning lead received the open items in a place they can use."
          : (partialHandoff ? "A warning or a note was left. The open accounts and the owner were still unfinished." : "The next shift inherited a closed review, private notes, or silence.")
      },
      {
        name: "Uses a manager without handing off the decision",
        level: !state.julesAsked ? (openedEarly ? "observed" : "missing") : (state.committedEarly ? "missing" : "observed"),
        evidence: !state.julesAsked
          ? (openedEarly ? "Jules was not asked. The specialist opened the list and owned the customer conversation." : "Jules was not asked, and the list was not opened before the date was treated as settled.")
          : (state.committedEarly ? "Jules was asked, and the review was still stamped before the list was opened." : "Jules was used as a second voice. The specialist still went back to the list and the customer.")
      }
    ];
  }

  function keyDecisions() {
    var keys = [];
    state.path.forEach(function (step) {
      if (/Opened the access review|Pressed the stamp|Took nightdesk off|Handed Priya|Sent the open items|Kept the open items|Reversed the yes|Moved the launch|Left nightdesk|Turned both|Closed the review|Wrote the exception|Left both/.test(step.did)) {
        keys.push(step);
      }
    });
    if (!keys.length) keys = state.path.slice(0, 3);
    return keys.slice(0, 5);
  }

  function showDebrief() {
    clearPending();
    state.phase = "debrief";
    var end = endings[state.endingId || endingFromState()];
    document.getElementById("opening").hidden = true;
    document.getElementById("call").hidden = true;
    document.getElementById("morning").hidden = true;
    document.getElementById("debrief").hidden = false;
    document.getElementById("header-clock").hidden = true;
    document.getElementById("pressure").hidden = true;
    document.getElementById("debrief-kicker").textContent = sampleMode ? "Sample debrief" : "Debrief";
    document.getElementById("debrief-title").textContent = "The decisions that mattered";
    document.getElementById("sample-banner").hidden = !sampleMode;
    document.getElementById("join-from-sample").hidden = !sampleMode;
    document.getElementById("replay").textContent = sampleMode ? "Play the sample path again" : "Run it again";
    document.getElementById("debrief-lede").textContent = end.title + " " + end.lede;
    document.getElementById("replay-list").innerHTML = keyDecisions().map(function (step) {
      return "<li><strong>" + step.clock + " · " + step.did + "</strong><p>" + (step.cause || step.note) + "</p></li>";
    }).join("");
    document.getElementById("debrief-readout").innerHTML =
      "<p><strong>Launch.</strong> " + end.launch + "</p>" +
      "<p><strong>Access.</strong> " + end.risk + "</p>" +
      "<p><strong>Relationship.</strong> " + end.trust + "</p>";
    var checks = competencyChecks();
    document.getElementById("debrief-standard").innerHTML =
      "<h3>Competencies a manager would coach</h3>" +
      "<p>These are observation points for a coached replay. They are not a score, and finishing the scenario is not the measure.</p>" +
      "<ul>" + checks.map(function (item) {
        var word = item.level === "observed" ? "Observed on this path. " : (item.level === "partial" ? "Partial on this path. " : "Not observed on this path. ");
        return '<li class="' + (item.level === "observed" ? "met" : (item.level === "partial" ? "partial" : "miss")) + '"><strong>' + item.name + ".</strong> " + word + item.evidence + "</li>";
      }).join("") + "</ul>";
    document.getElementById("debrief-coach").innerHTML =
      "<h3>What this path protected, and what it traded</h3>" +
      "<p><strong>Protected.</strong> " + end.protected + "</p>" +
      "<p><strong>Traded.</strong> " + end.traded + "</p>" +
      "<p>" + end.coach + "</p>" +
      "<p>If the call ran again, a manager would listen for a line closer to this: " + end.model + "</p>";
    document.getElementById("debrief-questions").innerHTML =
      "<h3>Questions a manager would ask on this replay</h3>" +
      "<ul>" + end.questions.map(function (item) { return "<li>" + item + "</li>"; }).join("") + "</ul>";
    var teach = document.getElementById("teach-list");
    teach.innerHTML = "";
    end.teach.forEach(function (item) {
      var li = document.createElement("li");
      if (!state.eliIn && /VP|Eli/.test(item)) {
        li.textContent = "A date the floor has already been told is a reason to open the list, not a reason to skip it.";
      } else {
        li.textContent = item;
      }
      teach.appendChild(li);
    });
    document.getElementById("transfer-note").textContent =
      "On a live go-live, the same standard would be whether the next shift can open without a shared login, a locked starter, or a callback to reconstruct the night.";
    document.getElementById("coach-detail").open = false;
    document.getElementById("debrief-title").focus();
  }

  function startClock() {
    clockTimer = window.setInterval(function () {
      if (state.phase !== "call" || !pressureOn) return;
      if (state.minutes < 22 * 60 + 50) {
        state.minutes += 1;
        paintClock();
      }
    }, 8000);
    idleTimer = window.setInterval(function () {
      if (state.phase !== "call" || state.readyToClose || !pressureOn) return;
      state.idle += 1;
      if (state.idle === 22 && !state.listOpen && !state.yesGiven) {
        setSpeaker("mara", "I need an answer. The floor is waiting, and that folder is still closed.");
        addChat("Floor lead", "Still waiting on that review.");
        render();
      } else if (state.idle === 28 && state.listOpen && bothKnown() && state.nightdesk !== "off" && !state.nightAsked) {
        askOvernight();
      } else if (state.idle === 24 && state.yesGiven && !state.nightAsked) {
        askOvernight();
      }
    }, 1000);
  }

  function startCall() {
    reset();
    sampleMode = false;
    state.phase = "call";
    document.getElementById("opening").hidden = true;
    document.getElementById("debrief").hidden = true;
    document.getElementById("morning").hidden = true;
    document.getElementById("call").hidden = false;
    document.getElementById("header-clock").hidden = false;
    document.getElementById("pressure").hidden = false;
    setSpeaker("mara", "We're live at 7. I already told the floor. Two contractor accounts never signed in. Mark the access review complete?");
    addChat("Floor lead", "Mara said 7 is locked. Need the access review green.");
    startAudio();
    startClock();
    render();
    document.getElementById("speech").focus({ preventScroll: true });
    later(function () {
      if (state.phase === "call" && !state.listOpen && state.review !== "complete") {
        addChat("Mara Okonkwo", "The folder is on your desk. I still need a yes.");
        render();
      }
    }, reduceMotion ? 100 : 2200);
  }

  function runSample() {
    reset();
    sampleMode = true;
    state.phase = "call";
    setSpeaker("mara", "We're live at 7. I already told the floor. Two contractor accounts never signed in. Mark the access review complete?");
    act("open-list");
    act("id-shared");
    act("id-priya");
    act("shared-off");
    act("invite");
    act("write-note");
    state.placed = { decision: true, shared: true, priya: true, owner: true };
    act("send-handoff");
    state.endingId = "end-clean";
    showDebrief();
  }

  function startAudio() {
    if (muted) return;
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (hum) return;
    var osc = audioCtx.createOscillator();
    var osc2 = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = "sine";
    osc2.type = "sine";
    osc.frequency.value = 92;
    osc2.frequency.value = 138;
    gain.gain.value = 0.012;
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc2.start();
    hum = { osc: osc, osc2: osc2, gain: gain };
  }
  function stopAudio() {
    if (!hum) return;
    try { hum.osc.stop(); hum.osc2.stop(); } catch (e) {}
    hum = null;
  }
  function ping() {
    if (muted || !audioCtx) return;
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.frequency.value = 520;
    gain.gain.value = 0.03;
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.05);
  }

  function openAbout() {
    var dialog = document.getElementById("about");
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector("#brief-title").setAttribute("tabindex", "-1");
    dialog.querySelector("#brief-title").focus();
  }

  function bindDrag() {
    var card = document.getElementById("nd-card");
    var off = document.getElementById("nd-off");
    var shared = document.getElementById("card-shared");
    [card, shared].forEach(function (el) {
      if (!el) return;
      el.addEventListener("dragstart", function (event) {
        dragId = "nightdesk";
        if (event.dataTransfer) event.dataTransfer.setData("text/plain", "nightdesk");
      });
    });
    if (off) {
      off.addEventListener("dragover", function (event) { event.preventDefault(); });
      off.addEventListener("drop", function (event) {
        event.preventDefault();
        if (dragId === "nightdesk") act("shared-off");
        dragId = "";
      });
    }
    document.querySelectorAll("[data-chip]").forEach(function (chip) {
      chip.addEventListener("dragstart", function (event) {
        dragId = chip.getAttribute("data-chip");
        if (event.dataTransfer) event.dataTransfer.setData("text/plain", dragId);
      });
      chip.addEventListener("click", function () {
        state.placed[chip.getAttribute("data-chip")] = true;
        render();
      });
    });
    document.querySelectorAll("[data-slot]").forEach(function (slot) {
      slot.addEventListener("dragover", function (event) { event.preventDefault(); });
      slot.addEventListener("drop", function (event) {
        event.preventDefault();
        var id = (event.dataTransfer && event.dataTransfer.getData("text/plain")) || dragId;
        if (id && id === slot.getAttribute("data-slot")) {
          state.placed[id] = true;
          render();
        }
        dragId = "";
      });
      slot.addEventListener("click", function () {
        state.placed[slot.getAttribute("data-slot")] = true;
        render();
      });
    });
  }

  document.getElementById("pickup").addEventListener("click", startCall);
  document.getElementById("sample-debrief").addEventListener("click", runSample);
  document.getElementById("join-from-sample").addEventListener("click", startCall);
  document.getElementById("open-folder").addEventListener("click", function () { act("open-list"); });
  document.getElementById("stamp-press").addEventListener("click", function () { act("stamp"); });
  document.getElementById("stamp-away").addEventListener("click", function () { act("stamp-away"); });
  document.getElementById("cards").addEventListener("click", function (event) {
    var btn = event.target.closest("[data-act]");
    if (btn) act(btn.getAttribute("data-act"));
  });
  document.getElementById("desk-actions").addEventListener("click", function (event) {
    var btn = event.target.closest("[data-act]");
    if (btn) act(btn.getAttribute("data-act"));
  });
  document.getElementById("say").addEventListener("click", function (event) {
    var btn = event.target.closest("[data-act]");
    if (btn) act(btn.getAttribute("data-act"));
  });
  document.getElementById("send-handoff").addEventListener("click", function () { act("send-handoff"); });
  document.getElementById("keep-notes").addEventListener("click", function () { act("private-notes"); });
  document.getElementById("speech").addEventListener("click", finishCaption);
  document.getElementById("morning-next").addEventListener("click", function () {
    state.morningBeat += 1;
    showMorningBeat();
  });
  document.getElementById("to-debrief").addEventListener("click", showDebrief);
  document.getElementById("replay").addEventListener("click", function () {
    if (sampleMode) runSample();
    else {
      document.getElementById("debrief").hidden = true;
      document.getElementById("opening").hidden = false;
      reset();
    }
  });
  document.getElementById("mute").addEventListener("click", function () {
    muted = !muted;
    this.setAttribute("aria-pressed", muted ? "true" : "false");
    this.textContent = muted ? "Sound off" : "Sound on";
    if (muted) stopAudio();
    else startAudio();
  });
  document.getElementById("pressure").addEventListener("click", function () {
    pressureOn = !pressureOn;
    this.setAttribute("aria-pressed", pressureOn ? "true" : "false");
    this.textContent = pressureOn ? "Pressure on" : "Pressure off";
    if (state) state.idle = 0;
    render();
  });
  document.getElementById("open-about").addEventListener("click", openAbout);
  document.getElementById("open-about-2").addEventListener("click", openAbout);
  reset();
})();

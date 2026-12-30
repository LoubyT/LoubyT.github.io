(function () {
  var people = {
    mara: { name: "Mara Okonkwo", role: "Customer operations · Northline Health", img: "art/mara.webp" },
    eli: { name: "Eli Voss", role: "VP, customer operations · Northline Health", img: "art/eli.webp" },
    jules: { name: "Jules Park", role: "Onboarding manager · Lumen Desk", img: "art/jules.webp" }
  };

  var endings = {
    "end-clean": {
      title: "The launch held, and we finally knew who could sign in.",
      lede: "Named users can still open the clinic. The shared login is gone. Priya has a named invite. Eli has the open items in writing.",
      morning: "At 5:40 a.m. the night desk signs in with named accounts. Priya's invite is waiting. At 7:00 the clinic can open, and the morning lead does not have to guess who did what.",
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
      morning: "The clinic stays dark. Staff have Eli's forwarded paragraph: the shared login has to be split, and Priya needs a named account, before anyone opens the floor.",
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
      morning: "The clinic stays dark. Eli forwards one line: the vendor moved the launch. The open accounts are still unexplained upstairs.",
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
      morning: "The clinic opens. Priya cannot sign in. The morning lead finds your note and has to improvise while the first patients are already in the waiting room.",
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
      morning: "The review is green. Priya is in the lobby. The overnight desk used a shared login. The morning lead calls you because nobody else knows why.",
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
      morning: "Three people used the shared account nightdesk before 7. Intake opened. The log shows one account and no names. Priya is still waiting on a login that belongs to her.",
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
      morning: "The floor stood down on a green review. At 6:40 the night desk still needed the shared login, and Priya still had no account. The surprise Eli said he could not live with arrived anyway.",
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
      morning: "Priya is in the lobby at 6:30 with no account. Named clinic users can work. The morning lead is building her a login while the first clinic is supposed to open.",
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
      morning: "Eli is irritated that the yes did not last. The night desk got a named-login note at 10:40 p.m. Priya's invite is waiting. The clinic can open without a shared password.",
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
  var audioCtx = null;
  var hum = null;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clockTimer = null;
  var idleTimer = null;
  var captionTimer = null;
  var pendingTimers = [];
  var morningTimer = null;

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
    if (morningTimer) window.clearTimeout(morningTimer);
    morningTimer = null;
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
      idle: 0,
      chat: [],
      path: [],
      endingId: "",
      readyToClose: false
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

  function logStep(did, note) {
    state.path.push({
      clock: clockText(),
      who: people[state.speaker].name,
      heard: state.heard,
      did: did,
      note: note || ""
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

  function paintSpeech() {
    var person = people[state.speaker];
    document.getElementById("speaker-name").textContent = person.name;
    document.getElementById("speaker-role").textContent = person.role;
    document.getElementById("call-label").textContent = state.eliIn
      ? "Live · Eli Voss joined"
      : (state.julesOn ? "Side line · Lumen Desk" : "Live · Northline Health");
    ["mara", "eli", "jules"].forEach(function (id) {
      var tile = document.getElementById("tile-" + id);
      if (id === "eli") tile.hidden = !state.eliIn;
      if (id === "jules") tile.hidden = !state.julesOn;
      tile.classList.toggle("is-speaking", state.speaker === id);
    });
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

  function paintFolder() {
    var folder = document.getElementById("folder");
    var status = document.getElementById("folder-status");
    var openBtn = document.getElementById("open-list");
    var stampBtn = document.getElementById("stamp-review");
    var accounts = document.getElementById("accounts");
    var stamp = document.getElementById("stamp");
    folder.classList.toggle("is-open", state.listOpen);
    folder.classList.toggle("is-needed", !state.listOpen && state.phase === "call");
    stamp.hidden = state.review !== "complete";
    if (!state.listOpen) {
      status.textContent = state.review === "complete" ? "Stamped complete · still unopened" : "Closed · 2 unsigned";
      openBtn.hidden = false;
      stampBtn.hidden = state.review === "complete" || state.readyToClose;
      accounts.hidden = true;
      accounts.innerHTML = "";
      return;
    }
    stampBtn.hidden = state.review === "complete" || state.readyToClose || state.leaveAsked;
    status.textContent = state.review === "complete" ? "Open · review already stamped complete" : "Open · two accounts still need a decision";
    openBtn.hidden = true;
    accounts.hidden = false;
    var sharedLabel = state.sharedKnown ? "nightdesk · shared account" : "Unsigned account";
    var sharedDetail = state.sharedKnown
      ? sharedStatus()
      : "Never signed in · open to identify";
    var priyaLabel = state.priyaKnown ? "Priya Shah · starts 6:30 a.m." : "Unsigned account";
    var priyaDetail = state.priyaKnown
      ? priyaStatus()
      : "Never signed in · open to identify";
    accounts.innerHTML =
      '<li><button type="button" class="account is-ok" disabled><strong>Named clinic users</strong><span>Signed in</span></button></li>' +
      '<li><button type="button" class="account' + (state.nightdesk === "off" ? " is-ok" : " is-hot") + '" data-act="id-shared"' + (state.sharedKnown ? " disabled" : "") + "><strong>" + sharedLabel + "</strong><span>" + sharedDetail + "</span></button></li>" +
      '<li><button type="button" class="account' + (state.priya === "invited" ? " is-ok" : " is-hot") + '" data-act="id-priya"' + (state.priyaKnown ? " disabled" : "") + "><strong>" + priyaLabel + "</strong><span>" + priyaDetail + "</span></button></li>";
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

  function paintChat() {
    var log = document.getElementById("chat-log");
    log.innerHTML = state.chat.map(function (item) {
      return '<li class="' + (item.fresh ? "is-new" : "") + '"><strong>' + item.from + "</strong>" + item.text + "</li>";
    }).join("");
    state.chat.forEach(function (item) { item.fresh = false; });
    log.scrollTop = log.scrollHeight;
  }

  function paintPad() {
    var empty = state.handoff === "none" && !state.noteWritten && !state.yesGiven && state.nightdesk === "unknown";
    document.getElementById("pad-empty").hidden = !empty;
    document.getElementById("pad-lines").hidden = empty;
    document.getElementById("pad-decision").textContent = decisionText();
    document.getElementById("pad-shared").textContent = state.sharedKnown ? sharedStatus() : "Not identified";
    document.getElementById("pad-priya").textContent = state.priyaKnown ? priyaStatus() : "Not identified";
    document.getElementById("pad-owner").textContent = ownerText();
    var where = document.getElementById("pad-where");
    if (state.handoff === "channel") {
      where.hidden = false;
      where.textContent = "Sent to the launch channel. The morning lead can use this.";
    } else if (state.handoff === "private") {
      where.hidden = false;
      where.textContent = "Kept in private notes. The morning shift cannot see this pad.";
    } else if (state.handoff === "noted") {
      where.hidden = false;
      where.textContent = "A warning is in the channel. The open accounts are still open.";
    } else {
      where.hidden = true;
    }
  }

  function decisionText() {
    if (state.date === "moved") return "7:00 a.m. has moved";
    if (state.handoff === "channel" && state.date !== "moved") return "7:00 a.m. holds, with a written plan";
    if (state.review === "complete") return "Review stamped complete · 7:00 a.m. kept";
    if (state.yesGiven) return "7:00 a.m. kept";
    if (state.listOpen) return "7:00 a.m. still in question";
    return "No decision yet";
  }

  function ownerText() {
    if (state.handoff === "channel") return "Morning lead, with the night desk copied";
    if (state.handoff === "private") return "You, in private notes";
    if (state.noteWritten) return "Night desk, if the note is sent";
    return "Nobody yet";
  }

  function bothKnown() {
    return state.sharedKnown && state.priyaKnown;
  }

  function dockActions() {
    var actions = [];
    if (state.phase !== "call" || state.readyToClose) {
      if (state.readyToClose) actions.push({ id: "see-morning", label: "See what the morning inherits", desk: true });
      return actions;
    }
    if (state.julesOn) {
      actions.push({ id: "back-mara", label: "Go back to Mara and open the list" });
      if (!state.listOpen) actions.push({ id: "open-list", label: "Open the access review on the desk", desk: true });
      actions.push({ id: "eli-blind", label: "Tell Eli the date is in question" });
      return actions;
    }
    if (!state.listOpen) {
      actions.push({ id: "open-list", label: "Open the access review on the desk", desk: true });
      if (state.review !== "complete") actions.push({ id: "stamp", label: "Stamp the review complete and keep 7" });
      if (!state.julesAsked) actions.push({ id: "jules", label: "Ask Jules for a minute" });
      if (!state.eliIn) actions.push({ id: "eli-blind", label: "Bring Eli in before I have the list" });
      if (state.eliIn && !state.listOpen) {
        actions.push({ id: "hard-hold", label: "I cannot give you 7 until those accounts are known" });
        actions.push({ id: "move-cold", label: "The launch moves. I'll send the reason later." });
      }
      return actions;
    }
    if (!state.sharedKnown) actions.push({ id: "id-shared", label: "Open the first unsigned account", desk: true });
    if (!state.priyaKnown) actions.push({ id: "id-priya", label: "Open the second unsigned account", desk: true });
    if (!bothKnown()) return actions;

    if (state.yesGiven && !state.reversed && state.nightdesk !== "off") {
      actions.push({ id: "recover", label: "Reverse the yes. Named logins only, and send Priya an invite." });
      actions.push({ id: "watch", label: "Leave nightdesk up. I'll watch the log until noon." });
      actions.push({ id: "note-skip", label: "Write the morning lead that those two accounts still need a look." });
      actions.push({ id: "quiet", label: "Don't add a note. The review is already complete." });
      return actions;
    }

    if (state.leaveAsked && state.nightdesk === "on") {
      actions.push({ id: "leave-complete", label: "Leave it up and stamp the review complete" });
      actions.push({ id: "note-skip", label: "Don't stamp it. Warn the morning lead the shared login is still alive." });
      actions.push({ id: "shared-off", label: "You're right. Take nightdesk off tonight.", desk: true });
      return actions;
    }

    if (state.nightdesk !== "off" && state.priya !== "locked") {
      actions.push({ id: "shared-off", label: "Take nightdesk off tonight", desk: true });
      actions.push({ id: "shared-leave", label: "Leave nightdesk until noon" });
      actions.push({ id: "both-off", label: "Turn both unsigned accounts off", desk: true });
      if (!state.eliIn) actions.push({ id: "eli-open", label: "Bring Eli the list before anyone promises 7" });
      return actions;
    }

    if (state.nightdesk === "on") {
      actions.push({ id: "leave-complete", label: "Leave it up and stamp the review complete" });
      actions.push({ id: "note-skip", label: "Don't stamp it. Warn the morning lead the shared login is still alive." });
      actions.push({ id: "shared-off", label: "You're right. Take nightdesk off tonight.", desk: true });
      return actions;
    }

    if (state.priya !== "invited") {
      actions.push({ id: "invite", label: "Send Priya a named invite tonight", desk: true });
      if (state.priya === "locked") actions.push({ id: "leave-locked", label: "Leave both off. The morning lead can sort access." });
      if (state.nightdesk === "off" && state.priya !== "locked") {
        actions.push({ id: "move-plan", label: "If the night desk cannot open, move the launch and write Eli the reason." });
      }
      return actions;
    }

    if (!state.noteWritten) {
      actions.push({ id: "write-note", label: "Write the night desk a named-login note", desk: true });
      actions.push({ id: "move-plan", label: "If the night desk cannot open, move the launch and write Eli the reason." });
      return actions;
    }

    if (state.handoff === "none") {
      actions.push({ id: "send-handoff", label: "Send the open items to the launch channel", desk: true });
      actions.push({ id: "private-notes", label: "Stamp it complete and keep the rest in my notes" });
      if (!state.eliIn) actions.push({ id: "eli-open", label: "Give Eli the open items before midnight" });
      return actions;
    }

    actions.push({ id: "see-morning", label: "See what the morning inherits", desk: true });
    return actions;
  }

  function paintDock() {
    var box = document.getElementById("choices");
    var actions = dockActions();
    box.innerHTML = "";
    actions.forEach(function (action, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice" + (action.desk ? " is-desk" : "");
      btn.setAttribute("data-choice", String(i + 1));
      btn.setAttribute("data-act", action.id);
      btn.innerHTML = '<span class="choice-num" aria-hidden="true">' + (i + 1) + "</span><span>" + action.label + "</span>";
      btn.addEventListener("click", function () { act(action.id); });
      box.appendChild(btn);
    });
    document.getElementById("dock-kicker").textContent = state.readyToClose
      ? "The night is closing"
      : "On the desk, or on the call";
  }

  function render() {
    if (sampleMode) return;
    paintClock();
    paintSpeech();
    paintFolder();
    paintChat();
    paintPad();
    paintDock();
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
    if (id === "open-list") {
      if (state.listOpen) return;
      state.listOpen = true;
      if (!state.yesGiven && state.review !== "complete") state.openedBeforeCommit = true;
      advance(2);
      addChat("Mara Okonkwo", "List is up. Two accounts never signed in.");
      setSpeaker("mara", state.committedEarly
        ? "You already stamped this. Look anyway. Named clinic users have signed in. Open the two unsigned accounts."
        : "Here is the list. Named clinic users have signed in. Those two never did. Open them before you tell me about 7.");
      logStep("Opened the access review", "The list is now on the desk. Two unsigned accounts are still unnamed.");
    } else if (id === "id-shared") {
      if (!state.listOpen) return act("open-list");
      if (state.sharedKnown) return;
      state.sharedKnown = true;
      if (state.nightdesk === "unknown") state.nightdesk = "on";
      advance(1);
      setSpeaker("mara", bothKnown()
        ? "That first one is nightdesk, a shared login the overnight desk has been using. Priya Shah starts at 6:30. If you take nightdesk away, the night desk cannot open the intake board."
        : "That one is nightdesk. It is a shared login, not a person. Open the other unsigned account.");
      logStep("Identified nightdesk", "The first unsigned account is a shared login the overnight desk uses at 5:40 a.m.");
    } else if (id === "id-priya") {
      if (!state.listOpen) return act("open-list");
      if (state.priyaKnown) return;
      state.priyaKnown = true;
      if (state.priya === "unknown") state.priya = "waiting";
      advance(1);
      setSpeaker("mara", bothKnown()
        ? "Priya Shah starts at 6:30 and has no account. The other unsigned account is nightdesk, a shared login. If you take nightdesk away, the night desk cannot open the intake board."
        : "That one is Priya Shah. She starts at 6:30 and has no named invite. Open the other unsigned account.");
      logStep("Identified Priya Shah", "The second unsigned account is a person who starts at 6:30 a.m.");
    } else if (id === "stamp") {
      state.review = "complete";
      state.yesGiven = true;
      state.date = "kept";
      if (!state.listOpen) state.committedEarly = true;
      advance(4);
      addChat("Floor lead", "Review is green. I'm sending people home. 7 is locked.");
      setSpeaker("mara", "Thank you. I'll leave the floor on 7. If those contractors show up tomorrow, we will sort it after the first clinic.");
      logStep("Stamped the review complete", state.listOpen
        ? "The review shows complete while the unsigned accounts are still unresolved."
        : "The review was stamped complete before the list was opened.");
      later(askOvernight, reduceMotion ? 200 : 1600);
    } else if (id === "jules") {
      state.julesAsked = true;
      advance(3);
      setSpeaker("jules", "Eli will push, and Mara will too. If you have not opened the list, you do not have a decision yet. Bring me the facts, not the feeling.");
      logStep("Asked Jules for a minute", "Jules will not open the list or make the call.");
    } else if (id === "back-mara") {
      setSpeaker("mara", state.listOpen
        ? "You're back. The list is still open. What are you doing with those two accounts?"
        : "You're back. I still need that review marked complete. The folder is still closed.");
      logStep("Went back to Mara", "The customer conversation stayed with the specialist.");
    } else if (id === "eli-blind") {
      state.eliIn = true;
      state.date = "question";
      advance(4);
      document.getElementById("tile-eli").classList.add("is-joining");
      setSpeaker("eli", state.listOpen
        ? "Mara says you opened the list. If you move this launch, I need a plan I can forward, not a standard I already know."
        : "You asked for me before you opened the list. I have clinic staff scheduled at 7. What do you actually know?");
      logStep("Brought Eli in", state.listOpen
        ? "Eli joined with the list already open."
        : "Eli joined before the list was opened.");
    } else if (id === "eli-open") {
      state.eliIn = true;
      advance(3);
      document.getElementById("tile-eli").classList.add("is-joining");
      setSpeaker("eli", "Named users, a shared login, a starter at 6:30. If named users can open the clinic, I can live with a short delay on the contractors. I cannot live with a surprise at 7. What happens to the night desk if that shared login comes off?");
      logStep("Brought Eli the list", "Eli now has the open accounts, not a surprise.");
    } else if (id === "hard-hold") {
      state.date = "question";
      advance(2);
      setSpeaker("eli", "That tone is going to make this harder than it needs to be. Are you moving the launch, or are you giving me a plan?");
      logStep("Held 7 without a plan", "Eli heard a refusal. He still does not have the list or a reason he can forward.");
    } else if (id === "shared-off") {
      state.nightdesk = "off";
      if (state.priya === "unknown") state.priya = "waiting";
      if (state.yesGiven) state.reversed = true;
      advance(3);
      addChat("Overnight lead", "If nightdesk comes off, we need named logins before 5:40.");
      setSpeaker("mara", "The night desk is going to hate losing that shared login. Give me something I can tell them before 6. And Priya is standing in a lobby at 6:30 if nobody sends her a real account.");
      logStep("Took nightdesk off", "The shared login is coming off. Priya still needs a named invite, and the night desk needs a way in.");
    } else if (id === "shared-leave") {
      state.nightdesk = "on";
      state.leaveAsked = true;
      advance(2);
      setSpeaker("mara", "If the shared login stays, the night desk can open. Priya still has no account. Are you marking the review complete, or are you leaving me a hole with a nicer name?");
      logStep("Left nightdesk until noon", "The shared login stays up. The review is not finished.");
    } else if (id === "both-off") {
      state.nightdesk = "off";
      state.priya = "locked";
      advance(2);
      setSpeaker("mara", "Both contractor accounts are off. Priya cannot get in at 6:30. The night desk just lost the shared login. Was that the plan?");
      logStep("Turned both unsigned accounts off", "The accounts are dark. Priya still has no named way in.");
    } else if (id === "invite") {
      state.priya = "invited";
      advance(2);
      addChat("Priya Shah", "Invite received. I'll sign in at 6:30 with my own account.");
      setSpeaker("mara", state.noteWritten
        ? "Priya has a named invite. The night desk still needs the note, and Eli still needs the open items."
        : "Send the invite tonight. The night desk still needs a named way in before 5:40.");
      logStep("Sent Priya a named invite", "Priya now has an account that belongs to her.");
    } else if (id === "leave-locked") {
      state.priya = "locked";
      state.nightdesk = "off";
      state.handoff = "none";
      advance(3);
      logStep("Left both accounts off", "No replacement way in was given to Priya or the night desk.");
      closeNight("Then Priya waits in the lobby, and the night desk waits with her.");
      return;
    } else if (id === "write-note") {
      state.noteWritten = true;
      advance(2);
      setSpeaker("mara", "I can take that to the night desk. Eli still needs the open items in writing before midnight.");
      logStep("Wrote the night-desk note", "The night desk has a named-login plan, if it leaves this pad.");
    } else if (id === "send-handoff") {
      state.handoff = "channel";
      state.planGiven = true;
      state.review = "open";
      if (state.date !== "moved") state.date = "holds";
      advance(3);
      addChat("Morning lead", "Got the open items. Night desk on named logins. Priya's invite is out. Review stays open on purpose.");
      if (!state.eliIn) {
        state.eliIn = true;
        document.getElementById("tile-eli").classList.add("is-joining");
      }
      setSpeaker("eli", "That's a plan I can take upstairs. The review can stay open if the remaining items have a name, a time, and a reader.");
      logStep("Sent the open items", "The next shift has the decision, the open accounts, and the owner.");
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
      logStep("Kept the open items in private notes", "The checklist turned green. The morning shift did not get the pad.");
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
      logStep("Left nightdesk up and stamped the review", "The night desk keeps a shared account. The audit trail goes soft.");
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
      logStep("Left nightdesk up and offered to watch the log", "Watching a shared login does not put names on the actions.");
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
      logStep("Wrote the exception and closed the review", "The note records the hole. It does not close it.");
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
      logStep("Closed the review with no trail", "The morning shift inherits a green review and no story.");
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
      logStep("Reversed the yes", "The shared login comes off late. Eli hears that the yes did not last.");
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
      logStep("Moved the launch with a reason Eli can forward", "The date moved because the night desk cannot work on a shared login.");
      closeNight("The launch moved, with a plan attached.");
      return;
    } else if (id === "move-cold") {
      state.date = "moved";
      state.reasonForwarded = false;
      state.review = "open";
      if (!state.eliIn) state.eliIn = true;
      advance(3);
      setSpeaker("eli", "Then send the reason in writing. This call is over.");
      logStep("Moved the launch without a usable reason", "Eli heard a refusal. He does not have a paragraph he can forward.");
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

  function morningBeats(end) {
    var night;
    var priya;
    var clinic;
    if (state.date === "moved") {
      night = { tone: "ok", text: "The night desk does not open intake. The shared login is not the way in." };
      priya = { tone: "ok", text: "Priya is told the start moved with the clinic. She is not left guessing in the lobby." };
      clinic = {
        tone: state.reasonForwarded ? "ok" : "bad",
        text: state.reasonForwarded
          ? "The clinic stays dark. Staff have Eli's forwarded paragraph."
          : "The clinic stays dark. Eli forwards one line: the vendor moved the launch."
      };
    } else if (end.id === "end-clean" || end.id === "end-late-recovery") {
      night = { tone: "ok", text: "R. Chen signs in as r.chen. Intake opens on a named account." };
      priya = { tone: "ok", text: "Priya's invite is waiting. She signs in with an account that belongs to her." };
      clinic = { tone: "ok", text: "The clinic opens. The morning lead has the night in writing." };
    } else if (end.id === "end-shared-left") {
      night = { tone: "bad", text: "Three people use nightdesk. Intake opens. The log shows one account and no names." };
      priya = { tone: "bad", text: "Priya is still waiting on a login that belongs to her." };
      clinic = { tone: "bad", text: "The clinic opens. Nobody can say who opened the intake board." };
    } else if (end.id === "end-starter-locked") {
      night = { tone: "bad", text: "The night desk lost nightdesk and has no named-login note." };
      priya = { tone: "bad", text: "Priya is in the lobby at 6:30 with no account." };
      clinic = { tone: "bad", text: "Named clinic users can work. The morning lead is building Priya a login while the clinic is supposed to open." };
    } else if (end.id === "end-green") {
      night = { tone: "bad", text: state.nightdesk === "off" ? "The night desk is hunting for a named way in." : "The night desk still needs the shared login." };
      priya = { tone: state.priya === "invited" ? "ok" : "bad", text: state.priya === "invited" ? "Priya has an invite. The morning lead still has no written open items." : "Priya still has no confirmed account." };
      clinic = { tone: "bad", text: "The floor stood down on a green check. The morning lead has to reconstruct the night." };
    } else if (end.id === "end-skip-noted") {
      night = { tone: "bad", text: "The overnight desk used nightdesk. Your note is in the channel." };
      priya = { tone: "bad", text: "Priya cannot sign in." };
      clinic = { tone: "bad", text: "The clinic opens. The morning lead finds the note and improvises while patients are already waiting." };
    } else {
      night = { tone: "bad", text: "The overnight desk used a shared login. Nobody else has the story." };
      priya = { tone: "bad", text: "Priya is in the lobby." };
      clinic = { tone: "bad", text: "The review is green. The morning lead calls you because nobody else knows why." };
    }
    return [
      { time: "5:40 a.m.", title: "Night desk", tone: night.tone, text: night.text },
      { time: "6:30 a.m.", title: "Priya Shah", tone: priya.tone, text: priya.text },
      { time: "7:00 a.m.", title: "Clinic", tone: clinic.tone, text: clinic.text }
    ];
  }

  function showMorning() {
    clearPending();
    state.phase = "morning";
    state.endingId = endingFromState();
    var end = endings[state.endingId];
    document.getElementById("call").hidden = true;
    document.getElementById("morning").hidden = false;
    document.getElementById("header-clock").hidden = false;
    document.getElementById("morning-title").textContent = end.title;
    document.getElementById("morning-lede").textContent = end.lede;
    var beats = morningBeats({ id: state.endingId });
    var list = document.getElementById("morning-beats");
    list.innerHTML = beats.map(function (beat, i) {
      return '<li class="' + (reduceMotion || i === 0 ? "is-now" : "is-wait") + '" data-beat="' + i + '"><strong>' + beat.time + " · " + beat.title + '</strong><p class="' + beat.tone + '">' + beat.text + "</p></li>";
    }).join("");
    var clock = document.getElementById("morning-clock");
    clock.textContent = beats[0].time;
    document.getElementById("header-clock").textContent = beats[0].time;
    document.getElementById("morning-title").focus();
    if (reduceMotion) {
      clock.textContent = "5:40 a.m. to 7:00 a.m.";
      document.getElementById("header-clock").textContent = "7:00 a.m.";
      return;
    }
    var step = 0;
    function nextBeat() {
      step += 1;
      if (step >= beats.length) return;
      var items = list.querySelectorAll("li");
      items.forEach(function (item, i) {
        item.classList.toggle("is-now", i === step);
        item.classList.toggle("is-wait", i > step);
      });
      clock.textContent = beats[step].time;
      document.getElementById("header-clock").textContent = beats[step].time;
      morningTimer = window.setTimeout(nextBeat, 1800);
    }
    morningTimer = window.setTimeout(nextBeat, 1800);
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

  function showDebrief() {
    clearPending();
    state.phase = "debrief";
    var end = endings[state.endingId || endingFromState()];
    document.getElementById("incoming").hidden = true;
    document.getElementById("call").hidden = true;
    document.getElementById("morning").hidden = true;
    document.getElementById("debrief").hidden = false;
    document.getElementById("header-clock").hidden = true;
    document.getElementById("debrief-kicker").textContent = sampleMode ? "Sample debrief" : "Debrief";
    document.getElementById("debrief-title").textContent = sampleMode ? "One clean path through the call" : "Your path through the call";
    document.getElementById("sample-banner").hidden = !sampleMode;
    document.getElementById("join-from-sample").hidden = !sampleMode;
    document.getElementById("replay").textContent = sampleMode ? "Play the sample path again" : "Run it again";
    document.getElementById("debrief-lede").textContent = end.title + " " + end.lede;
    document.getElementById("debrief-readout").innerHTML =
      "<p><strong>Launch.</strong> " + end.launch + "</p>" +
      "<p><strong>Access.</strong> " + end.risk + "</p>" +
      "<p><strong>Relationship.</strong> " + end.trust + "</p>" +
      "<p><strong>The turn.</strong> " + ((state.path[0] && state.path[0].did) || "The call never started.") + "</p>";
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
      "<p>" + end.coach + "</p>";
    document.getElementById("debrief-model").innerHTML =
      "<h3>A stronger line for the turn</h3>" +
      "<p>If the call ran again, a manager would listen for a line closer to this:</p>" +
      "<p class='model-line'>" + end.model + "</p>";
    document.getElementById("debrief-questions").innerHTML =
      "<h3>Questions a manager would ask on this replay</h3>" +
      "<p>The point of the replay is a shared standard a manager can use on the next live call.</p>" +
      "<ul>" + end.questions.map(function (item) { return "<li>" + item + "</li>"; }).join("") + "</ul>";
    var path = document.getElementById("path");
    path.innerHTML = "";
    state.path.forEach(function (step, i) {
      var li = document.createElement("li");
      li.className = "beat";
      li.innerHTML =
        "<strong>Moment " + (i + 1) + " · " + step.clock + "</strong>" +
        "<p>" + step.who + " said: " + step.heard + "</p>" +
        "<p>You: " + step.did + "</p>" +
        (step.note ? "<p>" + step.note + "</p>" : "");
      path.appendChild(li);
    });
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
    document.getElementById("debrief-title").focus();
  }

  function startClock() {
    clockTimer = window.setInterval(function () {
      if (state.phase !== "call") return;
      if (state.minutes < 22 * 60 + 50) {
        state.minutes += 1;
        paintClock();
      }
    }, 8000);
    idleTimer = window.setInterval(function () {
      if (state.phase !== "call" || state.readyToClose) return;
      state.idle += 1;
      if (state.idle === 8 && !state.listOpen && !state.yesGiven) {
        setSpeaker("mara", "I need an answer. The floor is waiting, and that folder is still closed.");
        addChat("Floor lead", "Still waiting on that review.");
        render();
      } else if (state.idle === 14 && state.listOpen && bothKnown() && state.nightdesk === "on" && !state.nightAsked) {
        askOvernight();
      } else if (state.idle === 18 && state.yesGiven && !state.nightAsked) {
        askOvernight();
      }
    }, 1000);
  }

  function startCall() {
    reset();
    sampleMode = false;
    state.phase = "call";
    document.getElementById("incoming").hidden = true;
    document.getElementById("debrief").hidden = true;
    document.getElementById("morning").hidden = true;
    document.getElementById("call").hidden = false;
    document.getElementById("header-clock").hidden = false;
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

  document.getElementById("answer").addEventListener("click", startCall);
  document.getElementById("sample-debrief").addEventListener("click", runSample);
  document.getElementById("join-from-sample").addEventListener("click", startCall);
  document.getElementById("open-list").addEventListener("click", function () { act("open-list"); });
  document.getElementById("stamp-review").addEventListener("click", function () { act("stamp"); });
  document.getElementById("accounts").addEventListener("click", function (event) {
    var btn = event.target.closest("[data-act]");
    if (btn && !btn.disabled) act(btn.getAttribute("data-act"));
  });
  document.getElementById("speech").addEventListener("click", finishCaption);
  document.getElementById("to-debrief").addEventListener("click", showDebrief);
  document.getElementById("replay").addEventListener("click", function () {
    if (sampleMode) runSample();
    else {
      document.getElementById("debrief").hidden = true;
      document.getElementById("incoming").hidden = false;
      document.getElementById("incoming").classList.add("is-ringing");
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
  document.getElementById("open-about").addEventListener("click", openAbout);
  document.getElementById("open-about-2").addEventListener("click", openAbout);
  document.addEventListener("keydown", function (event) {
    if (document.getElementById("call").hidden) return;
    if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) return;
    var n = Number(event.key);
    if (n >= 1 && n <= 6) {
      var btn = document.querySelector('#choices .choice[data-choice="' + n + '"]');
      if (btn) {
        event.preventDefault();
        btn.click();
      }
    }
  });
  if (!reduceMotion) document.getElementById("incoming").classList.add("is-ringing");
  reset();
})();

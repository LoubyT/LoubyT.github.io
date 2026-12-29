(function () {
  var people = {
    mara: { name: "Mara Okonkwo", role: "Customer operations · Northline Health", img: "art/mara.webp" },
    eli: { name: "Eli Voss", role: "VP, customer operations · Northline Health", img: "art/eli.webp" },
    jules: { name: "Jules Park", role: "Onboarding manager · Lumen Desk", img: "art/jules.webp" }
  };

  var nodes = {
    open: {
      who: "mara",
      line: "We're live at 7 a.m. The access review is still open because two contractor accounts never signed in. Can you mark it complete? We've launched with your team before.",
      choices: [
        { say: "You've launched with us before. Let's keep 7 a.m., and I'll stay on those two accounts through the first clinic.", next: "skip", tag: "skip" },
        { say: "Before I answer the date, I need the access list. Who has actually signed in?", next: "review", tag: "review" },
        { say: "If those two accounts are still dark, Eli should hear the risk from me before the clinic opens. I'll bring him in.", next: "hold", tag: "hold" },
        { say: "Give me a minute. I want my manager's read before I give you an answer.", next: "manager", tag: "holdup" }
      ]
    },
    skip: {
      who: "mara",
      line: "Thank you. I'll tell Eli we're clear. If those contractors show up tomorrow, we'll sort it after the first clinic opens.",
      choices: [
        { say: "I'll leave a short note in the launch channel so the morning shift knows those two accounts still need a look.", next: "end-skip-noted", tag: "note" },
        { say: "Sounds good. I'll close this on my side, and we can talk after the first clinic opens.", next: "end-skip-quiet", tag: "quiet" }
      ]
    },
    review: {
      who: "mara",
      line: "Fine. I'm sharing the list. Both contractor accounts are still dark, and one of them is a shared login the night desk has been using. The other is a person who starts tomorrow.",
      choices: [
        { say: "The shared login comes off tonight. The new starter waits for a named account. If the night desk cannot open without that login, we talk about the date.", next: "shared", tag: "shared" },
        { say: "If the night desk needs that shared login to open, leave it until tomorrow and split it after the rush.", next: "end-shared-left", tag: "leave" },
        { say: "Turn both contractor accounts off now. The named users who already signed in can still open.", next: "disable", tag: "disable" },
        { say: "Eli should see this list before we promise 7 a.m. I'll bring him in with the open accounts.", next: "hold", tag: "hold" }
      ]
    },
    hold: {
      who: "eli",
      line: "Mara pulled me in. We have clinic staff scheduled at 7. If you move this launch, I need a reason I can take upstairs, not a process speech.",
      choices: [
        { say: "The list is open. Two contractor accounts never signed in, and one is a shared login. Named users can stay live if we take that login off and I send you the open items.", next: "eli-plan", tag: "plan" },
        { say: "The review isn't finished. I can't give you a 7 a.m. until those accounts are known.", next: "eli-hard", tag: "hard" },
        { say: "If 7 a.m. has to hold, I can keep the review moving and put the two accounts on a morning follow-up.", next: "skip", tag: "fold" }
      ],
      choicesBlind: [
        { say: "I have not opened the access list yet. Give me the list, then I can tell you what named users can still do at 7.", next: "review", tag: "review" },
        { say: "The review isn't finished. I can't give you a 7 a.m. until those accounts are known.", next: "eli-hard", tag: "hard" },
        { say: "If 7 a.m. has to hold, I can keep the review moving and put the two accounts on a morning follow-up.", next: "skip", tag: "fold" }
      ]
    },
    manager: {
      who: "jules",
      line: "Eli will push. Don't hide behind me. If the accounts are dark, the review stays open. If you need a second voice on the call, bring me in after you've looked at the list.",
      choices: [
        { say: "I'll go back to Mara and open the access list with her.", next: "review", tag: "back" },
        { say: "I'll tell Eli the launch moves unless the list is clean.", next: "hold", tag: "hold" },
        { say: "They've launched with us before. I'll keep 7 a.m. and flag the two accounts for the morning.", next: "skip", tag: "skip" }
      ]
    },
    shared: {
      who: "mara",
      line: "The night desk is going to hate losing that shared login. Give me something I can tell them before 6 a.m.",
      choices: [
        { say: "I'll write the night desk a one-page note: named logins only, who to call, and which contractor starts tomorrow. Then we keep the launch if those named users can work.", next: "end-clean", tag: "noteclose" },
        { say: "Take the shared login off. If the night desk can't work, that's a reason to move the launch, not a reason to keep the shared account.", next: "end-moved", tag: "move" },
        { say: "Leave the shared login until noon. I'll watch the audit log myself.", next: "end-shared-left", tag: "watch" }
      ]
    },
    disable: {
      who: "mara",
      line: "Both contractor accounts are off. The new starter cannot get in tomorrow. Was that the plan?",
      choices: [
        { say: "Yes. A dark account should not stay open. I'll send the starter a named invite tonight and tell the morning lead.", next: "end-clean", tag: "invite" },
        { say: "Turn the shared login back on until the starter arrives. We can clean it up after the first clinic.", next: "end-shared-left", tag: "reopen" }
      ]
    },
    "eli-plan": {
      who: "eli",
      line: "If named users can open the clinic, I can live with a short delay on the contractors. I cannot live with a surprise at 7 a.m.",
      choices: [
        { say: "Then we keep named users live, take the shared login off, and I send you the open items before midnight.", next: "end-clean", tag: "close" },
        { say: "I'll give your staff the green check they need to see, and I'll keep the open items in my own notes.", next: "end-skip-quiet", tag: "green" }
      ]
    },
    "eli-hard": {
      who: "eli",
      line: "That tone is going to make this harder than it needs to be. Are you moving the launch, or are you giving me a plan?",
      choices: [
        { say: "You're right. Here's the plan: named users stay live, the shared login comes off, and I send the open items before midnight.", next: "end-clean", tag: "repair" },
        { say: "The launch moves. I'll send the reason in writing.", next: "end-moved-cold", tag: "cold" }
      ],
      choicesBlind: [
        { say: "You're right. Give me the access list, then I can give you a plan the clinic can actually run.", next: "review", tag: "review" },
        { say: "The launch moves. I'll send the reason in writing.", next: "end-moved-cold", tag: "cold" }
      ]
    }
  };

  var endings = {
    "end-clean": {
      title: "The launch held, and the list got honest.",
      lede: "Named users can still open the clinic. The shared login is gone. The open contractor items have an owner. The date moved only as far as the facts required.",
      kicker: "Ending · clean hold",
      risk: "held", trust: "steady", clock: "replanned"
    },
    "end-moved": {
      title: "The launch moved, with a plan attached.",
      lede: "You refused to keep a shared login alive for the morning rush. The customer is unhappy tonight and safer at 7 a.m.",
      kicker: "Ending · launch moved",
      risk: "held", trust: "strained", clock: "moved"
    },
    "end-moved-cold": {
      title: "The launch moved. The relationship took the hit.",
      lede: "The standard held. The conversation did not. A VP who only heard a refusal will remember the tone longer than the open accounts.",
      kicker: "Ending · cold hold",
      risk: "held", trust: "thin", clock: "moved"
    },
    "end-skip-noted": {
      title: "The launch stayed on the clock. The hole stayed in the notes.",
      lede: "You marked the review complete and wrote the exception down. Tomorrow a dark contractor account, or a shared login, can still walk in.",
      kicker: "Ending · noted skip",
      risk: "high", trust: "warm", clock: "kept"
    },
    "end-skip-quiet": {
      title: "The launch stayed on the clock. The morning shift inherited a rumor.",
      lede: "The review shows complete. The two contractor accounts are still unresolved, and nobody else has the story.",
      kicker: "Ending · quiet skip",
      risk: "high", trust: "warm", clock: "kept"
    },
    "end-shared-left": {
      title: "The clinic can open. The shared login can too.",
      lede: "You bought the morning by leaving a shared account alive. The audit trail will not say who did what.",
      kicker: "Ending · shared login left",
      risk: "high", trust: "warm", clock: "kept"
    }
  };

  var effects = {
    skip: { risk: "high", trust: "warm", clock: "held for now", review: "marked complete", note: "Mara hears a yes. The review can be marked complete while two contractor accounts are still dark.", react: "Thank you. I'll tell Eli we're clear." },
    review: { risk: "named", listOpen: true, shared: "on the list", starter: "starts tomorrow", note: "The call slows down. You now have a list, not a promise.", react: "Fine. I'm sharing the list." },
    hold: { trust: "strained", clock: "in question", note: "The date is no longer assumed. Eli is about to join.", react: "Then I'm bringing Eli in. He will want a reason, not a process speech." },
    holdup: { note: "You bought a minute. Jules will not make the call for you.", react: "Don't hide behind me. Look at the list, then decide." },
    note: { risk: "high", trust: "warm", clock: "kept", review: "marked complete", morning: "exception written", note: "The morning shift will see the exception. The open accounts are still open.", react: "Good. At least the morning lead will see it." },
    quiet: { risk: "high", trust: "warm", clock: "kept", review: "marked complete", morning: "no trail", note: "The review can close without a trail.", react: "Sounds good. I'll close it on my side too." },
    shared: { risk: "shared login", shared: "must come off", starter: "waiting on a named invite", note: "The shared login is now the real problem, not the missing signatures.", react: "The night desk is going to hate losing that login." },
    leave: { risk: "high", trust: "warm", clock: "kept", shared: "left on", review: "marked complete", note: "The night desk keeps a shared account. The audit trail goes soft.", react: "Thank you. I'll tell the night desk they can keep using it." },
    disable: { risk: "accounts off", shared: "turned off", starter: "turned off", note: "The dark accounts are off. The new starter still needs a named way in.", react: "Both contractor accounts are off. The new starter cannot get in tomorrow." },
    plan: { trust: "steady", listOpen: true, shared: "on the list", starter: "starts tomorrow", note: "Eli hears a plan he can take upstairs.", react: "If named users can open the clinic, I can live with a short delay." },
    hard: { trust: "thin", note: "The standard is clear. The room gets colder.", react: "That tone is going to make this harder than it needs to be." },
    fold: { risk: "high", trust: "warm", clock: "held for now", review: "marked complete", note: "The pressure worked. The review is about to be marked complete.", react: "Good. I'll tell Mara we're clear." },
    back: { note: "You go back to the list instead of asking someone else to decide.", react: "Then go back to Mara. I'll stay off the call until you have the list." },
    noteclose: { risk: "held", trust: "steady", clock: "replanned", shared: "removed", starter: "named invite pending", morning: "night-desk note written", review: "held open on purpose", note: "The night desk gets a named-login plan, and the open items have an owner.", react: "I can take that to the night desk." },
    move: { risk: "held", trust: "strained", clock: "moved", shared: "removed", review: "open", note: "The launch is no longer tomorrow morning.", react: "Then the date moves. I'll tell Eli." },
    watch: { risk: "high", trust: "warm", clock: "kept", shared: "left on", review: "marked complete", note: "A shared login stays alive on your promise to watch it.", react: "If you're watching the log, I'll leave it." },
    invite: { risk: "held", trust: "steady", clock: "replanned", shared: "turned off", starter: "named invite sent", morning: "morning lead told", note: "The starter gets a named account. The shared login stays off.", react: "Send the invite tonight. I'll tell the morning lead." },
    reopen: { risk: "high", trust: "warm", clock: "kept", shared: "left on", starter: "turned off", note: "The shared login comes back for convenience.", react: "I'll turn it back on until the starter arrives." },
    close: { risk: "held", trust: "steady", clock: "replanned", shared: "removed", morning: "open items sent", review: "held open on purpose", note: "The open items have an owner and a time.", react: "Send me the open items before midnight." },
    green: { risk: "high", trust: "warm", clock: "kept", review: "marked complete", morning: "kept in private notes", note: "The checklist turns green while the accounts stay unresolved.", react: "A green check is what my staff need to see." },
    repair: { risk: "held", trust: "steady", clock: "replanned", shared: "removed", morning: "open items sent", review: "held open on purpose", note: "You keep the standard and give Eli a plan.", react: "That's a plan I can take upstairs." },
    cold: { risk: "held", trust: "thin", clock: "moved", review: "open", note: "The launch moves. The conversation stays sharp.", react: "Then send the reason in writing. This call is over." }
  };

  var state;
  var muted = true;
  var audioCtx = null;
  var hum = null;

  function reset() {
    state = {
      node: "open",
      path: [],
      risk: "open",
      trust: "thin",
      clock: "tonight",
      listOpen: false,
      review: "open",
      shared: "unknown",
      starter: "unknown",
      morning: "none"
    };
  }

  function snapshot() {
    return {
      risk: state.risk,
      trust: state.trust,
      clock: state.clock,
      review: state.review,
      shared: state.shared,
      starter: state.starter,
      morning: state.morning
    };
  }

  function applyEffect(tag) {
    var effect = effects[tag] || {};
    if (effect.risk) state.risk = effect.risk;
    if (effect.trust) state.trust = effect.trust;
    if (effect.clock) state.clock = effect.clock;
    if (effect.listOpen) state.listOpen = true;
    if (effect.review) state.review = effect.review;
    if (effect.shared) state.shared = effect.shared;
    if (effect.starter) state.starter = effect.starter;
    if (effect.morning) state.morning = effect.morning;
    return effect;
  }

  function paintMeters() {
    document.getElementById("m-risk").textContent = state.risk;
    document.getElementById("m-trust").textContent = state.trust;
    document.getElementById("m-clock").textContent = state.clock;
    paintRoster();
  }

  function rosterItems() {
    return [
      { label: "Review", value: state.review, tone: state.review === "marked complete" && state.shared !== "removed" && state.shared !== "turned off" ? "hot" : "" },
      { label: "Shared login", value: state.listOpen || state.shared !== "unknown" ? state.shared : "not opened yet", tone: state.shared === "left on" || state.shared === "on the list" || state.shared === "must come off" ? "hot" : (state.shared === "removed" || state.shared === "turned off" ? "ok" : "") },
      { label: "New starter", value: state.listOpen || state.starter !== "unknown" ? state.starter : "not opened yet", tone: state.starter === "named invite sent" ? "ok" : "" },
      { label: "Morning note", value: state.morning, tone: state.morning === "none" || state.morning === "no trail" || state.morning === "kept in private notes" ? "hot" : (state.morning !== "none" ? "ok" : "") }
    ];
  }

  function paintRoster() {
    var list = document.getElementById("roster-list");
    list.innerHTML = rosterItems().map(function (item) {
      return '<li class="' + item.tone + '"><span>' + item.label + "</span>" + item.value + "</li>";
    }).join("");
  }

  function showNode(id) {
    state.node = id;
    if (endings[id]) return showEnding(id);
    var node = nodes[id];
    var person = people[node.who];
    document.getElementById("portrait").src = person.img;
    document.getElementById("portrait").alt = person.name;
    document.getElementById("speaker-name").textContent = person.name;
    document.getElementById("speaker-role").textContent = person.role;
    document.getElementById("speech").textContent = node.line;
    document.getElementById("beat-label").textContent = "Moment " + (state.path.length + 1);
    var box = document.getElementById("choices");
    box.innerHTML = "";
    box.hidden = false;
    document.getElementById("consequence").hidden = true;
    var choices = (!state.listOpen && node.choicesBlind) ? node.choicesBlind : node.choices;
    choices.forEach(function (choice) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.textContent = choice.say;
      btn.addEventListener("click", function () { pick(choice); });
      box.appendChild(btn);
    });
    paintMeters();
  }

  function pick(choice) {
    var node = nodes[state.node];
    var person = people[node.who];
    var before = snapshot();
    var effect = applyEffect(choice.tag);
    var note = effect.note || "The call moves.";
    state.path.push({
      who: person.name,
      img: person.img,
      heard: node.line,
      say: choice.say,
      react: effect.react || "",
      note: note,
      next: choice.next,
      before: before,
      after: snapshot()
    });
    paintMeters();
    if (effect.react) document.getElementById("speech").textContent = effect.react;
    document.getElementById("choices").hidden = true;
    var cons = document.getElementById("consequence");
    cons.hidden = false;
    document.getElementById("cons-react").textContent = effect.react ? person.name + ": “" + effect.react + "”" : "";
    document.getElementById("cons-text").textContent = note;
    document.getElementById("cons-meters").textContent =
      "Clock " + state.clock + " · Risk " + state.risk + " · Trust " + state.trust;
    cons.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    document.getElementById("continue").focus();
    tick();
  }

  function showEnding(id) {
    var end = endings[id];
    state.risk = end.risk;
    state.trust = end.trust;
    state.clock = end.clock;
    document.getElementById("play").hidden = true;
    document.getElementById("ending").hidden = false;
    document.getElementById("end-kicker").textContent = end.kicker;
    document.getElementById("end-title").textContent = end.title;
    document.getElementById("end-lede").textContent = end.lede;
    document.getElementById("to-debrief").focus();
  }

  function meterLine(before, after) {
    return "Clock " + before.clock + " → " + after.clock +
      " · Risk " + before.risk + " → " + after.risk +
      " · Trust " + before.trust + " → " + after.trust;
  }

  function showDebrief() {
    document.getElementById("ending").hidden = true;
    document.getElementById("debrief").hidden = false;
    var last = state.path[state.path.length - 1];
    var end = endings[last.next];
    document.getElementById("debrief-lede").textContent = end.title + " " + end.lede;
    var path = document.getElementById("path");
    path.innerHTML = "";
    state.path.forEach(function (step, i) {
      var li = document.createElement("li");
      li.className = "beat";
      li.innerHTML =
        '<img src="' + step.img + '" alt="">' +
        "<div><strong>Moment " + (i + 1) + " · " + step.who + "</strong>" +
        "<span>" + step.heard + "</span>" +
        "<em>You said: " + step.say + "</em>" +
        (step.react ? "<p>" + step.who + " answered: " + step.react + "</p>" : "") +
        "<p>" + step.note + "</p>" +
        '<p class="beat-meters">' + meterLine(step.before, step.after) + "</p></div>";
      path.appendChild(li);
    });
    document.getElementById("debrief-meters").textContent =
      "Launch clock: " + state.clock + " · Access risk: " + state.risk + " · Customer trust: " + state.trust;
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
  function tick() {
    if (muted || !audioCtx) return;
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.frequency.value = 420;
    gain.gain.value = 0.03;
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.05);
  }

  document.getElementById("start").addEventListener("click", function () {
    reset();
    document.getElementById("intro").hidden = true;
    document.getElementById("debrief").hidden = true;
    document.getElementById("ending").hidden = true;
    document.getElementById("play").hidden = false;
    startAudio();
    showNode("open");
  });
  document.getElementById("continue").addEventListener("click", function () {
    var last = state.path[state.path.length - 1];
    showNode(last.next);
  });
  document.getElementById("to-debrief").addEventListener("click", showDebrief);
  document.getElementById("replay").addEventListener("click", function () {
    reset();
    document.getElementById("debrief").hidden = true;
    document.getElementById("play").hidden = false;
    showNode("open");
  });
  document.getElementById("mute").addEventListener("click", function () {
    muted = !muted;
    this.setAttribute("aria-pressed", muted ? "true" : "false");
    this.textContent = muted ? "Sound off" : "Sound on";
    if (muted) stopAudio();
    else startAudio();
  });
  function openAbout() { document.getElementById("about").showModal(); }
  document.getElementById("open-about").addEventListener("click", openAbout);
  document.getElementById("open-about-2").addEventListener("click", openAbout);
  reset();
})();

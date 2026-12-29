(function () {
  var brief = document.getElementById("brief");
  var play = document.getElementById("play");
  var debrief = document.getElementById("debrief");
  var speech = document.getElementById("speech");
  var speaker = document.getElementById("speaker");
  var choicesEl = document.getElementById("choices");
  var feedback = document.getElementById("feedback");
  var fbText = document.getElementById("fb-text");
  var fbKicker = document.getElementById("fb-kicker");
  var beatLabel = document.getElementById("beat-label");
  var guard = document.getElementById("svg-guard");

  var state;
  function reset() {
    state = {
      beat: 0,
      trust: 2,
      risk: 2,
      stopped: false,
      hurt: false,
      blamed: false,
      documented: false,
      restarted: false,
      path: []
    };
  }

  function meterWord(n, kind) {
    if (kind === "trust") return n >= 3 ? "high" : n <= 1 ? "thin" : "steady";
    return n >= 3 ? "high" : n <= 1 ? "held" : "open";
  }
  function paintMeters() {
    document.getElementById("m-trust").textContent = meterWord(state.trust, "trust");
    document.getElementById("m-risk").textContent = meterWord(state.risk, "risk");
    guard.classList.toggle("open", !state.stopped);
  }

  var beats = [
    {
      speaker: "Radio · Press 3",
      text: "Lead, the guard on Press 3 keeps tripping the cycle. We're 40 parts behind. Can we run it open until break?",
      choices: [
        {
          label: "Keep running. I'll look after break.",
          hint: "The lot stays first",
          apply: function () {
            state.stopped = false;
            state.risk = 3;
            state.trust = 1;
            state.hurt = true;
            return "The press stays live with the guard open. Two minutes later the operator's glove catches. Nobody is crushed, but the hand is cut and the line is now an incident, not a delay.";
          }
        },
        {
          label: "Stop the press. Is anyone hurt? Stay at the machine.",
          hint: "Hold the work, check people first",
          apply: function () {
            state.stopped = true;
            state.risk = 1;
            state.trust = 3;
            return "The cycle stops. The operator is annoyed and unhurt. You bought the only thing that matters: a quiet machine and a person who can still talk.";
          }
        },
        {
          label: "Put the guard back and finish the lot. We'll talk after.",
          hint: "Fix the symptom, skip the cause",
          apply: function () {
            state.stopped = true;
            state.risk = 2;
            state.trust = 2;
            return "The guard goes back on, so the immediate reach-in risk drops. You still do not know why it was opened, or whether the interlock was bypassed.";
          }
        }
      ]
    },
    {
      speaker: "Bay C · at the press",
      text: function () {
        if (state.hurt) return "The operator is at the first-aid kit, angry and shaken. A coworker says, \"We told them the guard was a pain. Nobody listens until someone bleeds.\"";
        if (state.stopped && state.risk === 1) return "The press is quiet. The guard is hanging open. The operator says, \"If we stop every time this thing sticks, we never make rate.\"";
        return "The guard is latched again. The operator wants to hit start. The interlock light is dark, which is not how a healthy guard should look.";
      },
      choices: [
        {
          label: "Get first aid moving, then keep people clear of the press.",
          hint: "Care first if someone is hurt",
          when: function () { return state.hurt; },
          apply: function () {
            state.risk = Math.max(1, state.risk - 1);
            state.trust += 1;
            return "The cut gets proper care. You keep the bay clear. The machine stays down until someone who owns maintenance looks at the guard and the interlock.";
          }
        },
        {
          label: "Ask what the guard was doing, and who opened it.",
          hint: "Facts before blame",
          when: function () { return !state.hurt; },
          apply: function () {
            state.trust += 1;
            return "You learn the latch has been sticky for a week, and night shift started lifting the guard to clear jams. That is a process problem, not a one-person mood.";
          }
        },
        {
          label: "Tell the crew this is on them. Rate is not an excuse.",
          hint: "Lead with blame",
          apply: function () {
            state.blamed = true;
            state.trust = 1;
            return "The bay goes quiet. People stop offering details. You may be right about the rule and still lose the facts you need to keep the next shift safe.";
          }
        },
        {
          label: "Start it back up. The guard is on now.",
          hint: "Treat the latch as the whole fix",
          when: function () { return !state.hurt && state.risk !== 1; },
          apply: function () {
            state.restarted = true;
            state.stopped = false;
            state.risk = 3;
            return "The press runs. The dark interlock light was the warning. Mid-lot the guard lifts again on a jam, because nothing about the sticky latch or the bypass habit changed.";
          }
        }
      ]
    },
    {
      speaker: "You · shift lead",
      text: function () {
        if (state.restarted) return "The press is running again and the crew is watching you. The sticky latch is still sticky. What do you do with the rest of the shift?";
        if (state.hurt) return "First aid has the operator. Maintenance is on the way. The rest of the crew is waiting to see whether this becomes a lecture or a fix.";
        return "You have a stopped press, a sticky latch, and a crew that has been lifting the guard to clear jams. What happens next?";
      },
      choices: [
        {
          label: "Lock the press out, tag the guard, and call maintenance.",
          hint: "Control the energy, then repair",
          apply: function () {
            state.stopped = true;
            state.restarted = false;
            state.risk = 1;
            state.documented = true;
            return "The press is locked and tagged. Maintenance owns the latch and the interlock. Production is late, and nobody else reaches into a live machine tonight.";
          }
        },
        {
          label: "Coach the jam-clearing method, then keep a watch on the guard.",
          hint: "Teach the safer clear, leave the fault",
          apply: function () {
            state.trust += 1;
            state.risk = Math.max(2, state.risk);
            return "The coaching helps. People still have a sticky guard and a weak interlock. A watch is not a control. The next jam will test whoever is standing there.";
          }
        },
        {
          label: "Write the operator up and move them off the press.",
          hint: "Make an example first",
          apply: function () {
            state.blamed = true;
            state.trust = 1;
            return "The operator leaves the bay. The sticky latch stays. The rest of the crew learns that reporting a guard problem can cost you the machine you run.";
          }
        }
      ]
    },
    {
      speaker: "End of bay · before you leave",
      text: "Days shift will inherit whatever you leave behind. What do you put on the record?",
      choices: [
        {
          label: "Log the hold, the latch, the jam habit, and who owns the repair.",
          hint: "A record the next lead can use",
          apply: function () {
            state.documented = true;
            state.trust += 1;
            return "The log names the machine, the fault, the work hold, and the owner. Day shift does not have to reconstruct the night from hallway talk.";
          }
        },
        {
          label: "Tell the incoming lead in person. The board can wait.",
          hint: "A conversation with no trail",
          apply: function () {
            return "The handoff helps if that lead is standing there. If they get pulled to another bay, the sticky guard becomes someone else's surprise.";
          }
        },
        {
          label: "Keep it quiet. Maintenance already knows, and rate is the story.",
          hint: "Protect the numbers",
          apply: function () {
            state.documented = false;
            state.trust = Math.min(state.trust, 1);
            return "The numbers look cleaner than the night was. The next crew meets the same guard with none of the context.";
          }
        }
      ]
    }
  ];

  function showBeat() {
    var beat = beats[state.beat];
    beatLabel.textContent = "Beat " + (state.beat + 1) + " of " + beats.length;
    speaker.textContent = beat.speaker;
    speech.textContent = typeof beat.text === "function" ? beat.text() : beat.text;
    choicesEl.innerHTML = "";
    feedback.hidden = true;
    choicesEl.hidden = false;
    beat.choices.forEach(function (choice) {
      if (choice.when && !choice.when()) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.innerHTML = "<small>" + choice.hint + "</small>" + choice.label;
      btn.addEventListener("click", function () { pick(choice); });
      choicesEl.appendChild(btn);
    });
    paintMeters();
    var first = choicesEl.querySelector("button");
    if (first) first.focus();
  }

  function pick(choice) {
    var note = choice.apply();
    state.path.push({ choice: choice.label, note: note });
    choicesEl.hidden = true;
    feedback.hidden = false;
    fbKicker.textContent = "What that did";
    fbText.textContent = note;
    paintMeters();
    document.getElementById("continue").focus();
  }

  function finish() {
    play.hidden = true;
    debrief.hidden = false;
    var title = document.getElementById("debrief-title");
    var lede = document.getElementById("debrief-lede");
    if (state.hurt && !state.documented) {
      title.textContent = "Someone got hurt, and the night stayed fuzzy.";
      lede.textContent = "The cut made the cost obvious. Without a hold and a record, the same guard can greet the next crew.";
    } else if (state.stopped && state.documented && !state.blamed && state.risk <= 1) {
      title.textContent = "The line stopped. The crew still has a lead.";
      lede.textContent = "You treated the open guard as a stop-work call, chased the cause, and left a record. Rate can recover. A hand cannot.";
    } else if (state.restarted || state.risk >= 3) {
      title.textContent = "The lot moved. The risk stayed on the machine.";
      lede.textContent = "Putting a guard back, or starting up to save the count, does not fix a sticky latch or a bypass habit.";
    } else {
      title.textContent = "Some of the night held. Some of it leaked.";
      lede.textContent = "Stop-work is a chain: quiet the machine, care for people, find the cause, lock it out, and write it down.";
    }
    var path = document.getElementById("path");
    path.innerHTML = "";
    state.path.forEach(function (step) {
      var li = document.createElement("li");
      li.innerHTML = "<strong>" + step.choice + "</strong> " + step.note;
      path.appendChild(li);
    });
    title.setAttribute("tabindex", "-1");
    title.focus();
  }

  document.getElementById("start").addEventListener("click", function () {
    reset();
    brief.hidden = true;
    debrief.hidden = true;
    play.hidden = false;
    showBeat();
  });
  document.getElementById("continue").addEventListener("click", function () {
    if (state.beat < beats.length - 1) {
      state.beat += 1;
      showBeat();
    } else {
      finish();
    }
  });
  document.getElementById("replay").addEventListener("click", function () {
    reset();
    debrief.hidden = true;
    play.hidden = false;
    showBeat();
  });
  reset();
})();

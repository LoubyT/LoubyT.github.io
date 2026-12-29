(function () {
  var people = {
    mara: { name: "Mara Okonkwo", role: "Customer operations · Northline Health", img: "art/mara.webp" },
    eli: { name: "Eli Voss", role: "VP, customer operations · Northline Health", img: "art/eli.webp" },
    jules: { name: "Jules Park", role: "Onboarding manager · Lumen Desk", img: "art/jules.webp" }
  };

  var scenes = {
    dusk: "art/office.webp",
    night: "art/office-night.webp",
    dawn: "art/office-dawn.webp"
  };

  var display = {
    launch: {
      holds: "Clinic still set for 7:00 a.m.",
      "in-question": "7:00 a.m. is now in question",
      kept: "Clinic still opens at 7:00 a.m.",
      moved: "The 7:00 a.m. opening has moved",
      "held-with-plan": "7:00 a.m. holds, with a written plan",
      "held-after-reverse": "7:00 a.m. holds, after a reversed yes",
      "held-scrambled": "7:00 a.m. holds, with access still scrambled"
    },
    risk: {
      unknown: "Two accounts have never signed in",
      named: "The two unsigned accounts are now named",
      "shared-login": "A shared login is still in play",
      "accounts-off": "Both unsigned accounts are turned off",
      high: "The morning still carries an open access risk",
      held: "The access risk is contained"
    },
    trust: {
      waiting: "Mara is waiting for an answer",
      cooperative: "Mara is cooperating with the date",
      strained: "The customer is uneasy",
      steady: "The customer has a plan they can use",
      thin: "The customer heard a refusal, not a reason",
      bruised: "Trust is bruised after a reversed yes"
    },
    review: {
      open: "Still open",
      "marked-complete": "Marked complete",
      "held-open": "Held open on purpose",
      "open-moved": "Still open, and the date has moved"
    },
    shared: {
      unknown: "Not identified yet",
      identified: "Still active",
      "must-come-off": "nightdesk has to come off tonight",
      "still-up": "Leaving nightdesk up is still on the table",
      "coming-off-late": "nightdesk is coming off late",
      "left-on": "nightdesk is still active",
      removed: "nightdesk has been removed",
      "turned-off": "nightdesk has been turned off",
      "overnight-asking": "The overnight desk is asking about the shared login"
    },
    starter: {
      unknown: "Not named yet",
      "starts-630": "No account yet",
      "waiting-invite": "Priya Shah is waiting on a named invite",
      "invite-pending": "Priya Shah’s named invite is still pending",
      "invite-sent": "Priya Shah has a named invite",
      "turned-off": "Priya Shah’s account was turned off",
      "still-dark": "The second unsigned account is still unnamed"
    },
    morning: {
      none: "Nothing written yet",
      "exception-mentioned": "A vague warning was mentioned",
      "no-trail": "No trail for the next shift",
      "exception-written": "The exception was written down",
      "night-desk-note": "Night desk has a named-login note",
      "morning-lead-told": "The morning lead has been told",
      "open-items-sent": "Open items were sent in writing",
      "private-notes": "Open items stayed in private notes"
    }
  };

  function say(map, key) {
    return (map && map[key]) || key || "";
  }

  function lineFor(node) {
    return typeof node.line === "function" ? node.line(state) : node.line;
  }

  function choicesFor(node) {
    var list = typeof node.choices === "function" ? node.choices(state) : node.choices;
    return list || [];
  }

  function clockFor(node) {
    return typeof node.clock === "function" ? node.clock(state) : node.clock;
  }

  var nodes = {
    open: {
      who: "mara",
      scene: "dusk",
      clock: "9:42 p.m.",
      beat: "Opening",
      call: "Live · Northline Health",
      line: "We're live at 7. I already told the floor. Two contractor accounts never signed in, so your access review is still open. Can you mark it complete? We launched with your team in March, and the clinic still opened.",
      choices: [
        { say: "March opened on time, so I'll keep 7 and stay with those two accounts through the first clinic.", next: "skip-thanks", tag: "skip" },
        { say: "I still haven't seen who has signed in. I'll open that list with you before I decide whether we keep 7.", next: "review", tag: "review" },
        { say: "If those two accounts are still unsigned, I'll bring Eli in tonight so 7 is not a surprise.", next: "hold", tag: "hold-blind" },
        { say: "I'll take a minute with Jules before I answer, then come back to you with a decision on 7.", next: "manager", tag: "jules" }
      ]
    },
    manager: {
      who: "jules",
      scene: "dusk",
      clock: "9:47 p.m.",
      beat: "A minute with Jules",
      call: "Side line · Lumen Desk",
      line: "Eli will push, and Mara will too. If you have not opened the list, you do not have a decision yet. If you want a second voice later, bring me the facts, not the feeling.",
      choices: [
        { say: "I'll go back to Mara and open the list with her.", next: "review", tag: "back" },
        { say: "I'll tell Eli the date is in question until the list is clean.", next: "hold", tag: "hold-blind", reactWho: "jules", react: "Then bring him a reason. If you have not opened the list, you still do not have a decision." },
        { say: "They launched with us in March. I'll keep 7 and flag the two accounts for morning.", next: "skip-thanks", tag: "skip", reactWho: "jules", react: "Then you are keeping 7 on a review you have not seen." },
        { say: "Stay close. I'll open the list, then I want your read before I talk to Eli.", next: "review", tag: "jules-stay" }
      ]
    },
    review: {
      who: "mara",
      scene: "dusk",
      clock: function (s) {
        if (s.eliIn) return "10:16 p.m.";
        if (s.julesAsked) return "9:58 p.m.";
        return "9:55 p.m.";
      },
      beat: "The access list",
      call: "Live · Northline Health",
      line: function (s) {
        var lead = "Here is the list.";
        if (s.eliIn) lead = "Eli is waiting on you. Here is the list.";
        else if (s.julesStay) lead = "Jules asked to see this too. Here is the list.";
        else if (s.julesAsked) lead = "You stepped away to talk to Jules. Here is the list.";
        return lead + " Named clinic users have signed in. The two unsigned accounts are nightdesk, a shared login the overnight desk has been using, and Priya Shah, who starts at 6:30 a.m. If you take nightdesk away, the night desk cannot open the intake board.";
      },
      choices: function (s) {
        var list = [
          { say: "The shared login comes off tonight. Priya waits for a named invite. If the night desk cannot open, we talk about the date.", next: "shared-pressure", tag: "shared" },
          { say: "If the night desk needs that shared login to open, leave it until noon and split it after the first clinic.", next: "shared-left-ask", tag: "leave-ask" },
          { say: "Turn both unsigned accounts off now. Named users who already signed in can still open the clinic.", next: "disable", tag: "disable" },
          { say: "Eli should see this list before anyone promises 7. I'll bring him in with the two open accounts.", next: "hold", tag: "hold-open" }
        ];
        if (s.julesStay) {
          list[3] = { say: "I want Jules on this before I take it to Eli. The night desk still needs a way in.", next: "jules-list", tag: "jules-list" };
        }
        return list;
      }
    },
    "jules-list": {
      who: "jules",
      scene: "night",
      clock: "10:04 p.m.",
      beat: "Jules reads the list",
      call: "Side line · Lumen Desk",
      line: "Good. Now you have a list. The shared account is the real problem, not the missing signatures. Priya needs a named invite. Eli can live with a short delay. He cannot live with a surprise. What are you going to tell Mara?",
      choices: [
        { say: "The shared account comes off. I'll write the night desk a named-login note and send Priya an invite tonight.", next: "shared-pressure", tag: "shared" },
        { say: "The night desk still needs that login. I'll leave it until noon and watch the log.", next: "shared-left-ask", tag: "leave-ask" },
        { say: "I'll take the list to Eli and let him hear the open accounts from me.", next: "hold", tag: "hold-open", reactWho: "jules", react: "Then take him the list. He will want the open accounts, not a surprise." }
      ]
    },
    hold: {
      who: "eli",
      scene: "night",
      clock: function (s) {
        if (s.listOpen && s.eliIn) return "10:20 p.m.";
        return s.listOpen ? "10:12 p.m." : "10:06 p.m.";
      },
      beat: "Eli joins",
      call: "Live · Eli Voss joined",
      line: function (s) {
        if (!s.listOpen) {
          if (s.broughtEli) {
            return "You asked for me before you opened the list. I have clinic staff scheduled at 7. What do you actually know?";
          }
          return "Mara says you will not mark the review complete. I need a reason I can take upstairs, not a speech about process.";
        }
        return "Mara says you opened the list. Named users, a shared login, a starter at 6:30. If you move this launch, I need a plan I can forward, not a standard I already know.";
      },
      choices: function (s) {
        if (!s.listOpen) {
          return [
            { say: "I have not opened the list yet. Give me that list, then I can tell you what named users can still do at 7.", next: "review", tag: "review" },
            { say: "The review is not finished. I cannot give you 7 until those accounts are known.", next: "eli-hard", tag: "hard" },
            { say: "If 7 has to hold, I can keep the review moving and put the two accounts on a morning follow-up.", next: "skip-thanks", tag: "fold" }
          ];
        }
        return [
          { say: "Named users can open. I'll take the shared login off, send Priya an invite, and give you the open items.", next: "eli-plan", tag: "plan" },
          { say: "The review is not finished yet. I cannot give you 7 until those two accounts are known.", next: "eli-hard", tag: "hard" },
          { say: "If 7 has to hold, I can mark the review complete and follow up on both accounts in the morning.", next: "skip-thanks", tag: "fold" }
        ];
      }
    },
    "skip-thanks": {
      who: "mara",
      scene: "night",
      clock: function (s) {
        return (s.eliIn || s.listOpen) ? "10:24 p.m." : "10:10 p.m.";
      },
      beat: "A yes for the floor",
      call: "Live · Northline Health",
      line: function (s) {
        if (s.folded) {
          return "Eli already told me we're clear. I'll leave the floor on 7. If those contractors show up tomorrow, we will sort it after the first clinic.";
        }
        return "I'll leave the floor on 7. If those contractors show up tomorrow, we will sort it after the first clinic.";
      },
      choices: [
        { say: "Before you close it, I want the overnight lead to know those two accounts still need a look.", next: "night-ping", tag: "note-early" },
        { say: "Sounds good. Close it on your side. We can talk after the first clinic.", next: "night-ping", tag: "quiet-early" }
      ]
    },
    "night-ping": {
      who: "mara",
      scene: "night",
      clock: function (s) {
        return (s.eliIn || s.listOpen) ? "10:32 p.m." : "10:21 p.m.";
      },
      beat: "The overnight desk asks",
      call: "Live · Northline Health",
      line: function (s) {
        if (s.listOpen) {
          return "The overnight lead just asked if the shared account nightdesk stays up. They open the intake board with it at 5:40 a.m. What do I tell them?";
        }
        return "The overnight lead just asked if the shared login stays up. They open the intake board with it at 5:40 a.m. I never showed you the list, so I need to say this plainly: one unsigned account is that shared login, nightdesk, and the other is Priya Shah, who starts at 6:30. What do I tell them?";
      },
      choices: function (s) {
        var list = [
          { say: "Leave the shared login up. I'll watch the log myself until noon.", next: "end-shared-left", tag: "watch" },
          { say: "Tell them named logins only. I'll write the night desk a note and send Priya a named invite.", next: "late-recovery", tag: "recover" },
          { say: "I'll leave a short note in the launch channel so the morning shift knows those two accounts still need a look.", next: "end-skip-noted", tag: "note" }
        ];
        if (s.quietClose) {
          list.push({ say: "Don't add a note. The review is already marked complete, and a late warning will only worry the floor.", next: "end-skip-quiet", tag: "quiet" });
        } else {
          list.push({ say: "The note is enough. Close the review. We can talk after the first clinic.", next: "end-skip-noted", tag: "note-close" });
        }
        return list;
      }
    },
    "late-recovery": {
      who: "mara",
      scene: "night",
      clock: "10:38 p.m.",
      beat: "Unsaying the yes",
      call: "Live · Northline Health",
      line: "You already told me we were clear. Now you want the shared login off and a note for the night desk. I can do that, but I have to take back what I already told Eli.",
      choices: [
        { say: "Tell Eli I reversed it. I'll send the night-desk note and Priya's invite tonight.", next: "end-late-recovery", tag: "recover-close" },
        { say: "Don't bother Eli. Leave the shared login up, and we'll deal with it in the morning.", next: "end-shared-left", tag: "watch" }
      ]
    },
    "shared-pressure": {
      who: "mara",
      scene: "night",
      clock: function (s) {
        return s.eliIn ? "10:24 p.m." : "10:16 p.m.";
      },
      beat: "The night desk needs a way in",
      call: "Live · Northline Health",
      line: "The night desk is going to hate losing that shared login. Give me something I can tell them before 6. And Priya is standing in a lobby at 6:30 if nobody sends her a real account.",
      choices: [
        { say: "I'll write the night desk a named-login note, send Priya an invite tonight, and keep 7 if those users can work.", next: "eli-handoff", tag: "noteclose" },
        { say: "Take the shared login off. If the night desk cannot work, that is a reason to move the launch.", next: "move-confirm", tag: "move" },
        { say: "Leave the shared login until noon. I'll watch the audit log and we can split it after the rush.", next: "end-shared-left", tag: "watch" }
      ]
    },
    "shared-left-ask": {
      who: "mara",
      scene: "night",
      clock: function (s) {
        return s.eliIn ? "10:22 p.m." : "10:14 p.m.";
      },
      beat: "Mara asks if the review is finished",
      call: "Live · Northline Health",
      line: "If the shared login stays, the night desk can open. Priya still has no account. Are you marking the review complete, or are you leaving me a hole with a nicer name?",
      choices: [
        { say: "Leave the shared login until noon. I'll watch the log. Mark the review complete so the floor can stand down.", next: "end-shared-left", tag: "leave" },
        { say: "Don't mark it complete. I'll write the morning lead that the shared login is still alive, and Priya still needs a named invite.", next: "end-skip-noted", tag: "note" },
        { say: "You're right. The shared login comes off tonight, and Priya gets a named invite. If the night desk cannot open, we talk about the date.", next: "shared-pressure", tag: "shared" }
      ]
    },
    disable: {
      who: "mara",
      scene: "night",
      clock: function (s) {
        return s.eliIn ? "10:22 p.m." : "10:11 p.m.";
      },
      beat: "Both accounts go dark",
      call: "Live · Northline Health",
      line: "Both contractor accounts are off. Priya cannot get in at 6:30. The night desk just lost the shared login. Was that the plan?",
      choices: [
        { say: "Yes. An unsigned account should not stay open. I'll send Priya a named invite tonight and tell the morning lead.", next: "eli-handoff", tag: "invite" },
        { say: "Turn the shared login back on until Priya arrives. We can clean it up after the first clinic.", next: "end-shared-left", tag: "reopen" },
        { say: "Leave both off. The morning lead can sort access after the clinic opens.", next: "end-starter-locked", tag: "lockout" }
      ]
    },
    "eli-handoff": {
      who: "eli",
      scene: "night",
      clock: "10:40 p.m.",
      beat: "Eli wants it in writing",
      call: "Live · Eli Voss joined",
      line: function (s) {
        if (s.starter === "invite-pending" || s.starter === "invite-sent") {
          return "Mara says named users can open, the shared login is coming off, and Priya is getting a real account. I can live with that if I have the open items in writing before midnight. I cannot live with a surprise at 7.";
        }
        return "Mara says named users can open and the shared login is coming off. I can live with a short delay on the contractors. I cannot live with a surprise at 7.";
      },
      choices: [
        { say: "You'll have the open items before midnight: shared login off, Priya's named invite, night-desk note, morning lead copied.", next: "end-clean", tag: "close" },
        { say: "I'll mark the review complete so your staff can stand down. I'll keep the remaining items in my notes and close them after the first clinic.", next: "end-green", tag: "green" }
      ]
    },
    "eli-plan": {
      who: "eli",
      scene: "night",
      clock: function (s) {
        return s.eliIn && s.listOpen ? "10:26 p.m." : "10:18 p.m.";
      },
      beat: "A plan Eli can forward",
      call: "Live · Eli Voss joined",
      line: "If named users can open the clinic, I can live with a short delay on the contractors. I cannot live with a surprise at 7. What happens to the night desk if that shared login comes off?",
      choices: [
        { say: "Named users stay live. The shared login comes off. Priya gets a named invite. The night desk gets a one-page note, and you have the open items before midnight.", next: "end-clean", tag: "close" },
        { say: "I'll mark the review complete so your staff can stand down. I'll keep the remaining items in my notes and close them after the first clinic.", next: "end-green", tag: "green" },
        { say: "If the night desk cannot open without that shared login, the launch moves. I'll send you the reason in writing.", next: "move-confirm", tag: "move" }
      ]
    },
    "eli-hard": {
      who: "eli",
      scene: "night",
      clock: function (s) {
        return s.listOpen ? "10:26 p.m." : "10:14 p.m.";
      },
      beat: "A colder room",
      call: "Live · Eli Voss joined",
      line: "That tone is going to make this harder than it needs to be. Are you moving the launch, or are you giving me a plan?",
      choices: function (s) {
        if (!s.listOpen) {
          return [
            { say: "You're right. Give me the access list, then I can give you a plan the clinic can actually run.", next: "review", tag: "review" },
            { say: "The launch moves. I'll send the reason in writing.", next: "end-moved-cold", tag: "cold" }
          ];
        }
        return [
          { say: "You're right. Named users stay live, the shared login comes off, Priya gets a named invite, and I send the open items before midnight.", next: "end-clean", tag: "repair" },
          { say: "The launch moves. I'll send the reason in writing.", next: "end-moved-cold", tag: "cold" }
        ];
      }
    },
    "move-confirm": {
      who: "eli",
      scene: "night",
      clock: "10:32 p.m.",
      beat: "A paragraph Eli can forward",
      call: "Live · Eli Voss joined",
      line: "Mara says the date is moving. If you move 7, I need the reason in one paragraph I can forward to the clinic director. I do not need a speech about process.",
      choices: [
        { say: "The shared login is the only way the night desk can open. Named users are ready. We move 7 until that login is split and Priya has a named account.", next: "end-moved", tag: "move-plan" },
        { say: "The launch moves. The review is not finished. I'll send the reason in writing.", next: "end-moved-cold", tag: "cold" }
      ]
    }
  };

  var endings = {
    "end-clean": {
      title: "The launch held, and we finally knew who could sign in.",
      kicker: "Ending · clean hold",
      clock: "5:40 a.m.",
      scene: "dawn",
      lede: "Named users can still open the clinic. The shared login is gone. Priya has a named invite. Eli has the open items in writing.",
      morning: "At 5:40 a.m. the night desk signs in with named accounts. Priya's invite is waiting. At 7:00 the clinic can open, and the morning lead does not have to guess who did what.",
      launch: "held-with-plan",
      risk: "held",
      trust: "steady",
      protected: "The access standard, the night desk's way in, and Eli's need for no surprise.",
      traded: "A fast yes, and a few hours of Mara's evening.",
      coach: "You slowed the call long enough to learn that one unsigned account was a shared login and the other was a person. Then you gave people a way to work and wrote the handoff. That is the job."
    },
    "end-moved": {
      title: "The launch moved, with a plan attached.",
      kicker: "Ending · launch moved",
      clock: "5:40 a.m.",
      scene: "dawn",
      lede: "You refused to keep a shared login alive for the morning rush. The customer is unhappy tonight and safer at 7.",
      morning: "The clinic stays dark. Staff have Eli's forwarded paragraph: the shared login has to be split, and Priya needs a named account, before anyone opens the floor.",
      launch: "moved",
      risk: "held",
      trust: "strained",
      protected: "The audit trail, and a morning that does not depend on a shared password.",
      traded: "The 7:00 a.m. opening, and some of Mara's trust.",
      coach: "Moving the date can be the right call when the night desk cannot work without a shared login. The relationship holds better when Eli gets a reason he can forward."
    },
    "end-moved-cold": {
      title: "The launch moved. The relationship took the hit.",
      kicker: "Ending · cold hold",
      clock: "5:40 a.m.",
      scene: "dawn",
      lede: "The standard held. The conversation did not. A VP who only heard a refusal will remember the tone longer than the open accounts.",
      morning: "The clinic stays dark. Eli forwards one line: the vendor moved the launch. The open accounts are still unexplained upstairs.",
      launch: "moved",
      risk: "held",
      trust: "thin",
      protected: "The access standard.",
      traded: "Eli's ability to defend the delay, and Mara's willingness to call you first next time.",
      coach: "A hard no can protect the review and still fail the customer. Eli asked for a reason he could take upstairs. A plan is not a softer standard. It is how the standard survives contact with a VP."
    },
    "end-skip-noted": {
      title: "The launch stayed on the clock. The hole stayed in the notes.",
      kicker: "Ending · noted skip",
      clock: "6:30 a.m.",
      scene: "dawn",
      lede: "You marked the review complete and wrote the exception down. Tomorrow a shared login, or a starter with no account, can still walk in.",
      morning: "The clinic opens. Priya cannot sign in. The morning lead finds your note and has to improvise while the first patients are already in the waiting room.",
      launch: "kept",
      risk: "high",
      trust: "cooperative",
      protected: "The 7:00 a.m. opening, and a paper trail of the exception.",
      traded: "A finished review. The note records the hole. It does not close it.",
      coach: "Writing the exception down is better than silence. It is still a skip. The morning shift can see the risk and still cannot stop it."
    },
    "end-skip-quiet": {
      title: "The launch stayed on the clock. The morning shift inherited a rumor.",
      kicker: "Ending · quiet skip",
      clock: "6:30 a.m.",
      scene: "dawn",
      lede: "The review shows complete. The two contractor accounts are still unresolved, and nobody else has the story.",
      morning: "The review is green. Priya is in the lobby. The overnight desk used a shared login. The morning lead calls you because nobody else knows why.",
      launch: "kept",
      risk: "high",
      trust: "cooperative",
      protected: "The date, and a quiet close to a hard call.",
      traded: "The next person's ability to act. A complete checkbox is not a handoff.",
      coach: "The quiet skip feels like trust. It is a transfer of risk to whoever opens the clinic. The next shift needed the decision, the open accounts, and the owner."
    },
    "end-shared-left": {
      title: "The clinic can open. The shared login can too.",
      kicker: "Ending · shared login left",
      clock: "5:40 a.m.",
      scene: "dawn",
      lede: "You bought the morning by leaving a shared account alive. The audit trail will not say who did what.",
      morning: "Three people used the shared account nightdesk before 7. Intake opened. The log shows one account and no names. Priya is still waiting on a login that belongs to her.",
      launch: "kept",
      risk: "high",
      trust: "cooperative",
      protected: "The night desk's current habit, and the 7:00 a.m. opening.",
      traded: "Any chance of knowing who opened the intake board.",
      coach: "A shared login is tempting because it works. That is the risk. Watching the log yourself does not put names on the actions."
    },
    "end-green": {
      title: "The checklist turned green. The surprise still arrived.",
      kicker: "Ending · green check",
      clock: "6:40 a.m.",
      scene: "dawn",
      lede: "Eli's staff saw the check they asked for. The open items lived in your private notes.",
      morning: "The floor stood down on a green review. At 6:40 the night desk still needed the shared login, and Priya still had no account. The surprise Eli said he could not live with arrived anyway.",
      launch: "kept",
      risk: "high",
      trust: "cooperative",
      protected: "Eli's request for a clean status, for one evening.",
      traded: "The written handoff. Private notes do not travel to the morning shift.",
      coach: "A green check is what a VP can show upstairs. It is not the same as a finished review. If the open items stay in your notes, the customer inherits the surprise."
    },
    "end-starter-locked": {
      title: "The accounts went dark. The starter went dark with them.",
      kicker: "Ending · starter locked out",
      clock: "6:30 a.m.",
      scene: "dawn",
      lede: "You were thorough about turning accounts off. You were late about giving a person a way in.",
      morning: "Priya is in the lobby at 6:30 with no account. Named clinic users can work. The morning lead is building her a login while the first clinic is supposed to open.",
      launch: "held-scrambled",
      risk: "held",
      trust: "strained",
      protected: "The rule that an unsigned account should not stay open.",
      traded: "Priya's first morning, and the night desk's way in, with no replacement ready.",
      coach: "Disabling an unsigned account is only half the move. The other half is a named invite and a person who knows it is coming. Thorough is not the same as finished."
    },
    "end-late-recovery": {
      title: "You reversed a yes. The night still closed cleaner than it started.",
      kicker: "Ending · late recovery",
      clock: "5:40 a.m.",
      scene: "dawn",
      lede: "You had already marked the review clear. Then the overnight desk asked about the shared login, and you changed the call.",
      morning: "Eli is irritated that the yes did not last. The night desk got a named-login note at 10:40 p.m. Priya's invite is waiting. The clinic can open without a shared password.",
      launch: "held-after-reverse",
      risk: "held",
      trust: "bruised",
      protected: "The morning, once the shared login was named out loud.",
      traded: "The clean yes Mara had already taken to Eli.",
      coach: "A late recovery is better than a quiet skip. It still costs trust, because Mara had already told the floor you were clear. The earlier you open the list, the less you have to unsay."
    }
  };

  var effects = {
    skip: {
      launch: "kept", risk: "high", trust: "cooperative", review: "marked-complete",
      skipped: true, note: "Mara hears permission to keep 7. The review can be marked complete while two contractor accounts are still unsigned.",
      insight: "A past launch is not evidence that these two accounts are safe. You have not seen the list.",
      reactWho: "mara",
      react: "All right. I'll tell Eli we can keep 7."
    },
    review: {
      note: "The call slows down. Mara is about to open the list.",
      insight: "Two unsigned accounts are not the same problem. One is a shared login. One is a person who starts tomorrow.",
      reactWho: "mara",
      react: "I'll pull the list up."
    },
    "hold-blind": {
      trust: "strained", launch: "in-question", broughtEli: true, eliIn: true,
      note: "The date is no longer assumed. Eli is about to join, and you still have not opened the list.",
      insight: "Escalating without facts puts Eli in the call and leaves you with nothing he can forward.",
      reactWho: "mara",
      react: "Then I'm bringing Eli in. He will want a reason."
    },
    "hold-open": {
      trust: "strained", launch: "in-question", eliIn: true,
      note: "Eli is coming in with the list already open. He will want a plan, not a surprise.",
      insight: "Bringing Eli in after the list is open is a different conversation from bringing him in on a feeling.",
      reactWho: "mara",
      react: "Then I'm bringing Eli in. He will want the open accounts."
    },
    jules: {
      julesAsked: true,
      note: "You bought a minute. Jules will not make the call for you.",
      insight: "A manager can back a hold. They cannot open the list for you.",
      reactWho: "jules",
      react: "Don't hide behind me. Look at the list, then decide."
    },
    "jules-stay": {
      julesAsked: true, julesStay: true,
      note: "Jules will stay close. You still have to open the list yourself.",
      insight: "Asking for a second voice is useful only after the facts are on the table.",
      reactWho: "jules",
      react: "Then open the list. I'll stay off Mara's call until you have it."
    },
    back: {
      note: "You go back to the list instead of asking someone else to decide.",
      insight: "The next useful move is the access list, not another opinion.",
      reactWho: "jules",
      react: "Then go back to Mara. I'll stay off the call until you have the list."
    },
    "jules-list": {
      note: "Jules reads the same list you do. The shared login is now the decision.",
      insight: "A second voice helps once the facts are named. It does not replace the customer conversation.",
      reactWho: "jules",
      react: "Now you have a list. What are you going to tell Mara?"
    },
    "note-early": {
      quietClose: false, morning: "exception-mentioned",
      note: "You asked for a warning. The overnight desk is about to ask a more specific question.",
      insight: "A vague warning is not a handoff. The night desk still has to open the intake board.",
      reactWho: "mara",
      react: "I'll tell the overnight lead to keep an eye on those accounts."
    },
    "quiet-early": {
      quietClose: true, review: "marked-complete", morning: "no-trail",
      note: "The review can close without a trail. The night is not over.",
      insight: "Closing the call is not the same as closing the risk. Someone still has to open at 5:40 a.m.",
      reactWho: "mara",
      react: "Sounds good. I'll close it on my side too."
    },
    watch: {
      risk: "high", trust: "cooperative", launch: "kept", shared: "left-on", review: "marked-complete",
      note: "A shared login stays alive on your promise to watch it.",
      insight: "Watching a shared login does not put names on the actions.",
      reactWho: "mara",
      react: "If you're watching the log, I'll leave it."
    },
    recover: {
      skipped: true, shared: "coming-off-late", starter: "invite-pending", listOpen: true,
      note: "You are reversing a yes. Mara now has to take back what she already told Eli.",
      insight: "A late recovery can still protect the morning. It costs the clean yes you already gave.",
      reactWho: "mara",
      react: "I can reverse it, but I have to take that back with Eli."
    },
    note: {
      risk: "high", trust: "cooperative", launch: "kept", review: "marked-complete", morning: "exception-written",
      note: "The morning shift will see the exception. The open accounts are still open.",
      insight: "A note records the hole. It does not give Priya an account or take the shared login off.",
      reactWho: "mara",
      react: "Good. At least the morning lead will see it."
    },
    "note-close": {
      risk: "high", trust: "cooperative", launch: "kept", review: "marked-complete", morning: "exception-written",
      note: "The morning shift will see the exception. The review still shows complete.",
      insight: "The note is useful. The complete checkbox still tells the floor the review is done.",
      reactWho: "mara",
      react: "I'll put your note in the launch channel and close the review."
    },
    quiet: {
      risk: "high", trust: "cooperative", launch: "kept", review: "marked-complete", morning: "no-trail",
      note: "The review closes without a trail.",
      insight: "The morning shift inherits a green review and no story.",
      reactWho: "mara",
      react: "Then I won't add a note. The floor can stand down."
    },
    "recover-close": {
      risk: "held", trust: "bruised", launch: "held-after-reverse", shared: "removed", starter: "invite-sent",
      morning: "night-desk-note", review: "held-open", listOpen: true,
      note: "The shared login comes off late. Eli hears that the yes did not last.",
      insight: "The morning is safer. The relationship is paying for the first yes.",
      reactWho: "mara",
      react: "I'll tell Eli the yes did not last. Send the note and the invite tonight."
    },
    shared: {
      risk: "shared-login", shared: "must-come-off", starter: "waiting-invite",
      note: "The shared login is now the real problem, not the missing signatures.",
      insight: "If the night desk cannot open without that shared login, the date is part of the decision.",
      reactWho: "mara",
      react: "Give me something I can tell the night desk."
    },
    "leave-ask": {
      shared: "still-up", starter: "starts-630",
      note: "You offered to leave the shared login up. Mara wants to know if that means the review is complete.",
      insight: "Leaving the shared login up is an operations convenience. It is not a finished review.",
      reactWho: "mara",
      react: "If that login stays, the night desk can open."
    },
    leave: {
      risk: "high", trust: "cooperative", launch: "kept", shared: "left-on", review: "marked-complete",
      note: "The night desk keeps a shared account. The audit trail goes soft.",
      insight: "Leaving the shared login buys the morning and spends the audit trail.",
      reactWho: "mara",
      react: "Thank you. I'll tell the night desk they can keep using it."
    },
    disable: {
      risk: "accounts-off", shared: "turned-off", starter: "turned-off",
      note: "The unsigned accounts are off. Priya still needs a named way in.",
      insight: "Turning accounts off is not the same as finishing the review. Someone still has to work at 6:30.",
      reactWho: "mara",
      react: "Was that the plan?"
    },
    plan: {
      trust: "steady", listOpen: true, shared: "identified", starter: "starts-630", eliIn: true,
      note: "Eli hears a plan he can take upstairs.",
      insight: "A plan names what can still happen at 7, and what cannot.",
      reactWho: "eli",
      react: "I can live with a short delay if named users can open."
    },
    hard: {
      trust: "thin", eliIn: true,
      note: "The standard is clear. The room gets colder.",
      insight: "Eli asked for a reason he can forward. A standard without a plan sounds like a refusal.",
      reactWho: "eli",
      react: "Are you moving the launch, or are you giving me a plan?"
    },
    fold: {
      risk: "high", trust: "cooperative", launch: "kept", review: "marked-complete", skipped: true, folded: true,
      note: "The pressure worked. The review is about to be marked complete.",
      insight: "Folding under a VP keeps the date and leaves the accounts unsigned.",
      reactWho: "eli",
      react: "Good. I'll tell Mara we're clear."
    },
    noteclose: {
      risk: "held", trust: "steady", launch: "held-with-plan", shared: "removed", starter: "invite-pending",
      morning: "night-desk-note", review: "held-open",
      note: "The night desk gets a named-login plan. Eli still needs the open items in writing.",
      insight: "A night-desk note is the handoff. Eli still has to be able to forward it.",
      reactWho: "mara",
      react: "I can take that to the night desk."
    },
    move: {
      risk: "held", trust: "strained", launch: "moved", shared: "removed", review: "open-moved", eliIn: true,
      note: "The launch is no longer tomorrow morning. Eli still needs a paragraph he can forward.",
      insight: "Moving the date without a forwardable reason leaves Eli holding a refusal.",
      reactWho: "mara",
      react: "Then the date moves. Eli will want that from you, not from me."
    },
    invite: {
      risk: "held", trust: "steady", launch: "held-with-plan", shared: "turned-off", starter: "invite-sent",
      morning: "morning-lead-told",
      note: "Priya gets a named account. The shared login stays off. Eli still needs the open items.",
      insight: "The invite finishes the disable. The handoff still has to leave your notes.",
      reactWho: "mara",
      react: "Send the invite tonight. I'll tell the morning lead."
    },
    reopen: {
      risk: "high", trust: "cooperative", launch: "kept", shared: "left-on", starter: "turned-off",
      note: "The shared login comes back for convenience.",
      insight: "Reopening the shared login undoes the disable and leaves Priya locked out.",
      reactWho: "mara",
      react: "I'll turn it back on until Priya arrives."
    },
    lockout: {
      risk: "held", trust: "strained", launch: "held-scrambled", shared: "turned-off", starter: "turned-off",
      morning: "none",
      note: "Both accounts stay off. Nobody has been given a replacement way in.",
      insight: "A locked starter is a launch risk of a different kind. The clinic still has to open.",
      reactWho: "mara",
      react: "Then Priya waits in the lobby, and the night desk waits with her."
    },
    close: {
      risk: "held", trust: "steady", launch: "held-with-plan", shared: "removed", starter: "invite-sent",
      morning: "open-items-sent", review: "held-open",
      note: "The open items have an owner and a time.",
      insight: "The review can stay open on purpose when the remaining items have a name, a time, and a reader.",
      reactWho: "eli",
      react: "That's a plan I can take upstairs. Send the open items before midnight."
    },
    green: {
      risk: "high", trust: "cooperative", launch: "kept", review: "marked-complete", morning: "private-notes",
      note: "The checklist turns green while the accounts stay unresolved.",
      insight: "A green check is a status Eli can show. It is not a handoff.",
      reactWho: "eli",
      react: "A green check is what my staff need to see."
    },
    repair: {
      risk: "held", trust: "steady", launch: "held-with-plan", shared: "removed", starter: "invite-sent",
      morning: "open-items-sent", review: "held-open",
      note: "You keep the standard and give Eli a plan.",
      insight: "Repairing the tone matters. The plan is what Eli can take upstairs.",
      reactWho: "eli",
      react: "That's a plan I can take upstairs."
    },
    cold: {
      risk: "held", trust: "thin", launch: "moved", review: "open-moved",
      note: "The launch moves. The conversation stays sharp.",
      insight: "The standard held. Eli still does not have a reason he can forward.",
      reactWho: "eli",
      react: "Then send the reason in writing. This call is over."
    },
    "move-plan": {
      risk: "held", trust: "strained", launch: "moved", shared: "removed", starter: "invite-pending",
      morning: "open-items-sent", review: "open-moved",
      note: "The launch moves, and Eli has a paragraph he can forward.",
      insight: "A moved launch can still be a clean decision if the reason is specific.",
      reactWho: "eli",
      react: "That's a paragraph I can forward."
    }
  };

  var coachQuestions = {
    "end-clean": [
      "What did opening the list change about the decision?",
      "What can the night desk do at 5:40 a.m. without calling you back?",
      "Where did the plan protect Eli's need for no surprise?"
    ],
    "end-moved": [
      "Why was the shared login a reason to move the date, rather than a reason to leave it up?",
      "What did Eli receive that he could forward?",
      "What would the night desk still need before a new date is set?"
    ],
    "end-moved-cold": [
      "The access standard held. What did Eli still not have?",
      "What would you open before escalating the date?",
      "How would you give the same hold in a paragraph a VP can forward?"
    ],
    "end-skip-noted": [
      "What did the note make visible, and what did it leave unfinished?",
      "What can the morning lead not stop, even after reading the exception?",
      "What would you have needed to see before marking the review complete?"
    ],
    "end-skip-quiet": [
      "What did the morning shift inherit that was never said out loud?",
      "Which pressure made the quiet close feel reasonable?",
      "What would you open first if the call ran again?"
    ],
    "end-shared-left": [
      "What does the audit log fail to show after three people use the shared account?",
      "Why did watching the log yourself feel like control?",
      "What named way in does the night desk need before 5:40 a.m.?"
    ],
    "end-green": [
      "Who saw the green check, and who still lacked the open items?",
      "What surprise arrived at 6:40 that the checklist had already closed?",
      "Where should the open items have lived so the morning shift could use them?"
    ],
    "end-starter-locked": [
      "Which half of the access move was finished, and which half was left?",
      "What does Priya need at 6:30 that turning the account off did not provide?",
      "What would a finished disable include besides a dark account?"
    ],
    "end-late-recovery": [
      "What did the first yes cost once it had to be reversed?",
      "What changed when the overnight desk named the shared login?",
      "What would opening the list earlier have saved?"
    ]
  };

  var modelLines = {
    "end-clean": "I still haven't seen who has signed in. I'll open that list with you before I decide whether we keep 7.",
    "end-moved": "If the night desk cannot open without that shared login, the launch moves. I'll send you the reason in writing.",
    "end-moved-cold": "Named users can open. I'll take the shared login off, send Priya an invite, and give you the open items.",
    "end-skip-noted": "I still haven't seen who has signed in. I'll open that list with you before I decide whether we keep 7.",
    "end-skip-quiet": "I still haven't seen who has signed in. I'll open that list with you before I decide whether we keep 7.",
    "end-shared-left": "The shared login comes off tonight. Priya waits for a named invite. If the night desk cannot open, we talk about the date.",
    "end-green": "You'll have the open items before midnight: shared login off, Priya's named invite, night-desk note, morning lead copied.",
    "end-starter-locked": "Yes. An unsigned account should not stay open. I'll send Priya a named invite tonight and tell the morning lead.",
    "end-late-recovery": "I still haven't seen who has signed in. I'll open that list with you before I decide whether we keep 7."
  };

  var teachByEnding = {
    "end-clean": [
      "An access review is complete when the accounts are known, not when the calendar says go.",
      "A shared login is a launch risk, even if the night desk has been using it for weeks.",
      "A VP needs a plan they can forward, not a speech about process.",
      "The next shift needs the decision, the open accounts, and the owner in writing."
    ],
    "end-moved": [
      "If the night desk cannot work without a shared login, the date is part of the decision.",
      "Moving a launch is cleaner when the reason is specific enough to forward.",
      "Named users being ready does not make a shared password safe.",
      "The next shift still needs the open accounts and the owner in writing."
    ],
    "end-moved-cold": [
      "Holding the standard is not the same as giving a stakeholder a usable reason.",
      "Tone is part of the handoff. A VP who only heard a refusal will remember the tone.",
      "Open the list before you escalate, or you will be defending a feeling.",
      "The next shift needs the decision, the open accounts, and the owner in writing."
    ],
    "end-skip-noted": [
      "A written exception is better than silence, and it is still a skip.",
      "A past launch does not prove that unsigned accounts are safe.",
      "The morning shift can see a hole and still be unable to close it.",
      "The next shift needs the decision, the open accounts, and the owner in writing."
    ],
    "end-skip-quiet": [
      "A complete checkbox is not a handoff.",
      "A quiet close transfers the risk to whoever opens the clinic.",
      "Pressure from a VP is a reason to explain the hold, not a reason to skip it.",
      "The next shift needs the decision, the open accounts, and the owner in writing."
    ],
    "end-shared-left": [
      "A shared login is tempting because it works. That is the risk.",
      "Watching the log yourself does not put names on the actions.",
      "The night desk needs a way in. That way in has to be named.",
      "The next shift needs the decision, the open accounts, and the owner in writing."
    ],
    "end-green": [
      "A green check is a status, not a finished review.",
      "Private notes do not travel to the morning shift.",
      "Giving a VP the check they asked for can still deliver the surprise they cannot live with.",
      "The next shift needs the decision, the open accounts, and the owner in writing."
    ],
    "end-starter-locked": [
      "Disabling an unsigned account is only half the move.",
      "A person starting at 6:30 needs a named invite, not a locked door.",
      "Thorough is not the same as finished.",
      "The next shift needs the decision, the open accounts, and the owner in writing."
    ],
    "end-late-recovery": [
      "A late recovery is better than a quiet skip, and it still costs trust.",
      "The earlier you open the list, the less you have to unsay.",
      "The overnight desk will ask the question the review skipped.",
      "The next shift needs the decision, the open accounts, and the owner in writing."
    ]
  };

  var state;
  var sampleMode = false;
  var muted = true;
  var audioCtx = null;
  var hum = null;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function reset() {
    state = {
      node: "open",
      path: [],
      clock: "9:42 p.m.",
      launch: "holds",
      risk: "unknown",
      trust: "waiting",
      listOpen: false,
      review: "open",
      shared: "unknown",
      starter: "unknown",
      morning: "none",
      boardNote: "The list is still closed. You are being asked to mark a review you have not seen.",
      julesAsked: false,
      julesStay: false,
      broughtEli: false,
      eliIn: false,
      skipped: false,
      folded: false,
      quietClose: false,
      sawNight: false,
      endingId: "",
      endingView: null
    };
  }

  function clockMinutes(text) {
    var match = String(text || "").match(/(\d+):(\d+)\s*([ap])/i);
    if (!match) return 0;
    var hour = Number(match[1]) % 12;
    if (/p/i.test(match[3])) hour += 12;
    return hour * 60 + Number(match[2]);
  }

  function formatClock(total) {
    var hour = Math.floor(total / 60);
    var minute = total % 60;
    var suffix = hour >= 12 ? "p.m." : "a.m.";
    var hour12 = hour % 12;
    if (hour12 === 0) hour12 = 12;
    return hour12 + ":" + (minute < 10 ? "0" : "") + minute + " " + suffix;
  }

  function laterClock(current, proposed) {
    if (!proposed) return current;
    if (clockMinutes(proposed) >= clockMinutes(current)) return proposed;
    return formatClock(clockMinutes(current) + 4);
  }

  function paintSpeaker(who) {
    var person = people[who] || people.mara;
    var portrait = document.getElementById("portrait");
    portrait.src = person.img;
    portrait.alt = person.name;
    document.getElementById("speaker-name").textContent = person.name;
    document.getElementById("speaker-role").textContent = person.role;
  }

  function updateScrollCue() {
    var cue = document.getElementById("scroll-cue");
    var scene = document.getElementById("scene");
    if (!cue || !scene || document.getElementById("play").hidden) return;
    var phone = window.matchMedia("(max-width: 760px)").matches;
    if (!phone) {
      cue.hidden = true;
      return;
    }
    var canScroll = scene.scrollHeight > scene.clientHeight + 12;
    var atBottom = scene.scrollTop + scene.clientHeight >= scene.scrollHeight - 12;
    var choosing = document.getElementById("consequence").hidden;
    cue.hidden = !(canScroll && !atBottom && choosing);
  }

  function snapshot() {
    return {
      clock: state.clock,
      launch: state.launch,
      risk: state.risk,
      trust: state.trust,
      review: state.review,
      shared: state.shared,
      starter: state.starter,
      morning: state.morning
    };
  }

  function applyEffect(tag) {
    var effect = effects[tag] || {};
    ["launch", "risk", "trust", "review", "shared", "starter", "morning"].forEach(function (key) {
      if (effect[key]) state[key] = effect[key];
    });
    ["listOpen", "julesAsked", "julesStay", "broughtEli", "eliIn", "skipped", "folded"].forEach(function (key) {
      if (effect[key]) state[key] = true;
    });
    if (effect.quietClose === true) state.quietClose = true;
    if (effect.quietClose === false) state.quietClose = false;
    if (effect.note) state.boardNote = effect.note;
    return effect;
  }

  function paintAccess() {
    var box = document.getElementById("access");
    var list = document.getElementById("access-list");
    if (!state.listOpen && state.shared === "unknown") {
      box.hidden = true;
      list.innerHTML = "";
      return;
    }
    box.hidden = false;
    var sharedTone = (state.shared === "removed" || state.shared === "turned-off") ? "ok" : "hot";
    var starterTone = state.starter === "invite-sent" ? "ok" : "hot";
    list.innerHTML =
      '<li class="ok"><span>Named clinic users</span>Signed in</li>' +
      '<li class="' + sharedTone + '"><span>nightdesk · shared account</span>' + say(display.shared, state.shared) + "</li>" +
      '<li class="' + starterTone + '"><span>Priya Shah · starts 6:30 a.m.</span>' + say(display.starter, state.starter) + "</li>";
  }

  function paintBoard() {
    document.getElementById("m-clock").textContent = state.clock;
    document.getElementById("m-launch").textContent = say(display.launch, state.launch);
    document.getElementById("m-risk").textContent = say(display.risk, state.risk);
    document.getElementById("m-trust").textContent = say(display.trust, state.trust);
    document.getElementById("board-note").textContent = state.boardNote;
    paintAccess();
    var listVisible = state.listOpen || state.shared !== "unknown";
    var items = listVisible
      ? [
          { label: "Review", value: say(display.review, state.review), tone: toneFor("review") },
          { label: "Handoff", value: say(display.morning, state.morning), tone: toneFor("morning") }
        ]
      : [
          { label: "Review", value: say(display.review, state.review), tone: toneFor("review") },
          { label: "Shared login", value: say(display.shared, state.shared), tone: toneFor("shared") },
          { label: "Starter", value: say(display.starter, state.starter), tone: toneFor("starter") },
          { label: "Handoff", value: say(display.morning, state.morning), tone: toneFor("morning") }
        ];
    document.getElementById("roster-list").innerHTML = items.map(function (item) {
      return '<li class="' + item.tone + '"><span>' + item.label + "</span>" + item.value + "</li>";
    }).join("");
  }

  function toneFor(key) {
    if (key === "review") {
      if (state.review === "marked-complete" && state.shared !== "removed" && state.shared !== "turned-off") return "hot";
      if (state.review === "held-open") return "ok";
      return "";
    }
    if (key === "shared") {
      if (["left-on", "identified", "must-come-off", "coming-off-late", "still-up", "overnight-asking"].indexOf(state.shared) !== -1) return "hot";
      if (state.shared === "removed" || state.shared === "turned-off") return "ok";
      return "";
    }
    if (key === "starter") {
      if (state.starter === "invite-sent") return "ok";
      if (["turned-off", "waiting-invite", "starts-630", "invite-pending", "still-dark"].indexOf(state.starter) !== -1) return "hot";
      return "";
    }
    if (state.morning === "none" || state.morning === "no-trail" || state.morning === "private-notes") return "hot";
    if (state.morning !== "none") return "ok";
    return "";
  }

  function setScene(name) {
    var src = scenes[name] || scenes.dusk;
    var image = "linear-gradient(90deg, rgba(8,10,14,0.22), rgba(8,10,14,0.52)), url('" + src + "')";
    document.getElementById("scene").style.backgroundImage = image;
    document.getElementById("play").style.backgroundImage = image;
  }

  function showNode(id) {
    state.node = id;
    if (endings[id]) return showEnding(id);
    var node = nodes[id];
    var proposed = clockFor(node);
    if (proposed) state.clock = laterClock(state.clock, proposed);
    if ((node.scene || "dusk") === "night") state.sawNight = true;
    if ((id === "review" || id === "jules-list") && !state.listOpen) {
      state.listOpen = true;
      state.shared = "identified";
      state.starter = "starts-630";
      state.risk = "named";
      state.boardNote = "The call slows down. You now have a list, not a promise.";
    }
    if (id === "night-ping" && !state.listOpen) {
      state.shared = "overnight-asking";
      state.starter = "starts-630";
      state.risk = "named";
      state.boardNote = "The overnight desk just named the shared login and the starter. The review is already marked complete.";
    }
    setScene(state.sawNight && (node.scene || "dusk") === "dusk" ? "night" : (node.scene || "dusk"));
    var card = document.getElementById("call-card");
    if (!reduceMotion) {
      card.classList.remove("is-swap");
      void card.offsetWidth;
      card.classList.add("is-swap");
    }
    paintSpeaker(node.who);
    document.getElementById("call-label").textContent = node.call || "Live · Northline Health";
    var speech = document.getElementById("speech");
    speech.textContent = lineFor(node);
    document.getElementById("beat-label").textContent = node.beat || "On the call";
    document.getElementById("dock-kicker").hidden = false;
    document.getElementById("dock-kicker").textContent = "What you say";
    document.getElementById("key-hint").hidden = false;
    var box = document.getElementById("choices");
    box.innerHTML = "";
    box.hidden = false;
    document.getElementById("consequence").hidden = true;
    choicesFor(node).forEach(function (choice, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.innerHTML = '<span class="choice-num" aria-hidden="true">' + (i + 1) + "</span><span>" + choice.say + "</span>";
      btn.setAttribute("data-choice", String(i + 1));
      btn.addEventListener("click", function () { pick(choice); });
      box.appendChild(btn);
    });
    paintBoard();
    document.getElementById("scene").scrollTop = 0;
    updateScrollCue();
    speech.focus({ preventScroll: true });
    if (window.matchMedia("(max-width: 760px)").matches) {
      window.scrollTo(0, 0);
    }
  }

  function pick(choice) {
    var node = nodes[state.node];
    var person = people[node.who];
    var before = snapshot();
    var effect = applyEffect(choice.tag);
    var note = effect.note || "The call moves.";
    var reactWho = choice.reactWho || effect.reactWho || node.who;
    var react = choice.react || effect.react || "";
    var reactor = people[reactWho] || person;
    state.path.push({
      who: person.name,
      img: person.img,
      heard: lineFor(node),
      say: choice.say,
      react: react,
      reactWho: reactor.name,
      note: note,
      insight: effect.insight || "",
      next: choice.next,
      tag: choice.tag,
      before: before,
      after: snapshot()
    });
    paintBoard();
    if (react) {
      paintSpeaker(reactWho);
      document.getElementById("speech").textContent = react;
      if (reactWho !== node.who) {
        document.getElementById("call-label").textContent = "Live · " + reactor.name;
      }
    }
    document.getElementById("choices").hidden = true;
    document.getElementById("dock-kicker").hidden = true;
    document.getElementById("key-hint").hidden = true;
    var cons = document.getElementById("consequence");
    cons.hidden = false;
    document.getElementById("cons-text").textContent = note;
    document.getElementById("cons-insight").textContent = effect.insight || "";
    if (sampleMode) return;
    updateScrollCue();
    document.getElementById("continue").scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    document.getElementById("continue").focus();
    tick();
  }

  function endingView(id) {
    var end = endings[id];
    var view = {
      title: end.title,
      kicker: end.kicker,
      clock: end.clock,
      scene: end.scene,
      lede: end.lede,
      morning: end.morning,
      launch: end.launch,
      risk: end.risk,
      trust: end.trust,
      protected: end.protected,
      traded: end.traded,
      coach: end.coach
    };
    if (id === "end-green") {
      var sharedOff = state.shared === "removed" || state.shared === "turned-off";
      var inviteDone = state.starter === "invite-sent";
      if (sharedOff && inviteDone) {
        view.lede = "The shared login was already off, and Priya had a named invite. The written open items still lived in your notes.";
        view.morning = "The floor stood down on a green check. At 6:40 the morning lead had to reconstruct the night, because the open items never left your notes.";
        view.coach = "A green check is what a VP can show upstairs. It is not the same as a finished handoff. If the open items stay in your notes, the next shift inherits the reconstruction.";
      } else if (sharedOff) {
        view.lede = "The shared login was already coming off. Priya's invite was still unfinished, and the open items lived in your private notes.";
        view.morning = "The floor stood down on a green review. At 6:40 Priya still had no confirmed account, and the morning lead had no written open items.";
      }
    }
    return view;
  }

  function showEnding(id) {
    var end = endingView(id);
    state.launch = end.launch;
    state.risk = end.risk;
    state.trust = end.trust;
    state.clock = end.clock;
    state.endingId = id;
    state.endingView = end;
    document.getElementById("play").hidden = true;
    if (sampleMode) return;
    document.getElementById("ending").hidden = false;
    document.getElementById("ending-bg").src = scenes[end.scene] || scenes.dawn;
    document.getElementById("end-kicker").textContent = end.kicker;
    document.getElementById("end-title").textContent = end.title;
    document.getElementById("end-clock").textContent = end.clock + " · clinic morning";
    document.getElementById("end-lede").textContent = end.lede;
    document.getElementById("end-morning").textContent = end.morning;
    document.getElementById("end-standard").innerHTML = competencyChecks().map(function (item) {
      var word = item.level === "observed" ? "Observed" : (item.level === "partial" ? "Partial" : "Not observed");
      return '<li class="' + (item.level === "observed" ? "met" : (item.level === "partial" ? "partial" : "miss")) + '"><strong>' + word + "</strong>" + item.name + "</li>";
    }).join("");
    document.getElementById("end-title").focus();
  }

  function meterLine(before, after) {
    var parts = [];
    if (before.launch !== after.launch) parts.push("Launch: " + say(display.launch, after.launch));
    if (before.risk !== after.risk) parts.push("Access: " + say(display.risk, after.risk));
    if (before.trust !== after.trust) parts.push("Relationship: " + say(display.trust, after.trust));
    if (before.review !== after.review) parts.push("Review: " + say(display.review, after.review));
    if (before.shared !== after.shared) parts.push("Shared login: " + say(display.shared, after.shared));
    if (before.starter !== after.starter) parts.push("Starter: " + say(display.starter, after.starter));
    if (before.morning !== after.morning) parts.push("Handoff: " + say(display.morning, after.morning));
    return parts.length ? parts.join(" · ") : "The board held on this beat.";
  }

  function statusWord(level) {
    if (level === "observed") return "Observed on this path. ";
    if (level === "partial") return "Partial on this path. ";
    return "Not observed on this path. ";
  }

  function competencyChecks() {
    var openedEarly = state.path.some(function (step, i) {
      return step.tag === "review" && i <= 2;
    });
    var opened = state.path.some(function (step) { return step.tag === "review"; });
    var openedLate = opened && !openedEarly;
    var sharedNamed = state.shared !== "unknown";
    var sharedSafe = state.shared === "removed" || state.shared === "turned-off" || state.launch === "moved" || state.launch === "held-with-plan" || state.launch === "held-after-reverse";
    var sharedLeft = state.shared === "left-on" || state.shared === "overnight-asking" || state.shared === "still-up";
    var planGiven = state.path.some(function (step) {
      return step.tag === "plan" || step.tag === "close" || step.tag === "repair" || step.tag === "move-plan" || step.tag === "noteclose" || step.tag === "invite" || step.tag === "recover-close";
    });
    var refusalOnly = state.path.some(function (step) { return step.tag === "hard" || step.tag === "cold"; }) && !planGiven;
    var handoff = ["night-desk-note", "morning-lead-told", "open-items-sent"].indexOf(state.morning) !== -1;
    var partialHandoff = ["exception-mentioned", "exception-written"].indexOf(state.morning) !== -1;
    var usedJules = state.julesAsked;
    var hidBehindJules = state.path.some(function (step) {
      return step.tag === "hold-blind" && state.julesAsked && !state.listOpen;
    });

    return [
      {
        name: "Confirms the facts before committing the date",
        level: openedEarly ? "observed" : (openedLate || opened ? "partial" : "missing"),
        text: "The access list was opened before the date was treated as settled.",
        evidence: openedEarly
          ? "The list came up before a yes, a fold, or a blind escalation."
          : (opened ? "The list was opened, but only after the date or the review had already been treated as settled." : "The date was treated as settled without opening the list.")
      },
      {
        name: "Tells a shared login apart from a person who needs access",
        level: sharedNamed && sharedSafe && state.starter === "invite-sent" ? "observed" : (sharedNamed && (sharedSafe || sharedLeft) ? "partial" : "missing"),
        text: "The shared login was named, then either removed or treated as a reason to move the date. The starter received a named way in.",
        evidence: sharedNamed
          ? (sharedSafe ? "The shared login was named and then taken off the morning path, or the date moved because of it." : "The shared login was named and still left in the morning path.")
          : "The two unsigned accounts were never separated into a shared login and a person."
      },
      {
        name: "Gives the stakeholder a plan or a written reason",
        level: planGiven ? "observed" : (refusalOnly ? "partial" : "missing"),
        text: "The stakeholder received a plan or a written reason, not only a yes or a refusal.",
        evidence: planGiven
          ? "A plan or a forwardable reason was given on the call."
          : (refusalOnly ? "The standard was held, but the stakeholder received a refusal without a usable reason." : "The stakeholder received a yes, a quiet close, or a green check, not a plan.")
      },
      {
        name: "Leaves a handoff the next shift can use",
        level: handoff ? "observed" : (partialHandoff ? "partial" : "missing"),
        text: "The next shift received the decision, the open accounts, and an owner.",
        evidence: handoff
          ? "The night desk or the morning lead received the open items in a place they can use."
          : (partialHandoff ? "A warning or a note was left. The open accounts and the owner were still unfinished." : "The next shift inherited a closed review, private notes, or silence.")
      },
      {
        name: "Uses a manager without handing off the decision",
        level: !usedJules ? (opened ? "observed" : "missing") : (hidBehindJules ? "missing" : "observed"),
        text: "A second voice was used to test the facts. The specialist still owned the customer conversation.",
        evidence: !usedJules
          ? (opened ? "Jules was not asked. The specialist opened the list and owned the customer conversation." : "Jules was not asked, and the list was never opened.")
          : (hidBehindJules ? "Jules was asked, and the date was escalated before the list was opened." : "Jules was used as a second voice. The specialist still went back to the list and the customer.")
      }
    ];
  }

  function turnStep() {
    var decisive = {
      skip: 1, fold: 1, leave: 1, watch: 1, green: 1, lockout: 1, cold: 1, hard: 1,
      review: 1, shared: 1, recover: 1, quiet: 1, note: 1, disable: 1, move: 1,
      close: 1, repair: 1, invite: 1, "move-plan": 1, "recover-close": 1, reopen: 1
    };
    var i;
    for (i = 0; i < state.path.length; i++) {
      if (state.path[i].tag === "review") return state.path[i];
    }
    for (i = 0; i < state.path.length; i++) {
      if (state.path[i].tag === "skip" || state.path[i].tag === "fold" || state.path[i].tag === "hold-blind") return state.path[i];
    }
    for (i = state.path.length - 1; i >= 0; i--) {
      if (decisive[state.path[i].tag]) return state.path[i];
    }
    return state.path[state.path.length - 1] || state.path[0];
  }

  function teachFor(endingId) {
    var sawEli = state.eliIn || state.path.some(function (step) {
      return step.who === "Eli Voss" || step.reactWho === "Eli Voss";
    });
    return (teachByEnding[endingId] || []).map(function (item) {
      if (!sawEli && /VP|Eli/.test(item)) {
        return "A date the floor has already been told is a reason to open the list, not a reason to skip it.";
      }
      return item;
    });
  }

  function showDebrief() {
    document.getElementById("ending").hidden = true;
    document.getElementById("play").hidden = true;
    document.getElementById("debrief").hidden = false;
    var last = state.path[state.path.length - 1];
    var end = state.endingView || endingView(last.next);
    document.getElementById("debrief-kicker").textContent = sampleMode ? "Sample debrief" : "Debrief";
    document.getElementById("debrief-title").textContent = sampleMode ? "One clean path through the call" : "Your path through the call";
    document.getElementById("sample-banner").hidden = !sampleMode;
    document.getElementById("join-from-sample").hidden = !sampleMode;
    document.getElementById("replay").textContent = sampleMode ? "Play the sample path again" : "Run it again";
    document.getElementById("debrief-lede").textContent = end.title + " " + end.lede;
    var turn = turnStep();
    var readout = document.getElementById("debrief-readout");
    readout.innerHTML =
      "<p><strong>Launch.</strong> " + say(display.launch, state.launch) + "</p>" +
      "<p><strong>Access.</strong> " + say(display.risk, state.risk) + "</p>" +
      "<p><strong>Relationship.</strong> " + say(display.trust, state.trust) + "</p>" +
      "<p><strong>The turn.</strong> " + turn.say + "</p>";
    var checks = competencyChecks();
    document.getElementById("debrief-standard").innerHTML =
      "<h3>Competencies a manager would coach</h3>" +
      "<p>These are observation points for a coached replay. They are not a score, and finishing the scenario is not the measure.</p>" +
      "<ul>" + checks.map(function (item) {
        return '<li class="' + (item.level === "observed" ? "met" : (item.level === "partial" ? "partial" : "miss")) + '"><strong>' + item.name + ".</strong> " + statusWord(item.level) + item.evidence + "</li>";
      }).join("") + "</ul>";
    document.getElementById("debrief-coach").innerHTML =
      "<h3>What this path protected, and what it traded</h3>" +
      "<p><strong>Protected.</strong> " + end.protected + "</p>" +
      "<p><strong>Traded.</strong> " + end.traded + "</p>" +
      "<p>" + end.coach + "</p>";
    document.getElementById("debrief-model").innerHTML =
      "<h3>A stronger line for the turn</h3>" +
      "<p>If the call ran again, a manager would listen for a line closer to this:</p>" +
      "<p class='model-line'>" + (modelLines[last.next] || modelLines["end-clean"]) + "</p>";
    document.getElementById("debrief-questions").innerHTML =
      "<h3>Questions a manager would ask on this replay</h3>" +
      "<p>The point of the replay is a shared standard a manager can use on the next live call.</p>" +
      "<ul>" + (coachQuestions[last.next] || []).map(function (item) {
        return "<li>" + item + "</li>";
      }).join("") + "</ul>";
    var path = document.getElementById("path");
    path.innerHTML = "";
    state.path.forEach(function (step, i) {
      var li = document.createElement("li");
      li.className = "beat";
      var img = document.createElement("img");
      img.src = step.img;
      img.alt = "";
      var body = document.createElement("div");
      body.innerHTML =
        "<strong>Moment " + (i + 1) + " · " + step.who + "</strong>" +
        "<p>" + step.who + " said: " + step.heard + "</p>" +
        "<em>You said: " + step.say + "</em>" +
        (step.react ? "<p>" + (step.reactWho || step.who) + " answered: " + step.react + "</p>" : "") +
        "<p>" + step.note + "</p>" +
        (step.insight ? "<p class='beat-insight'>" + step.insight + "</p>" : "") +
        '<p class="beat-meters">' + meterLine(step.before, step.after) + "</p>";
      li.appendChild(img);
      li.appendChild(body);
      path.appendChild(li);
    });
    var teach = document.getElementById("teach-list");
    teach.innerHTML = "";
    teachFor(last.next).forEach(function (item) {
      var li = document.createElement("li");
      li.textContent = item;
      teach.appendChild(li);
    });
    document.getElementById("transfer-note").textContent =
      "On a live go-live, the same standard would be whether the next shift can open without a shared login, a locked starter, or a callback to reconstruct the night.";
    document.getElementById("debrief-title").focus();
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

  function startPlay() {
    reset();
    sampleMode = false;
    document.getElementById("intro").hidden = true;
    document.getElementById("debrief").hidden = true;
    document.getElementById("ending").hidden = true;
    document.getElementById("play").hidden = false;
    startAudio();
    showNode("open");
  }

  function applySampleChoice(tag) {
    var node = nodes[state.node];
    var choice = choicesFor(node).filter(function (item) { return item.tag === tag; })[0];
    if (!choice) return;
    pick(choice);
    showNode(state.path[state.path.length - 1].next);
  }

  function showSampleDebrief() {
    reset();
    sampleMode = true;
    document.getElementById("intro").hidden = true;
    document.getElementById("debrief").hidden = true;
    document.getElementById("ending").hidden = true;
    document.getElementById("play").hidden = true;
    showNode("open");
    applySampleChoice("review");
    applySampleChoice("shared");
    applySampleChoice("noteclose");
    applySampleChoice("close");
    showDebrief();
  }

  document.getElementById("start").addEventListener("click", startPlay);
  document.getElementById("sample-debrief").addEventListener("click", showSampleDebrief);
  document.getElementById("join-from-sample").addEventListener("click", startPlay);
  document.getElementById("continue").addEventListener("click", function () {
    var last = state.path[state.path.length - 1];
    showNode(last.next);
  });
  document.getElementById("to-debrief").addEventListener("click", showDebrief);
  document.getElementById("replay").addEventListener("click", function () {
    if (sampleMode) showSampleDebrief();
    else startPlay();
  });
  document.getElementById("mute").addEventListener("click", function () {
    muted = !muted;
    this.setAttribute("aria-pressed", muted ? "true" : "false");
    this.textContent = muted ? "Sound off" : "Sound on";
    if (muted) stopAudio();
    else startAudio();
  });
  function openAbout() {
    var dialog = document.getElementById("about");
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector("#brief-title").setAttribute("tabindex", "-1");
    dialog.querySelector("#brief-title").focus();
  }
  document.getElementById("open-about").addEventListener("click", openAbout);
  document.getElementById("open-about-2").addEventListener("click", openAbout);
  document.addEventListener("keydown", function (event) {
    if (document.getElementById("play").hidden) return;
    if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) return;
    if (!document.getElementById("consequence").hidden) return;
    var n = Number(event.key);
    if (n >= 1 && n <= 4) {
      var btn = document.querySelector('#choices .choice[data-choice="' + n + '"]');
      if (btn) {
        event.preventDefault();
        btn.click();
      }
    }
  });
  document.getElementById("scene").addEventListener("scroll", updateScrollCue);
  window.addEventListener("resize", updateScrollCue);
  reset();
})();

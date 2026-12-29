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

  function lineFor(node) {
    return typeof node.line === "function" ? node.line(state) : node.line;
  }

  function choicesFor(node) {
    var list = typeof node.choices === "function" ? node.choices(state) : node.choices;
    return list || [];
  }

  var nodes = {
    open: {
      who: "mara",
      scene: "dusk",
      clock: "9:42 p.m.",
      call: "Live · Northline Health",
      line: "We're live at 7. I already told the floor. Two contractor accounts never signed in, so your access review is still open. Can you mark it complete? We launched with your team in March, and the clinic still opened.",
      choices: [
        { say: "March held, so 7 can hold. I'll stay on those two accounts through the first clinic.", next: "skip-thanks", tag: "skip" },
        { say: "Before I touch the date, I need the access list. Who has actually signed in?", next: "review", tag: "review" },
        { say: "If those accounts are still dark, Eli should hear that from me tonight, not from a surprise at 7.", next: "hold", tag: "hold-blind" },
        { say: "Give me a minute with my manager. I don't want to answer this alone.", next: "manager", tag: "jules" }
      ]
    },
    manager: {
      who: "jules",
      scene: "dusk",
      clock: "9:48 p.m.",
      call: "Side line · Lumen Desk",
      line: "Eli will push, and Mara will too. Don't hide behind me. If you have not opened the list, you do not have a decision yet. If you want a second voice later, bring me the facts, not the feeling.",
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
      clock: "9:56 p.m.",
      call: "Live · Northline Health",
      line: function (s) {
        var lead = s.julesStay
          ? "Jules asked to see this too. Fine. Here's the list."
          : "Fine. Here's the list.";
        return lead + " Named clinic users have signed in. The two dark accounts are nightdesk, a shared login the overnight desk has been using, and Priya Shah, who starts at 6:30. If you take nightdesk away, the night desk cannot open the intake board.";
      },
      choices: function (s) {
        var list = [
          { say: "nightdesk comes off tonight. Priya waits for a named invite. If the night desk cannot open without that login, we talk about the date.", next: "shared-pressure", tag: "shared" },
          { say: "If the night desk needs nightdesk to open, leave it until noon and split it after the rush.", next: "shared-left-ask", tag: "leave-ask" },
          { say: "Turn both dark accounts off now. Named users who already signed in can still open.", next: "disable", tag: "disable" },
          { say: "Eli should see this list before anyone promises 7. I'll bring him in with the open accounts.", next: "hold", tag: "hold-open" }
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
      call: "Side line · Lumen Desk",
      line: "Good. Now you have a list. nightdesk is the real problem, not the missing signatures. Priya needs a named invite. Eli can live with a short delay. He cannot live with a surprise. What are you going to tell Mara?",
      choices: [
        { say: "nightdesk comes off. I'll write the night desk a named-login note and send Priya an invite tonight.", next: "shared-pressure", tag: "shared" },
        { say: "The night desk still needs that login. I'll leave it until noon and watch the log.", next: "shared-left-ask", tag: "leave-ask" },
        { say: "I'll take the list to Eli and let him hear the open accounts from me.", next: "hold", tag: "hold-open", reactWho: "jules", react: "Then take him the list. He will want the open accounts, not a surprise." }
      ]
    },
    hold: {
      who: "eli",
      scene: "night",
      clock: "10:08 p.m.",
      call: "Live · Eli Voss joined",
      line: function (s) {
        if (!s.listOpen) {
          if (s.broughtEli) {
            return "You asked for me before you opened the list. I have clinic staff scheduled at 7. What do you actually know?";
          }
          return "Mara says you will not mark the review complete. I need a reason I can take upstairs, not a process speech.";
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
          { say: "Named users can open. nightdesk is a shared login, and Priya Shah starts at 6:30 with no account. I can keep named users live, take the shared login off, and send you the open items.", next: "eli-plan", tag: "plan" },
          { say: "The review is not finished. I cannot give you 7 until those accounts are known.", next: "eli-hard", tag: "hard" },
          { say: "If 7 has to hold, I can mark the review complete and put both accounts on a morning follow-up.", next: "skip-thanks", tag: "fold" }
        ];
      }
    },
    "skip-thanks": {
      who: "mara",
      scene: "night",
      clock: "10:12 p.m.",
      call: "Live · Northline Health",
      line: function (s) {
        if (s.folded) {
          return "Eli just told me we're clear. I'll leave the floor on 7. If those contractors show up tomorrow, we will sort it after the first clinic.";
        }
        return "Thank you. I'll tell Eli we're clear. If those contractors show up tomorrow, we will sort it after the first clinic.";
      },
      choices: [
        { say: "Before you close it, I want the overnight lead to know those two accounts still need a look.", next: "night-ping", tag: "note-early" },
        { say: "Sounds good. Close it on your side. We can talk after the first clinic.", next: "night-ping", tag: "quiet-early" }
      ]
    },
    "night-ping": {
      who: "mara",
      scene: "night",
      clock: "10:21 p.m.",
      call: "Live · overnight desk waiting",
      line: function (s) {
        var known = s.listOpen
          ? "The overnight lead just asked if nightdesk stays up. They open the intake board with it at 5:40."
          : "The overnight lead just asked if the shared login stays up. They open the intake board with it at 5:40. I never sent you that list.";
        return known + " What do I tell them?";
      },
      choices: function (s) {
        var list = [
          { say: "Leave the shared login up. I'll watch the log myself until noon.", next: "end-shared-left", tag: "watch" },
          { say: "Tell them named logins only. I'll write the night desk a note and send the starter a named invite.", next: "late-recovery", tag: "recover" },
          { say: "I'll leave a short note in the launch channel so the morning shift knows those two accounts still need a look.", next: "end-skip-noted", tag: "note" }
        ];
        if (s.quietClose) {
          list.push({ say: "Don't add a note. The review is already marked complete, and a late warning will only spook the floor.", next: "end-skip-quiet", tag: "quiet" });
        } else {
          list.push({ say: "The note is enough. Close the review. We can talk after the first clinic.", next: "end-skip-noted", tag: "note-close" });
        }
        return list;
      }
    },
    "late-recovery": {
      who: "mara",
      scene: "night",
      clock: "10:28 p.m.",
      call: "Live · Northline Health",
      line: "You already told me we were clear. Now you want the shared login off and a note for the night desk. I can do that, but I have to un-tell Eli.",
      choices: [
        { say: "Tell Eli I reversed it. I'll send the night-desk note and the starter's invite tonight.", next: "end-late-recovery", tag: "recover-close" },
        { say: "Don't bother Eli. Leave the shared login up, and we'll deal with it in the morning.", next: "end-shared-left", tag: "watch" }
      ]
    },
    "shared-pressure": {
      who: "mara",
      scene: "night",
      clock: "10:16 p.m.",
      call: "Live · Northline Health",
      line: "The night desk is going to hate losing nightdesk. Give me something I can tell them before 6. And Priya is standing in a lobby at 6:30 if nobody sends her a real account.",
      choices: [
        { say: "I'll write the night desk a one-page note: named logins only, who to call, and that Priya gets a named invite tonight. Then we keep 7 if those named users can work.", next: "eli-handoff", tag: "noteclose" },
        { say: "Take nightdesk off. If the night desk cannot work, that is a reason to move the launch, not a reason to keep the shared account.", next: "move-confirm", tag: "move" },
        { say: "Leave nightdesk until noon. I'll watch the audit log myself.", next: "end-shared-left", tag: "watch" }
      ]
    },
    "shared-left-ask": {
      who: "mara",
      scene: "night",
      clock: "10:14 p.m.",
      call: "Live · Northline Health",
      line: "If nightdesk stays, the night desk can open. Priya still has no account. Are you marking the review complete, or are you leaving me a hole with a nicer name?",
      choices: [
        { say: "Leave nightdesk until noon. I'll watch the log. Mark the review complete so the floor can stand down.", next: "end-shared-left", tag: "leave" },
        { say: "Don't mark it complete. I'll write the morning lead that the shared login is still alive, and Priya still needs a named invite.", next: "end-skip-noted", tag: "note" },
        { say: "You're right. nightdesk comes off tonight, and Priya gets a named invite. If the night desk cannot open, we talk about the date.", next: "shared-pressure", tag: "shared" }
      ]
    },
    disable: {
      who: "mara",
      scene: "night",
      clock: "10:11 p.m.",
      call: "Live · Northline Health",
      line: "Both contractor accounts are off. Priya cannot get in at 6:30. The night desk just lost nightdesk. Was that the plan?",
      choices: [
        { say: "Yes. A dark account should not stay open. I'll send Priya a named invite tonight and tell the morning lead.", next: "eli-handoff", tag: "invite" },
        { say: "Turn nightdesk back on until Priya arrives. We can clean it up after the first clinic.", next: "end-shared-left", tag: "reopen" },
        { say: "Leave both off. The morning lead can sort access after the clinic opens.", next: "end-starter-locked", tag: "lockout" }
      ]
    },
    "eli-handoff": {
      who: "eli",
      scene: "night",
      clock: "10:34 p.m.",
      call: "Live · Eli Voss joined",
      line: function (s) {
        if (s.starter === "named invite pending" || s.starter === "named invite sent") {
          return "Mara says named users can open, the shared login is coming off, and Priya is getting a real account. I can live with that if I have the open items in writing before midnight. I cannot live with a surprise at 7.";
        }
        return "Mara says named users can open and the shared login is coming off. I can live with a short delay on the contractors. I cannot live with a surprise at 7.";
      },
      choices: [
        { say: "You'll have the open items before midnight: shared login off, Priya's named invite, night-desk note, morning lead copied.", next: "end-clean", tag: "close" },
        { say: "I'll give your staff the green check they need to see, and I'll keep the open items in my own notes.", next: "end-green", tag: "green" }
      ]
    },
    "eli-plan": {
      who: "eli",
      scene: "night",
      clock: "10:18 p.m.",
      call: "Live · Eli Voss joined",
      line: "If named users can open the clinic, I can live with a short delay on the contractors. I cannot live with a surprise at 7. What happens to the night desk if that shared login comes off?",
      choices: [
        { say: "Named users stay live. nightdesk comes off. Priya gets a named invite. The night desk gets a one-page note, and you have the open items before midnight.", next: "end-clean", tag: "close" },
        { say: "I'll give your staff the green check they need to see, and I'll keep the open items in my own notes.", next: "end-green", tag: "green" },
        { say: "If the night desk cannot open without nightdesk, the launch moves. I'll send you the reason in writing.", next: "move-confirm", tag: "move" }
      ]
    },
    "eli-hard": {
      who: "eli",
      scene: "night",
      clock: "10:14 p.m.",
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
          { say: "You're right. Named users stay live, nightdesk comes off, Priya gets a named invite, and I send the open items before midnight.", next: "end-clean", tag: "repair" },
          { say: "The launch moves. I'll send the reason in writing.", next: "end-moved-cold", tag: "cold" }
        ];
      }
    },
    "move-confirm": {
      who: "eli",
      scene: "night",
      clock: "10:26 p.m.",
      call: "Live · Eli Voss joined",
      line: "Mara says the date is moving. If you move 7, I need the reason in one paragraph I can forward to the clinic director. I do not need a speech about process.",
      choices: [
        { say: "The shared login is the only way the night desk can open. Named users are ready. We move 7 until nightdesk is split and Priya has a named account.", next: "end-moved", tag: "move-plan" },
        { say: "The launch moves. The review is not finished. I'll send the reason in writing.", next: "end-moved-cold", tag: "cold" }
      ]
    }
  };

  var endings = {
    "end-clean": {
      title: "The launch held, and the list got honest.",
      kicker: "Ending · clean hold",
      clock: "6:48 a.m.",
      scene: "dawn",
      lede: "Named users can still open the clinic. nightdesk is gone. Priya has a named invite. Eli has the open items in writing.",
      morning: "At 6:48 the night desk signs in with named accounts. Priya's invite is waiting. The morning lead does not have to guess who did what.",
      launch: "held, with a plan",
      risk: "held",
      trust: "steady",
      protected: "The access standard, the night desk's way in, and Eli's need for no surprise.",
      traded: "A fast yes, and a few hours of Mara's evening.",
      coach: "You slowed the call long enough to learn that one dark account was a shared login and the other was a person. Then you gave people a way to work and wrote the handoff. That is the job."
    },
    "end-moved": {
      title: "The launch moved, with a plan attached.",
      kicker: "Ending · launch moved",
      clock: "6:48 a.m.",
      scene: "dawn",
      lede: "You refused to keep a shared login alive for the morning rush. The customer is unhappy tonight and safer at 7.",
      morning: "The clinic stays dark. Staff have Eli's forwarded paragraph: nightdesk has to be split, and Priya needs a named account, before anyone opens the floor.",
      launch: "moved",
      risk: "held",
      trust: "strained",
      protected: "The audit trail, and a morning that does not depend on a shared password.",
      traded: "The 7 a.m. opening, and some of Mara's trust.",
      coach: "Moving the date can be the right call when the night desk cannot work without a shared login. The relationship holds better when Eli gets a reason he can forward."
    },
    "end-moved-cold": {
      title: "The launch moved. The relationship took the hit.",
      kicker: "Ending · cold hold",
      clock: "6:48 a.m.",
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
      clock: "6:52 a.m.",
      scene: "dawn",
      lede: "You marked the review complete and wrote the exception down. Tomorrow a dark contractor account, or a shared login, can still walk in.",
      morning: "The clinic opens. Priya cannot sign in. The morning lead finds your note and has to improvise while the first patients are already in the waiting room.",
      launch: "kept",
      risk: "high",
      trust: "cooperative",
      protected: "The 7 a.m. opening, and a paper trail of the exception.",
      traded: "A finished review. The note records the hole. It does not close it.",
      coach: "Writing the exception down is better than silence. It is still a skip. The morning shift can see the risk and still cannot stop it."
    },
    "end-skip-quiet": {
      title: "The launch stayed on the clock. The morning shift inherited a rumor.",
      kicker: "Ending · quiet skip",
      clock: "6:52 a.m.",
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
      clock: "6:52 a.m.",
      scene: "dawn",
      lede: "You bought the morning by leaving a shared account alive. The audit trail will not say who did what.",
      morning: "Three people used nightdesk before 7. Intake opened. The log shows one account and no names. Priya is still waiting on a login that belongs to her.",
      launch: "kept",
      risk: "high",
      trust: "cooperative",
      protected: "The night desk's current habit, and the 7 a.m. opening.",
      traded: "Any chance of knowing who opened the intake board.",
      coach: "A shared login is tempting because it works. That is the risk. Watching the log yourself does not put names on the actions."
    },
    "end-green": {
      title: "The checklist turned green. The surprise still arrived.",
      kicker: "Ending · green check",
      clock: "6:52 a.m.",
      scene: "dawn",
      lede: "Eli's staff saw the check they asked for. The open items lived in your private notes.",
      morning: "The floor stood down on a green review. At 6:40 the night desk still needed nightdesk, and Priya still had no account. The surprise Eli said he could not live with arrived anyway.",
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
      clock: "6:34 a.m.",
      scene: "dawn",
      lede: "You were thorough about turning accounts off. You were late about giving a person a way in.",
      morning: "Priya is in the lobby at 6:30 with no account. Named clinic users can work. The morning lead is building her a login while the first clinic is supposed to open.",
      launch: "held, scrambled",
      risk: "held",
      trust: "strained",
      protected: "The rule that a dark account should not stay open.",
      traded: "Priya's first morning, and the night desk's way in, with no replacement ready.",
      coach: "Disabling a dark account is only half the move. The other half is a named invite and a person who knows it is coming. Thorough is not the same as finished."
    },
    "end-late-recovery": {
      title: "You reversed a yes. The night still closed cleaner than it started.",
      kicker: "Ending · late recovery",
      clock: "6:48 a.m.",
      scene: "dawn",
      lede: "You had already marked the review clear. Then the overnight desk asked about the shared login, and you changed the call.",
      morning: "Eli is irritated that the yes did not last. The night desk got a named-login note at 10:40. Priya's invite is waiting. The clinic can open without a shared password.",
      launch: "held, after a reverse",
      risk: "held",
      trust: "bruised",
      protected: "The morning, once the shared login was named out loud.",
      traded: "The clean yes Mara had already taken to Eli.",
      coach: "A late recovery is better than a quiet skip. It still costs trust, because Mara had already told the floor you were clear. The earlier you open the list, the less you have to un-say."
    }
  };

  var effects = {
    skip: {
      launch: "kept", risk: "high", trust: "cooperative", review: "marked complete",
      skipped: true, note: "Mara hears a yes. The review can be marked complete while two contractor accounts are still dark.",
      insight: "A past launch is not evidence that these two accounts are safe. You have not seen the list.",
      reactWho: "mara",
      react: "Thank you. I'll tell Eli we're clear."
    },
    review: {
      risk: "named", listOpen: true, shared: "on the list", starter: "starts at 6:30",
      note: "The call slows down. You now have a list, not a promise.",
      insight: "Two dark accounts are not the same problem. One is a shared login. One is a person who starts tomorrow.",
      reactWho: "mara",
      react: "Fine. I'm sharing the list."
    },
    "hold-blind": {
      trust: "strained", launch: "in question", broughtEli: true, eliIn: true,
      note: "The date is no longer assumed. Eli is about to join, and you still have not opened the list.",
      insight: "Escalating without facts puts Eli in the call and leaves you with nothing he can forward.",
      reactWho: "mara",
      react: "Then I'm bringing Eli in. He will want a reason, not a process speech."
    },
    "hold-open": {
      trust: "strained", launch: "in question", eliIn: true, listOpen: true,
      note: "Eli is coming in with the list already open. He will want a plan, not a surprise.",
      insight: "Bringing Eli in after the list is open is a different conversation from bringing him in on a feeling.",
      reactWho: "mara",
      react: "Then I'm bringing Eli in. He will want the open accounts, not a process speech."
    },
    jules: {
      julesAsked: true,
      note: "You bought a minute. Jules will not make the call for you.",
      insight: "A manager can back a hold. They cannot open the list for you.",
      react: "Don't hide behind me. Look at the list, then decide."
    },
    "jules-stay": {
      julesAsked: true, julesStay: true,
      note: "Jules will stay close. You still have to open the list yourself.",
      insight: "Asking for a second voice is useful only after the facts are on the table.",
      react: "Then open the list. I'll stay off Mara's call until you have it."
    },
    back: {
      note: "You go back to the list instead of asking someone else to decide.",
      insight: "The next useful move is the access list, not another opinion.",
      react: "Then go back to Mara. I'll stay off the call until you have the list."
    },
    "jules-list": {
      note: "Jules reads the same list you do. The shared login is now the decision.",
      insight: "A second voice helps once the facts are named. It does not replace the customer conversation.",
      react: "Now you have a list. What are you going to tell Mara?"
    },
    "note-early": {
      quietClose: false, morning: "exception mentioned",
      note: "You asked for a warning. The overnight desk is about to ask a more specific question.",
      insight: "A vague warning is not a handoff. The night desk still has to open the intake board.",
      react: "I'll tell the overnight lead to keep an eye on those accounts."
    },
    "quiet-early": {
      quietClose: true, review: "marked complete", morning: "no trail",
      note: "The review can close without a trail. The night is not over.",
      insight: "Closing the call is not the same as closing the risk. Someone still has to open at 5:40.",
      react: "Sounds good. I'll close it on my side too."
    },
    watch: {
      risk: "high", trust: "cooperative", launch: "kept", shared: "left on", review: "marked complete",
      note: "A shared login stays alive on your promise to watch it.",
      insight: "Watching a shared login does not put names on the actions.",
      react: "If you're watching the log, I'll leave it."
    },
    recover: {
      skipped: true, shared: "coming off late", starter: "named invite pending",
      note: "You are reversing a yes. Mara now has to un-tell Eli.",
      insight: "A late recovery can still protect the morning. It costs the clean yes you already gave.",
      react: "You already told me we were clear."
    },
    note: {
      risk: "high", trust: "cooperative", launch: "kept", review: "marked complete", morning: "exception written",
      note: "The morning shift will see the exception. The open accounts are still open.",
      insight: "A note records the hole. It does not give Priya an account or take the shared login off.",
      react: "Good. At least the morning lead will see it."
    },
    "note-close": {
      risk: "high", trust: "cooperative", launch: "kept", review: "marked complete", morning: "exception written",
      note: "The morning shift will see the exception. The review still shows complete.",
      insight: "The note is useful. The complete checkbox still tells the floor the review is done.",
      react: "I'll put your note in the launch channel and close the review."
    },
    quiet: {
      risk: "high", trust: "cooperative", launch: "kept", review: "marked complete", morning: "no trail",
      note: "The review closes without a trail.",
      insight: "The morning shift inherits a green review and no story.",
      react: "Then I won't add a note. The floor can stand down."
    },
    "recover-close": {
      risk: "held", trust: "bruised", launch: "7:00 a.m. holds", shared: "removed", starter: "named invite sent",
      morning: "night-desk note written", review: "held open on purpose",
      note: "The shared login comes off late. Eli hears that the yes did not last.",
      insight: "The morning is safer. The relationship is paying for the first yes.",
      react: "I'll un-tell Eli. Send the note and the invite tonight."
    },
    shared: {
      risk: "shared login", shared: "must come off", starter: "waiting on a named invite",
      note: "The shared login is now the real problem, not the missing signatures.",
      insight: "If the night desk cannot open without nightdesk, the date is part of the decision.",
      react: "The night desk is going to hate losing that login."
    },
    "leave-ask": {
      shared: "still on the table", starter: "starts at 6:30",
      note: "You offered to leave the shared login up. Mara wants to know if that means the review is complete.",
      insight: "Leaving nightdesk up is an operations convenience. It is not a finished review.",
      react: "If nightdesk stays, the night desk can open."
    },
    leave: {
      risk: "high", trust: "cooperative", launch: "kept", shared: "left on", review: "marked complete",
      note: "The night desk keeps a shared account. The audit trail goes soft.",
      insight: "Leaving the shared login buys the morning and spends the audit trail.",
      react: "Thank you. I'll tell the night desk they can keep using it."
    },
    disable: {
      risk: "accounts off", shared: "turned off", starter: "turned off",
      note: "The dark accounts are off. Priya still needs a named way in.",
      insight: "Turning accounts off is not the same as finishing the review. Someone still has to work at 6:30.",
      react: "Both contractor accounts are off. Priya cannot get in tomorrow."
    },
    plan: {
      trust: "steady", listOpen: true, shared: "on the list", starter: "starts at 6:30", eliIn: true,
      note: "Eli hears a plan he can take upstairs.",
      insight: "A plan names what can still happen at 7, and what cannot.",
      react: "If named users can open the clinic, I can live with a short delay."
    },
    hard: {
      trust: "thin", eliIn: true,
      note: "The standard is clear. The room gets colder.",
      insight: "Eli asked for a reason he can forward. A standard without a plan sounds like a refusal.",
      react: "That tone is going to make this harder than it needs to be."
    },
    fold: {
      risk: "high", trust: "cooperative", launch: "kept", review: "marked complete", skipped: true, folded: true,
      note: "The pressure worked. The review is about to be marked complete.",
      insight: "Folding under a VP keeps the date and leaves the accounts dark.",
      react: "Good. I'll tell Mara we're clear."
    },
    noteclose: {
      risk: "held", trust: "steady", launch: "7:00 a.m. holds", shared: "removed", starter: "named invite pending",
      morning: "night-desk note written", review: "held open on purpose",
      note: "The night desk gets a named-login plan. Eli still needs the open items in writing.",
      insight: "A night-desk note is the handoff. Eli still has to be able to forward it.",
      react: "I can take that to the night desk."
    },
    move: {
      risk: "held", trust: "strained", launch: "moved", shared: "removed", review: "open", eliIn: true,
      note: "The launch is no longer tomorrow morning. Eli still needs a paragraph he can forward.",
      insight: "Moving the date without a forwardable reason leaves Eli holding a refusal.",
      react: "Then the date moves. Eli will want that from you, not from me."
    },
    invite: {
      risk: "held", trust: "steady", launch: "7:00 a.m. holds", shared: "turned off", starter: "named invite sent",
      morning: "morning lead told",
      note: "Priya gets a named account. The shared login stays off. Eli still needs the open items.",
      insight: "The invite finishes the disable. The handoff still has to leave your notes.",
      react: "Send the invite tonight. I'll tell the morning lead."
    },
    reopen: {
      risk: "high", trust: "cooperative", launch: "kept", shared: "left on", starter: "turned off",
      note: "The shared login comes back for convenience.",
      insight: "Reopening nightdesk undoes the disable and leaves Priya locked out.",
      react: "I'll turn it back on until Priya arrives."
    },
    lockout: {
      risk: "held", trust: "strained", launch: "7:00 a.m. holds", shared: "turned off", starter: "turned off",
      morning: "none",
      note: "Both accounts stay off. Nobody has been given a replacement way in.",
      insight: "A locked starter is a launch risk of a different kind. The clinic still has to open.",
      react: "Then Priya waits in the lobby, and the night desk waits with her."
    },
    close: {
      risk: "held", trust: "steady", launch: "7:00 a.m. holds", shared: "removed", starter: "named invite sent",
      morning: "open items sent", review: "held open on purpose",
      note: "The open items have an owner and a time.",
      insight: "The review can stay open on purpose when the remaining items have a name, a time, and a reader.",
      react: "Send me the open items before midnight."
    },
    green: {
      risk: "high", trust: "cooperative", launch: "kept", review: "marked complete", morning: "kept in private notes",
      note: "The checklist turns green while the accounts stay unresolved.",
      insight: "A green check is a status Eli can show. It is not a handoff.",
      react: "A green check is what my staff need to see."
    },
    repair: {
      risk: "held", trust: "steady", launch: "7:00 a.m. holds", shared: "removed", starter: "named invite sent",
      morning: "open items sent", review: "held open on purpose",
      note: "You keep the standard and give Eli a plan.",
      insight: "Repairing the tone matters. The plan is what Eli can take upstairs.",
      react: "That's a plan I can take upstairs."
    },
    cold: {
      risk: "held", trust: "thin", launch: "moved", review: "open",
      note: "The launch moves. The conversation stays sharp.",
      insight: "The standard held. Eli still does not have a reason he can forward.",
      react: "Then send the reason in writing. This call is over."
    },
    "move-plan": {
      risk: "held", trust: "strained", launch: "moved", shared: "removed", starter: "named invite pending",
      morning: "open items sent", review: "open",
      note: "The launch moves, and Eli has a paragraph he can forward.",
      insight: "A moved launch can still be a clean decision if the reason is specific.",
      react: "That's a paragraph I can forward."
    }
  };

  var coachQuestions = {
    "end-clean": [
      "What did opening the list change about the decision?",
      "What can the morning lead do at 6:48 without calling you back?",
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
      "What does the audit log fail to show after three people use nightdesk?",
      "Why did watching the log yourself feel like control?",
      "What named way in does the night desk need before 5:40?"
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

  var teachByEnding = {
    "end-clean": [
      "An access review is complete when the accounts are known, not when the calendar says go.",
      "A shared login is a launch risk, even if the night desk has been using it for weeks.",
      "A VP needs a plan they can forward, not a process speech.",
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
      "A past launch does not prove that dark accounts are safe.",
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
      "Disabling a dark account is only half the move.",
      "A person starting at 6:30 needs a named invite, not a locked door.",
      "Thorough is not the same as finished.",
      "The next shift needs the decision, the open accounts, and the owner in writing."
    ],
    "end-late-recovery": [
      "A late recovery is better than a quiet skip, and it still costs trust.",
      "The earlier you open the list, the less you have to un-say.",
      "The overnight desk will ask the question the review skipped.",
      "The next shift needs the decision, the open accounts, and the owner in writing."
    ]
  };

  var state;
  var muted = true;
  var audioCtx = null;
  var hum = null;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function reset() {
    state = {
      node: "open",
      path: [],
      clock: "9:42 p.m.",
      launch: "7:00 a.m. holds",
      risk: "two accounts dark",
      trust: "waiting",
      listOpen: false,
      review: "open",
      shared: "not opened yet",
      starter: "not opened yet",
      morning: "none",
      boardNote: "The list is still closed. You are being asked to mark a review you have not seen.",
      julesAsked: false,
      julesStay: false,
      broughtEli: false,
      eliIn: false,
      skipped: false,
      folded: false,
      quietClose: false,
      sawNight: false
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
    var canScroll = scene.scrollHeight > scene.clientHeight + 12;
    var atBottom = scene.scrollTop + scene.clientHeight >= scene.scrollHeight - 12;
    cue.hidden = !(canScroll && !atBottom && window.matchMedia("(max-width: 760px)").matches);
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

  function paintBoard() {
    document.getElementById("m-clock").textContent = state.clock;
    document.getElementById("m-launch").textContent = state.launch;
    document.getElementById("m-risk").textContent = state.risk;
    document.getElementById("m-trust").textContent = state.trust;
    document.getElementById("board-note").textContent = state.boardNote;
    var items = [
      { label: "Review", value: state.review, tone: toneFor("review") },
      { label: "Shared login", value: state.shared, tone: toneFor("shared") },
      { label: state.listOpen ? "Priya Shah" : "Starter", value: state.listOpen ? state.starter : (state.starter === "not opened yet" ? "not named yet" : state.starter), tone: toneFor("starter") },
      { label: "Handoff", value: state.morning, tone: toneFor("morning") }
    ];
    document.getElementById("roster-list").innerHTML = items.map(function (item) {
      return '<li class="' + item.tone + '"><span>' + item.label + "</span>" + item.value + "</li>";
    }).join("");
  }

  function toneFor(key) {
    if (key === "review") {
      if (state.review === "marked complete" && state.shared !== "removed" && state.shared !== "turned off") return "hot";
      if (state.review === "held open on purpose") return "ok";
      return "";
    }
    if (key === "shared") {
      if (state.shared === "left on" || state.shared === "on the list" || state.shared === "must come off" || state.shared === "coming off late" || state.shared === "still on the table" || state.shared === "overnight desk asking") return "hot";
      if (state.shared === "removed" || state.shared === "turned off") return "ok";
      return "";
    }
    if (key === "starter") {
      if (state.starter === "named invite sent") return "ok";
      if (state.starter === "turned off" || state.starter === "waiting on a named invite" || state.starter === "starts at 6:30") return "hot";
      return "";
    }
    if (state.morning === "none" || state.morning === "no trail" || state.morning === "kept in private notes") return "hot";
    if (state.morning !== "none") return "ok";
    return "";
  }

  function setScene(name) {
    var src = scenes[name] || scenes.dusk;
    document.getElementById("scene").style.backgroundImage =
      "linear-gradient(90deg, rgba(8,10,14,0.28), rgba(8,10,14,0.58)), url('" + src + "')";
  }

  function showNode(id) {
    state.node = id;
    if (endings[id]) return showEnding(id);
    var node = nodes[id];
    if (node.clock) state.clock = laterClock(state.clock, node.clock);
    if ((node.scene || "dusk") === "night") state.sawNight = true;
    if (id === "night-ping" && !state.listOpen) {
      state.shared = "overnight desk asking";
      state.starter = "still dark";
      state.boardNote = "The overnight desk just named the shared login. The review is already marked complete.";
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
    document.getElementById("beat-label").textContent = "Moment " + (state.path.length + 1);
    document.getElementById("dock-kicker").hidden = false;
    document.getElementById("dock-kicker").textContent = "What you say";
    var box = document.getElementById("choices");
    box.innerHTML = "";
    box.hidden = false;
    document.getElementById("consequence").hidden = true;
    choicesFor(node).forEach(function (choice, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.textContent = choice.say;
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
    var cons = document.getElementById("consequence");
    cons.hidden = false;
    document.getElementById("cons-text").textContent = note;
    document.getElementById("cons-insight").textContent = effect.insight || "";
    document.getElementById("continue").scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    document.getElementById("continue").focus();
    tick();
  }

  function showEnding(id) {
    var end = endings[id];
    state.launch = end.launch;
    state.risk = end.risk;
    state.trust = end.trust;
    state.clock = end.clock;
    document.getElementById("play").hidden = true;
    document.getElementById("ending").hidden = false;
    document.getElementById("ending-bg").src = scenes[end.scene] || scenes.dawn;
    document.getElementById("end-kicker").textContent = end.kicker;
    document.getElementById("end-title").textContent = end.title;
    document.getElementById("end-clock").textContent = end.clock + " · clinic morning";
    document.getElementById("end-lede").textContent = end.lede;
    document.getElementById("end-morning").textContent = end.morning;
    document.getElementById("end-title").focus();
  }

  function meterLine(before, after) {
    var parts = [];
    if (before.launch !== after.launch) parts.push("Launch " + before.launch + " → " + after.launch);
    if (before.risk !== after.risk) parts.push("Risk " + before.risk + " → " + after.risk);
    if (before.trust !== after.trust) parts.push("Relationship " + before.trust + " → " + after.trust);
    if (before.review !== after.review) parts.push("Review " + before.review + " → " + after.review);
    if (before.shared !== after.shared) parts.push("Shared login " + before.shared + " → " + after.shared);
    if (before.starter !== after.starter) parts.push("Starter " + before.starter + " → " + after.starter);
    if (before.morning !== after.morning) parts.push("Handoff " + before.morning + " → " + after.morning);
    return parts.length ? parts.join(" · ") : "The board held on this beat.";
  }

  function standardChecks() {
    var opened = state.listOpen || state.path.some(function (step) { return step.tag === "review"; });
    var sharedNamed = state.shared !== "not opened yet" && state.shared !== "unknown";
    var sharedSafe = state.shared === "removed" || state.shared === "turned off" || state.launch === "moved" || state.launch === "held, with a plan" || state.launch === "held, after a reverse";
    var planGiven = state.path.some(function (step) {
      return step.tag === "plan" || step.tag === "close" || step.tag === "repair" || step.tag === "move-plan" || step.tag === "noteclose" || step.tag === "invite" || step.tag === "recover-close";
    });
    var handoff = ["night-desk note written", "morning lead told", "open items sent"].indexOf(state.morning) !== -1;
    return [
      { ok: opened, text: "The access list was opened before the date was treated as settled." },
      { ok: sharedNamed && sharedSafe, text: "The shared login was named, then either removed or treated as a reason to move the date." },
      { ok: planGiven, text: "The stakeholder received a plan or a written reason, not only a yes or a refusal." },
      { ok: handoff, text: "The next shift received the decision, the open accounts, and an owner." }
    ];
  }

  function turnStep() {
    var decisive = {
      skip: 1, fold: 1, leave: 1, watch: 1, green: 1, lockout: 1, cold: 1, hard: 1,
      review: 1, shared: 1, recover: 1, quiet: 1, note: 1, disable: 1, move: 1,
      close: 1, repair: 1, invite: 1, "move-plan": 1, "recover-close": 1, reopen: 1
    };
    var i;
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
    document.getElementById("debrief").hidden = false;
    var last = state.path[state.path.length - 1];
    var end = endings[last.next];
    document.getElementById("debrief-lede").textContent = end.title + " " + end.lede;
    var turn = turnStep();
    var readout = document.getElementById("debrief-readout");
    readout.innerHTML =
      "<p><strong>Launch</strong> " + state.launch + "</p>" +
      "<p><strong>Access risk</strong> " + state.risk + "</p>" +
      "<p><strong>Relationship</strong> " + state.trust + "</p>" +
      "<p><strong>The turn</strong> Moment " + (state.path.indexOf(turn) + 1) + ": " + turn.say + "</p>";
    var checks = standardChecks();
    document.getElementById("debrief-standard").innerHTML =
      "<h3>Performance standard for this call</h3>" +
      "<p>These are the observation points a manager would use on a coached replay. They are not a score, and finishing the scenario is not the measure.</p>" +
      "<ul>" + checks.map(function (item) {
        return '<li class="' + (item.ok ? "met" : "miss") + '">' + (item.ok ? "Seen on this path. " : "Not seen on this path. ") + item.text + "</li>";
      }).join("") + "</ul>";
    document.getElementById("debrief-coach").innerHTML =
      "<h3>What this path protected, and what it traded</h3>" +
      "<p><strong>Protected.</strong> " + end.protected + "</p>" +
      "<p><strong>Traded.</strong> " + end.traded + "</p>" +
      "<p>" + end.coach + "</p>";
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
    document.getElementById("intro").hidden = true;
    document.getElementById("debrief").hidden = true;
    document.getElementById("ending").hidden = true;
    document.getElementById("play").hidden = false;
    startAudio();
    showNode("open");
  }

  document.getElementById("start").addEventListener("click", startPlay);
  document.getElementById("continue").addEventListener("click", function () {
    var last = state.path[state.path.length - 1];
    showNode(last.next);
  });
  document.getElementById("to-debrief").addEventListener("click", showDebrief);
  document.getElementById("replay").addEventListener("click", startPlay);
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

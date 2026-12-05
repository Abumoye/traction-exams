/* Exam page: enter code -> rules -> exam -> submitted / result. All questions, answers and marking stay on the server. */
(function () {
  var CFG = window.EXAM_CONFIG, API = window.ExamAPI, FMT = window.ExamFmt, SES = window.ExamSession;
  var $ = function (s) { return document.querySelector(s); };

  var S = { code: "", name: "", questions: [], answers: {}, flags: {}, cur: 0, deadline: 0, skew: 0, startedAt: 0,
            switches: 0, dirty: false, saveTimer: null, tick: null, submitting: false, inExam: false, lastSaved: 0 };

  function show(id) {
    document.querySelectorAll("[data-screen]").forEach(function (e) { e.hidden = e.getAttribute("data-screen") !== id; });
    window.scrollTo(0, 0);
  }
  function setErr(el, msg) { el.textContent = msg || ""; el.hidden = !msg; }
  function netMsg() { return "We could not reach the exam server. Please check your internet connection and try again."; }

  /* ---------- 1. code ---------- */
  var loginForm = $("#loginForm"), codeInput = $("#codeInput");

  function lookup(code, silent) {
    var btn = $("#loginBtn");
    setErr($("#loginError"), "");
    btn.disabled = true; btn.textContent = "Checking...";
    return API.get({ action: "check", code: code }).then(function (r) {
      btn.disabled = false; btn.textContent = "Continue";
      if (!r.ok) { SES.clear(); setErr($("#loginError"), r.error || "Something went wrong."); show("login"); return; }
      S.code = code; S.name = r.name; SES.set(code);
      route(r);
    }).catch(function () {
      btn.disabled = false; btn.textContent = "Continue";
      show("login");
      if (!silent) setErr($("#loginError"), netMsg());
    });
  }

  function route(r) {
    if (r.state === "ready") return showRules(r, false);
    if (r.state === "resume") return beginExam(true);
    if (r.state === "submitted") { $("#doneTitle").textContent = "Thank you, " + firstName(r.name); return show("done"); }
    if (r.state === "released") return showResult(r);
    show("login");
  }
  function firstName(n) { return String(n || "").split(" ")[0]; }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var code = codeInput.value.trim().toUpperCase();
    if (code) lookup(code);
  });

  /* ---------- 2. rules ---------- */
  function showRules() {
    $("#rulesTitle").textContent = "Hello, " + S.name;
    $("#resumeBox").hidden = true; $("#rulesBody").hidden = false;
    $("#agree").checked = false; $("#startBtn").disabled = true; $("#startBtn").textContent = "Start exam";
    setErr($("#startError"), "");
    show("rules");
  }
  $("#agree").addEventListener("change", function () { $("#startBtn").disabled = !this.checked; });
  $("#rulesBack").addEventListener("click", function () { SES.clear(); S.code = ""; codeInput.value = ""; show("login"); });
  $("#startBtn").addEventListener("click", function () { beginExam(false); });

  /* ---------- 3. exam ---------- */
  function draftKey() { return "ex_draft_" + S.code + "_" + S.startedAt; }

  function beginExam(resumed) {
    var btn = $("#startBtn");
    btn.disabled = true; btn.textContent = "Starting...";
    setErr($("#startError"), "");
    var t0 = Date.now();
    API.get({ action: "start", code: S.code }).then(function (r) {
      if (!r.ok) { SES.clear(); setErr($("#loginError"), r.error || "Something went wrong."); return show("login"); }
      if (r.state === "submitted") { $("#doneTitle").textContent = "Thank you, " + firstName(r.name || S.name); return show("done"); }
      if (r.state === "released") return showResult(r);
      S.name = r.name; S.questions = r.questions; S.startedAt = r.startedAt; S.deadline = r.deadline;
      S.skew = r.now - Date.now();   // server time minus this device's time
      S.answers = {}; S.flags = {}; S.switches = 0;
      Object.keys(r.saved || {}).forEach(function (k) { S.answers[k] = r.saved[k]; });
      (r.flagged || []).forEach(function (id) { S.flags[id] = true; });
      try {   // answers kept on this device in case the connection dropped before the last save
        var local = JSON.parse(localStorage.getItem(draftKey()) || "null");
        if (local && local.a) Object.keys(local.a).forEach(function (k) { S.answers[k] = local.a[k]; });
        if (local && local.f) local.f.forEach(function (id) { S.flags[id] = true; });
        if (local && local.sw) S.switches = Math.max(S.switches, local.sw);
      } catch (e) {}
      var firstOpen = S.questions.findIndex(function (q) { return S.answers[q.id] === undefined; });
      S.cur = firstOpen < 0 ? 0 : firstOpen;
      S.inExam = true; S.submitting = false;
      startTimer(); buildMap(); renderQ(); show("exam");
      scheduleSave(0);
    }).catch(function () {
      btn.disabled = false; btn.textContent = "Start exam";
      if ($("[data-screen='rules']").hidden) { show("login"); setErr($("#loginError"), netMsg()); }
      else setErr($("#startError"), netMsg());
    });
  }

  function nowServer() { return Date.now() + S.skew; }
  function fmtTime(ms) {
    var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h + ":" + String(m).padStart(2, "0") + ":" + String(x).padStart(2, "0");
  }
  function startTimer() {
    clearInterval(S.tick);
    function update() {
      var left = S.deadline - nowServer();
      $("#timerText").textContent = fmtTime(left);
      var t = $("#timer");
      t.classList.toggle("ex-warn", left <= 15 * 60000 && left > 5 * 60000);
      t.classList.toggle("ex-crit", left <= 5 * 60000);
      if (left <= 0 && !S.submitting) { clearInterval(S.tick); submit(true); }
    }
    update(); S.tick = setInterval(update, 1000);
  }

  function answeredCount() { return S.questions.filter(function (q) { return S.answers[q.id] !== undefined; }).length; }

  function renderQ() {
    var q = S.questions[S.cur], total = S.questions.length;
    $("#qCount").innerHTML = "Question " + (S.cur + 1) + " <small>of " + total + "</small>";
    $("#qArea").textContent = q.area;
    $("#qText").textContent = q.q;
    var box = $("#qOptions"); box.innerHTML = "";
    q.options.forEach(function (text, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "ex-opt"; b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", S.answers[q.id] === i ? "true" : "false");
      b.innerHTML = '<span class="ex-k">' + "ABCD".charAt(i) + '</span><span class="ex-t"></span>';
      b.querySelector(".ex-t").textContent = text;
      b.addEventListener("click", function () { choose(i); });
      box.appendChild(b);
    });
    $("#prevBtn").disabled = S.cur === 0;
    $("#nextBtn").textContent = S.cur === total - 1 ? "Review" : "Next";
    $("#flagBtn").setAttribute("aria-pressed", S.flags[q.id] ? "true" : "false");
    $("#flagBtn").textContent = S.flags[q.id] ? "Flagged" : "Flag for review";
    updateMap();
  }

  function choose(i) {
    var q = S.questions[S.cur];
    S.answers[q.id] = i; S.dirty = true;
    keepLocal(); renderQ(); scheduleSave(4000);
  }
  $("#flagBtn").addEventListener("click", function () {
    var q = S.questions[S.cur];
    if (S.flags[q.id]) delete S.flags[q.id]; else S.flags[q.id] = true;
    S.dirty = true; keepLocal(); renderQ(); scheduleSave(4000);
  });
  $("#prevBtn").addEventListener("click", function () { if (S.cur > 0) { S.cur--; renderQ(); } });
  $("#nextBtn").addEventListener("click", function () {
    if (S.cur < S.questions.length - 1) { S.cur++; renderQ(); } else openSubmit();
  });

  function buildMap() {
    var m = $("#qMap"); m.innerHTML = "";
    S.questions.forEach(function (q, i) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = i + 1; b.setAttribute("aria-label", "Question " + (i + 1));
      b.addEventListener("click", function () { S.cur = i; renderQ(); window.scrollTo(0, 0); });
      m.appendChild(b);
    });
  }
  function updateMap() {
    var btns = $("#qMap").children;
    S.questions.forEach(function (q, i) {
      var c = "";
      if (S.answers[q.id] !== undefined) c += " ex-done";
      if (i === S.cur) c += " ex-cur";
      if (S.flags[q.id]) c += " ex-flag";
      btns[i].className = c.trim();
    });
    $("#progressBar").style.width = Math.round(answeredCount() / S.questions.length * 100) + "%";
  }

  /* ---------- saving ---------- */
  function keepLocal() {
    try { localStorage.setItem(draftKey(), JSON.stringify({ a: S.answers, f: Object.keys(S.flags), sw: S.switches })); } catch (e) {}
  }
  function scheduleSave(ms) {
    clearTimeout(S.saveTimer);
    S.saveTimer = setTimeout(saveNow, ms);
  }
  function saveNow() {
    if (!S.inExam || S.submitting) return Promise.resolve();
    return API.post({ action: "save", code: S.code, answers: S.answers, flags: Object.keys(S.flags), switches: S.switches })
      .then(function (r) {
        if (r && r.ok) {
          S.dirty = false; S.lastSaved = Date.now();
          var d = new Date(S.lastSaved);
          $("#saveState").textContent = "Saved " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          setErr($("#examError"), "");
          if (r.state === "submitted") { S.inExam = false; clearInterval(S.tick); show("done"); }
        }
      }).catch(function () {
        $("#saveState").textContent = "Not saved yet: no connection. Keep going, we will try again.";
      }).then(function () { if (S.inExam) scheduleSave(20000); });
  }

  document.addEventListener("visibilitychange", function () {
    if (S.inExam && document.hidden) { S.switches++; keepLocal(); }
    if (S.inExam && !document.hidden && S.dirty) saveNow();
  });
  window.addEventListener("online", function () { if (S.inExam) saveNow(); });
  window.addEventListener("beforeunload", function (e) {
    if (S.inExam && !S.submitting) { e.preventDefault(); e.returnValue = ""; }
  });

  /* ---------- submit ---------- */
  var dlg = $("#submitDialog");
  function openSubmit() {
    var total = S.questions.length, done = answeredCount();
    var unanswered = [];
    S.questions.forEach(function (q, i) { if (S.answers[q.id] === undefined) unanswered.push(i + 1); });
    var flagged = Object.keys(S.flags).length;
    var t = "You have answered " + done + " of " + total + " questions.";
    if (unanswered.length) t += " Unanswered: " + (unanswered.length > 15 ? unanswered.slice(0, 15).join(", ") + " and " + (unanswered.length - 15) + " more" : unanswered.join(", ")) + ".";
    if (flagged) t += " " + flagged + " flagged for review.";
    t += " Once you submit, you cannot change your answers.";
    $("#submitSummary").textContent = t;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  $("#submitBtn").addEventListener("click", openSubmit);
  $("#dlgCancel").addEventListener("click", function () { dlg.close(); });
  $("#dlgConfirm").addEventListener("click", function () { dlg.close(); submit(false); });

  function submit(auto) {
    if (S.submitting) return;
    S.submitting = true; clearTimeout(S.saveTimer);
    var btn = $("#submitBtn"); btn.disabled = true; btn.textContent = "Submitting...";
    setErr($("#examError"), auto ? "Time is up. Submitting your answers..." : "");
    (function attempt(n) {
      API.post({ action: "submit", code: S.code, answers: S.answers, switches: S.switches }).then(function (r) {
        if (r && r.ok) {
          S.inExam = false; clearInterval(S.tick);
          try { localStorage.removeItem(draftKey()); } catch (e) {}
          $("#doneTitle").textContent = "Thank you, " + firstName(S.name);
          show("done");
        } else {
          S.submitting = false; btn.disabled = false; btn.textContent = "Review and submit";
          setErr($("#examError"), (r && r.error) || "Your answers could not be submitted. Please try again.");
        }
      }).catch(function () {
        if (auto || n < 3) { setErr($("#examError"), "No connection. Trying again to submit your answers..."); setTimeout(function () { attempt(n + 1); }, 4000); }
        else { S.submitting = false; btn.disabled = false; btn.textContent = "Review and submit"; setErr($("#examError"), "We could not submit your answers because there is no connection. Your answers are saved on this device. Please reconnect and press Review and submit again."); }
      });
    })(0);
  }

  /* ---------- result ---------- */
  function showResult(r) {
    var passed = r.result === "Pass";
    $("#resName").textContent = r.name;
    $("#resPct").innerHTML = r.pct + "<small>%</small>";
    var badge = $("#resBadge");
    badge.textContent = passed ? "Pass" : "Did not pass";
    badge.className = "ex-badge " + (passed ? "ex-b-pass" : "ex-b-fail");
    $("#resPass").textContent = "Pass mark " + r.passMark + "%";
    var ar = $("#resAreas"); ar.innerHTML = "<h2>Your score by area</h2>";
    (r.areas || []).forEach(function (a) {
      var d = document.createElement("div"); d.className = "ex-area";
      d.innerHTML = '<div class="ex-area-top"><span>' + FMT.esc(a.name) + ' (' + a.weight + '% of exam)</span><span>' + a.pct + '%</span></div><div class="ex-area-bar"><i style="width:' + Math.max(0, Math.min(100, a.pct)) + '%"></i></div>';
      ar.appendChild(d);
    });
    var cb = $("#certBox");
    if (r.certificate && r.certificate.status !== "Revoked") {
      cb.hidden = false;
      $("#certText").textContent = "Certificate " + r.certificate.id + ", valid until " + FMT.longDate(r.certificate.validUntil) + ".";
      $("#certView").href = r.certificate.url;
      $("#certLinkedIn").href = FMT.linkedIn({ id: r.certificate.id, course: CFG.COURSE, issued: r.certificate.issued, validUntil: r.certificate.validUntil });
    } else cb.hidden = true;
    var rn = $("#resitNote");
    if (!passed) { rn.hidden = false; rn.textContent = "To sit the exam again, a resit fee of " + CFG.RESIT_FEE + " applies. Please speak to your trainer to arrange it. The area scores above show where to focus."; }
    else rn.hidden = true;
    var db = $("#disputeBox"); db.innerHTML = "";
    if (r.dispute) db.innerHTML = '<div class="ex-note ex-info">Your dispute (' + FMT.esc(r.dispute.ref) + ') has been received. We will reply by email within 5 working days.</div>';
    else if (r.canDispute) db.innerHTML = '<p class="ex-muted">If you believe your result is wrong, you can ask for it to be reviewed until ' + FMT.longDateTime(r.disputeDeadline) + '.</p><a class="ex-btn ex-ghost" href="/dispute/">Dispute this result</a>';
    else if (r.disputeDeadline) db.innerHTML = '<p class="ex-muted">The ' + CFG.DISPUTE_DAYS + '-day period for disputing this result has ended.</p>';
    show("result");
  }
  /* ---------- start up ---------- */
  if (!API.configured) { show("setup"); return; }
  var saved = SES.get();
  if (saved) { show("loading"); lookup(saved, true); } else show("login");
})();

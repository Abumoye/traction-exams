/* Result dispute form. */
(function () {
  var API = window.ExamAPI, FMT = window.ExamFmt, SES = window.ExamSession;
  var $ = function (s) { return document.querySelector(s); };
  var err = $("#dispError");
  function setErr(m) { err.textContent = m || ""; err.hidden = !m; }
  $("#dCode").value = SES.get();
  if (!API.configured) setErr("The dispute service is being set up. Please try again soon.");
  $("#dispForm").addEventListener("submit", function (e) {
    e.preventDefault(); setErr("");
    if (!API.configured) return;
    var btn = $("#dBtn"); btn.disabled = true; btn.textContent = "Sending...";
    API.post({ action: "dispute", code: $("#dCode").value.trim().toUpperCase(), questions: $("#dQuestions").value, details: $("#dDetails").value })
      .then(function (r) {
        btn.disabled = false; btn.textContent = "Send dispute";
        if (!r.ok) return setErr(r.error || "Something went wrong.");
        $("#dRef").textContent = r.ref; $("#dispCard").hidden = true; $("#dispDone").hidden = false; window.scrollTo(0, 0);
      }).catch(function () { btn.disabled = false; btn.textContent = "Send dispute"; setErr("We could not reach the server. Please check your connection and try again."); });
  });
})();

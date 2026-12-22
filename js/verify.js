/* Public certificate verification: shows only name, course, dates and status. */
(function () {
  var API = window.ExamAPI, FMT = window.ExamFmt, CFG = window.EXAM_CONFIG;
  var form = document.getElementById("verifyForm"), input = document.getElementById("certId"), out = document.getElementById("verifyOut");
  function say(html) { out.innerHTML = html; }
  function run(id) {
    id = id.trim().toUpperCase();
    if (!id) return;
    if (!API.configured) { say('<div class="ex-note ex-warn">The verification service is being set up. Please try again soon.</div>'); return; }
    say('<p class="ex-muted">Checking... Please wait. The first check of the day can take up to 30 seconds.</p>');
    API.get({ action: "verify", id: id }).then(function (r) {
      if (!r.ok) return say('<div class="ex-error">' + FMT.esc(r.error || "Something went wrong.") + "</div>");
      if (!r.found) return say('<div class="ex-note ex-warn"><b>No certificate found</b> with the number ' + FMT.esc(id) + '. Please check the number and try again. If you are sure it is correct, contact ' + FMT.esc(CFG.SUPPORT_EMAIL) + ".</div>");
      var cls = r.status === "Valid" ? "ex-b-valid" : (r.status === "Expired" ? "ex-b-expired" : "ex-b-revoked");
      var thanks = r.type === "Appreciation";
      var note = r.status === "Valid" ? (thanks ? "This Certificate of Appreciation is genuine. It does not expire." : "This certificate is genuine and currently valid.")
        : r.status === "Expired" ? "This certificate is genuine but its validity period has ended."
        : "This certificate has been revoked and is no longer valid.";
      say('<div class="ex-card" style="box-shadow:none"><span class="ex-badge ' + cls + '">' + FMT.esc(r.status) + '</span>' +
        '<p style="margin:12px 0 0">' + FMT.esc(note) + '</p>' +
        '<dl class="ex-kv"><dt>Awarded to</dt><dd>' + FMT.esc(r.name) + '</dd><dt>' + (thanks ? "Course facilitated" : "Certification") + '</dt><dd>' + FMT.esc(r.course) + '</dd>' +
        '<dt>Issued by</dt><dd>' + FMT.esc(r.issuer || CFG.ISSUER) + '</dd><dt>Date issued</dt><dd>' + FMT.esc(FMT.longDate(r.issued)) + '</dd>' +
        (r.validUntil ? '<dt>Valid until</dt><dd>' + FMT.esc(FMT.longDate(r.validUntil)) + '</dd>' : '') + '<dt>Certificate no.</dt><dd>' + FMT.esc(r.id) + '</dd></dl></div>');
    }).catch(function () { say('<div class="ex-error">We could not reach the verification service. Please check your connection and try again.</div>'); });
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); run(input.value);
    try { history.replaceState(null, "", "?id=" + encodeURIComponent(input.value.trim().toUpperCase())); } catch (x) {}
  });
  var id = new URLSearchParams(location.search).get("id");
  if (id) { input.value = id; run(id); }
})();

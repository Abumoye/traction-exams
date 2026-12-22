/* Certificate page: draws the certificate from the register, with a QR code to the verification page. */
(function () {
  var API = window.ExamAPI, FMT = window.ExamFmt, CFG = window.EXAM_CONFIG;
  var $ = function (s) { return document.querySelector(s); };
  var msg = $("#certMsg"), area = $("#certArea");
  function showMsg(html) { area.hidden = true; msg.hidden = false; msg.innerHTML = html; }

  function fit() {
    var page = $("#certPage"), wrap = $("#certFit");
    var avail = Math.min(1123, wrap.parentNode.clientWidth);
    var k = avail / 1123;
    page.style.transform = "scale(" + k + ")";
    wrap.style.width = Math.round(1123 * k) + "px";
    wrap.style.height = Math.round(794 * k) + "px";
  }
  /* Long names or titles shrink to fit on one line instead of running off the page. */
  function fitText(el, maxW) {
    el.style.fontSize = "";
    var size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > maxW && size > 20) { size -= 1; el.style.fontSize = size + "px"; }
  }
  window.addEventListener("resize", fit);
  window.addEventListener("beforeprint", function () { var p = $("#certPage"); p.style.transform = "none"; var w = $("#certFit"); w.style.width = "1123px"; w.style.height = "794px"; });
  window.addEventListener("afterprint", fit);

  var id = (new URLSearchParams(location.search).get("id") || "").trim().toUpperCase();
  if (!id) return showMsg("<h1>Certificate</h1><p class=\"ex-muted\">No certificate number was given.</p>");
  if (!API.configured) return showMsg("<h1>Certificate</h1><p class=\"ex-muted\">The certificate service is being set up. Please try again soon.</p>");

  showMsg("<h1>Loading your certificate...</h1><p class=\"ex-muted\">Please wait. The first load of the day can take up to 30 seconds.</p>");
  API.get({ action: "verify", id: id }).then(function (r) {
    if (!r.ok) return showMsg("<h1>Certificate</h1><p class=\"ex-muted\">" + FMT.esc(r.error || "Something went wrong.") + "</p>");
    if (!r.found) return showMsg("<h1>Certificate not found</h1><p class=\"ex-muted\">We could not find a certificate with this number.</p><div class=\"ex-actions\"><a class=\"ex-btn\" href=\"/verify/\">Verify a certificate</a></div>");
    if (r.status === "Revoked") return showMsg("<h1>Certificate revoked</h1><p class=\"ex-muted\">This certificate has been revoked and is no longer valid.</p>");
    $("#cName").textContent = r.name;
    $("#cCourse").textContent = r.course;
    $("#cCourseShort").textContent = String(r.course).replace(/\s*\([^)]*\)\s*$/, "");
    $("#cIssued").textContent = FMT.longDate(r.issued);
    var thanks = r.type === "Appreciation";   /* Certificate of Appreciation (for example for a facilitator): no expiry, no LinkedIn */
    $("#cUntil").textContent = r.validUntil ? FMT.longDate(r.validUntil) : "";
    $("#cUntilRow").hidden = !r.validUntil;
    $("#cSub").textContent = thanks ? "of Appreciation" : "of Achievement";
    if (thanks) $("#cBody").textContent = "in recognition of facilitating the course";
    /* SVG elements have no .hidden property, so the attribute is set directly. */
    if (thanks) { $("#cEmblem").setAttribute("hidden", ""); $("#cSeal").removeAttribute("hidden"); }
    else { $("#cSeal").setAttribute("hidden", ""); $("#cEmblem").removeAttribute("hidden"); }
    $("#linkedBtn").hidden = thanks;
    $("#cId").textContent = r.id;
    var url = CFG.PORTAL_URL + "/verify/?id=" + r.id;
    var qr = qrcode(0, "M"); qr.addData(url); qr.make();
    $("#cQr").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    if (!thanks) $("#linkedBtn").href = FMT.linkedIn(r);
    $("#verifyLink").href = "/verify/?id=" + encodeURIComponent(r.id);
    $("#cStamp").hidden = r.status !== "Expired";
    document.title = "Certificate " + r.id + " | Traction Outsourcing Exams";
    msg.hidden = true; area.hidden = false;
    fitText($("#cName"), 900); fitText($("#cCourse"), 900);
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitText($("#cName"), 900); fitText($("#cCourse"), 900); });
  }).catch(function () { showMsg("<h1>Certificate</h1><p class=\"ex-muted\">We could not reach the certificate service. Please check your connection and try again.</p>"); });

  $("#printBtn").addEventListener("click", function () { window.print(); });
})();

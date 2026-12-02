/* Two practice questions (not part of the exam; nothing is saved or sent). */
(function () {
  var Q = [
    { t: "Practice question: which of these is a colour?", o: ["Table", "Green", "Run", "Door"] },
    { t: "Practice question: how many days are in a week?", o: ["Five", "Six", "Seven", "Eight"] }
  ];
  var $ = function (s) { return document.querySelector(s); };
  var link = $("#practiceLink"); if (!link) return;
  var cur = 0, ans = {}, flags = {};

  function screen(id) {
    document.querySelectorAll("[data-screen]").forEach(function (e) { e.hidden = e.getAttribute("data-screen") !== id; });
    window.scrollTo(0, 0);
  }
  function render() {
    var q = Q[cur];
    $("#pCount").innerHTML = "Practice question " + (cur + 1) + " <small>of " + Q.length + "</small>";
    $("#pBar").style.width = ((cur + 1) / Q.length * 100) + "%";
    $("#pText").textContent = q.t;
    var box = $("#pOptions"); box.innerHTML = "";
    q.o.forEach(function (txt, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "ex-opt"; b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", ans[cur] === i ? "true" : "false");
      b.innerHTML = '<span class="ex-k">' + "ABCD".charAt(i) + '</span><span class="ex-t"></span>';
      b.lastChild.textContent = txt;
      b.addEventListener("click", function () { ans[cur] = i; render(); });
      box.appendChild(b);
    });
    $("#pFlag").setAttribute("aria-pressed", flags[cur] ? "true" : "false");
    $("#pFlag").textContent = flags[cur] ? "Flagged" : "Flag for review";
    $("#pPrev").disabled = cur === 0; $("#pNext").disabled = cur === Q.length - 1;
    var map = $("#pMap"); map.innerHTML = "";
    Q.forEach(function (_, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = i + 1;
      var c = ""; if (ans[i] !== undefined) c += " ex-done"; if (i === cur) c += " ex-cur"; if (flags[i]) c += " ex-flag";
      b.className = c.trim();
      b.addEventListener("click", function () { cur = i; render(); });
      map.appendChild(b);
    });
  }
  link.addEventListener("click", function (e) { e.preventDefault(); cur = 0; ans = {}; flags = {}; render(); screen("practice"); });
  $("#pPrev").addEventListener("click", function () { if (cur > 0) { cur--; render(); } });
  $("#pNext").addEventListener("click", function () { if (cur < Q.length - 1) { cur++; render(); } });
  $("#pFlag").addEventListener("click", function () { flags[cur] = !flags[cur]; render(); });
  $("#pDone").addEventListener("click", function () { screen("rules"); });
})();

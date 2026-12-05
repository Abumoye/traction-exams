/* Five practice questions (not part of the exam; nothing is saved or sent). */
(function () {
  var Q = [
    { t: "Practice question: which of these is a colour?", o: ["Table", "Green", "Run", "Door"] },
    { t: "Practice question: how many days are in a week?", o: ["Five", "Six", "Seven", "Eight"] },
    { t: "Practice question: which of these is a fruit?", o: ["Chair", "Pen", "Shoe", "Mango"] },
    { t: "Practice question: what is 2 + 3?", o: ["Four", "Five", "Six", "Seven"] },
    { t: "Practice question: which of these is used to tell the time?", o: ["Spoon", "Brush", "Clock", "Bucket"] }
  ];
  var $ = function (s) { return document.querySelector(s); };
  var link = $("#practiceLink"); if (!link) return;
  var cur = 0, ans = {}, flags = {}, back = "rules";   // where "Back to EXAMS" goes: the rules page, or the "exam booked" page

  function screen(id) {
    document.querySelectorAll("[data-screen]").forEach(function (e) { e.hidden = e.getAttribute("data-screen") !== id; });
    window.scrollTo(0, 0);
  }
  function render() {
    var q = Q[cur], last = cur === Q.length - 1;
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
    $("#pPrev").disabled = cur === 0;
    $("#pNext").textContent = last ? "Finish practice" : "Next";
    var map = $("#pMap"); map.innerHTML = "";
    Q.forEach(function (_, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = i + 1;
      var c = ""; if (ans[i] !== undefined) c += " ex-done"; if (i === cur) c += " ex-cur"; if (flags[i]) c += " ex-flag";
      b.className = c.trim();
      b.addEventListener("click", function () { cur = i; render(); });
      map.appendChild(b);
    });
  }
  function start() { cur = 0; ans = {}; flags = {}; render(); screen("practice"); }
  link.addEventListener("click", function (e) { e.preventDefault(); back = "rules"; start(); });
  var link2 = $("#practiceLink2"); if (link2) link2.addEventListener("click", function () { back = "notyet"; start(); });
  $("#pPrev").addEventListener("click", function () { if (cur > 0) { cur--; render(); } });
  $("#pNext").addEventListener("click", function () { if (cur < Q.length - 1) { cur++; render(); } else screen("practice-done"); });
  $("#pFlag").addEventListener("click", function () { flags[cur] = !flags[cur]; render(); });
  $("#pDone").addEventListener("click", function () { screen(back); });
  $("#pBackRules").addEventListener("click", function () { screen(back); });
  $("#pAgain").addEventListener("click", start);
})();

/* Shared helpers for the exam portal pages. */
(function () {
  var CFG = window.EXAM_CONFIG;
  var configured = !!CFG.API && CFG.API.indexOf("PASTE_") === -1;

  function request(url, opts) {
    return fetch(url, opts).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    });
  }

  window.ExamAPI = {
    configured: configured,
    get: function (params) {
      return request(CFG.API + "?" + new URLSearchParams(params).toString());
    },
    post: function (body) {
      return request(CFG.API, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(body)
      });
    }
  };

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  window.ExamFmt = {
    longDate: function (iso) {
      var p = String(iso || "").split("-");
      if (p.length !== 3) return iso || "";
      return Number(p[2]) + " " + MONTHS[Number(p[1]) - 1] + " " + p[0];
    },
    longDateTime: function (ms) {
      var d = new Date(ms);
      return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
    },
    esc: function (s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    },
    /* A small marker (no name, no code) that tells tolnigeria.com this browser has submitted the exam, so the exam card on the course page can grey out. */
    markDone: function () {
      try {
        var host = location.hostname, dom = /(^|\.)tolnigeria\.com$/.test(host) ? "; Domain=.tolnigeria.com; Secure" : "";
        document.cookie = "tol_exam_done=1; Max-Age=2592000; Path=/; SameSite=Lax" + dom;
      } catch (e) {}
    },
    linkedIn: function (c) {
      var i = String(c.issued).split("-"), u = String(c.validUntil).split("-");
      var q = [
        "startTask=CERTIFICATION_NAME",
        "name=" + encodeURIComponent(c.course || CFG.COURSE),
        CFG.LINKEDIN_ORG_ID ? "organizationId=" + encodeURIComponent(CFG.LINKEDIN_ORG_ID) : "organizationName=" + encodeURIComponent(CFG.ISSUER),
        "issueYear=" + Number(i[0]), "issueMonth=" + Number(i[1]),
        "expirationYear=" + Number(u[0]), "expirationMonth=" + Number(u[1]),
        "certUrl=" + encodeURIComponent(CFG.PORTAL_URL + "/verify/?id=" + c.id),
        "certId=" + encodeURIComponent(c.id)
      ];
      return "https://www.linkedin.com/profile/add?" + q.join("&");
    }
  };

  /* The access code is deliberately NOT remembered by the browser. Every time the exam page is opened or refreshed the
     candidate must type the code again (the server still lets a started paper resume until its time runs out).
     The old versions kept the code in sessionStorage, so a restored or refreshed tab signed straight back in. */
  try { sessionStorage.removeItem("ex_code"); } catch (e) {}
  window.ExamSession = {
    get: function () { return ""; },
    set: function () {},
    clear: function () {}
  };
})();

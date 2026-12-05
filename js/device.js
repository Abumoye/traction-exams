/* Works out what device the candidate is using and roughly where it is, so the exam team can see it on the
   candidate's row. Nothing here can stop or slow the exam: every step has a short time limit and fails quietly. */
(function () {
  var cache = null, pending = null;

  function parseDevice() {
    var ua = navigator.userAgent || "", uad = navigator.userAgentData || null;
    var touch = navigator.maxTouchPoints || 0;
    var plat = (uad && uad.platform) || navigator.platform || "";
    var os = "Unknown", device = "Desktop";
    if (/iPhone|iPod/.test(ua)) { os = "iOS"; device = "Mobile (iPhone)"; }
    else if (/iPad/.test(ua) || (/Macintosh|MacIntel/.test(ua + plat) && touch > 1)) { os = "iPadOS"; device = "Tablet (iPad)"; }
    else if (/Android/.test(ua)) { os = "Android"; device = /Mobile/.test(ua) ? "Mobile (Android)" : "Tablet (Android)"; }
    else if (/Windows/.test(ua + plat)) { os = "Windows"; device = "Desktop (Windows)"; }
    else if (/Macintosh|MacIntel|Mac OS X|macOS/.test(ua + plat)) { os = "macOS"; device = "Desktop (Mac)"; }
    else if (/CrOS/.test(ua)) { os = "ChromeOS"; device = "Desktop (Chromebook)"; }
    else if (/Linux/.test(ua + plat)) { os = "Linux"; device = "Desktop (Linux)"; }
    var m;
    if (os === "Windows" && (m = /Windows NT (\d+\.\d+)/.exec(ua))) os = m[1] === "10.0" ? "Windows 10/11" : "Windows";
    else if (os === "iOS" && (m = /OS (\d+)[_.]/.exec(ua))) os = "iOS " + m[1];
    else if (os === "Android" && (m = /Android (\d+)/.exec(ua))) os = "Android " + m[1];
    else if (os === "macOS" && (m = /Mac OS X (\d+)[_.](\d+)/.exec(ua))) os = "macOS " + m[1] + "." + m[2];
    var browser = "Unknown";
    if ((m = /(EdgA?|Edg|OPR|SamsungBrowser|Firefox|FxiOS|CriOS)\/(\d+)/.exec(ua))) {
      browser = { Edg: "Edge", EdgA: "Edge", OPR: "Opera", SamsungBrowser: "Samsung Internet", Firefox: "Firefox", FxiOS: "Firefox", CriOS: "Chrome" }[m[1]] + " " + m[2];
    } else if ((m = /Chrome\/(\d+)/.exec(ua))) browser = "Chrome " + m[1];
    else if ((m = /Version\/(\d+).*Safari/.exec(ua))) browser = "Safari " + m[1];
    var sw = (window.screen && screen.width) || 0, sh = (window.screen && screen.height) || 0;
    var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    return { device: device, os: os, browser: browser, screen: sw && sh ? Math.max(sw, sh) + "x" + Math.min(sw, sh) : "", timezone: tz };
  }

  function getJson(url, ms) {
    return new Promise(function (resolve, reject) {
      var done = false, t = setTimeout(function () { if (!done) { done = true; reject(new Error("timeout")); } }, ms);
      fetch(url, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
        if (!done) { done = true; clearTimeout(t); resolve(j); }
      }, function (e) { if (!done) { done = true; clearTimeout(t); reject(e); } });
    });
  }

  /* Approximate place from the internet address. Two services are tried in turn; if both fail we simply record nothing. */
  function lookupLocation() {
    return getJson("https://get.geojs.io/v1/ip/geo.json", 3500).then(function (j) {
      return { ip: j.ip || "", city: j.city || "", region: j.region || "", country: j.country || "" };
    }).catch(function () {
      return getJson("https://ipwho.is/", 3500).then(function (j) {
        if (j && j.success === false) throw new Error("no");
        return { ip: j.ip || "", city: j.city || "", region: j.region || "", country: j.country || "" };
      });
    }).catch(function () { return null; });
  }

  /* Call early (when the rules page shows) so the answer is ready by the time Start is pressed. */
  function prefetch() {
    if (!pending) pending = lookupLocation().then(function (l) { cache = { loc: l }; return cache; });
    return pending;
  }
  function collect() {
    var env = parseDevice();
    return prefetch().then(function (c) { env.loc = c.loc; return env; });
  }

  window.ExamDevice = { prefetch: prefetch, collect: collect, parse: parseDevice };
})();

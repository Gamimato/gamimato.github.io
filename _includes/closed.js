// One person may not release games to the public in Vietnam, so the games do not open there.
// On every page of the site (_layouts/base.html) and, copied in by tools/publish.py, in every game. A
// game holds its own copy, because it also has to work offline. A time zone needs no server and sends nothing.
// Windows can say Bangkok for Vietnam: then the language decides. Every address needs ?why=tolearn, every time.
// Nothing is remembered, so a tester's link without it is closed too.
(() => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const vietnam = /Ho_Chi_Minh|Saigon/.test(zone) || (zone === "Asia/Bangkok" && navigator.languages.some(l => /^vi/i.test(l)));
  const invited = new URLSearchParams(location.search).get("why") === "tolearn";
  document.documentElement.classList.toggle("closed", vietnam && !invited);
  document.documentElement.classList.toggle("invited", vietnam && invited);
})();

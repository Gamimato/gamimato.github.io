// One person may not release games to the public in Vietnam, so the games do not open there.
// On every page of the site (_layouts/base.html) and, copied in by tools/publish.py, in every game. A
// game holds its own copy, because it also has to work offline. A time zone needs no server and sends nothing.
// Windows can say Bangkok for Vietnam: then the language decides. Invited testers get a link that opens one game.
(() => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const vietnam = /Ho_Chi_Minh|Saigon/.test(zone) || (zone === "Asia/Bangkok" && navigator.languages.some(l => /^vi/i.test(l)));
  const item = location.pathname.replace(/(play\/)?(index\.html)?$/, "").split("/").filter(Boolean).pop();
  let invited = new URLSearchParams(location.search).get("why") === "tolearn";
  try {
    const key = "gamimato/invited/" + item;
    if (invited) localStorage.setItem(key, "1");
    invited ||= localStorage.getItem(key) === "1";
  } catch { /* storage is blocked: the link itself still works */ }
  document.documentElement.classList.toggle("closed", vietnam && !invited);
})();

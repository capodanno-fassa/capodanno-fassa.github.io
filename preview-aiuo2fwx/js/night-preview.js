/* Preview copy only: jump to any moment of the night */
(function () {
  if (!document.documentElement.hasAttribute("data-preview")) return;
  const d = document.createElement("details"), s = document.createElement("summary");
  d.style.cssText = "position:fixed;left:94px;bottom:12px;z-index:9999;font:500 12px/1 Inter,sans-serif;color:#fff";
  s.style.cssText = "list-style:none;cursor:pointer;padding:5px 10px;border:1px solid rgba(255,255,255,.4);border-radius:3px;background:rgba(0,0,0,.7)";
  s.textContent = "Test times";
  const box = document.createElement("div");
  box.style.cssText = "position:absolute;left:0;bottom:32px;width:160px;background:rgba(0,0,0,.92);border:1px solid rgba(255,255,255,.3);border-radius:3px";
  for (const [k, label] of [["", "Site"], ["before", "1 hour before"], ["countdown", "Countdown"], ["last", "Last 15 s"], ["midnight", "Midnight"], ["after", "After"]]) {
    const a = document.createElement("a"), q = new URLSearchParams(location.search);
    k ? q.set("night", k) : q.delete("night");
    a.href = location.pathname + (q.size ? "?" + q : "");
    a.textContent = label;
    a.style.cssText = "display:block;padding:12px;text-decoration:none";
    if ((new URLSearchParams(location.search).get("night") || "") === k) a.style.color = "#d9c39a";
    box.append(a);
  }
  d.append(s, box); document.body.append(d);
})();

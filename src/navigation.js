// Native modal dialogs make the rest of the document inert. Keep a single
// navigation landmark in the current top layer, including nested dialogs.
export function installNavigation({ tab, go, back, locked }) {
  const nav = document.getElementById("clubNav");
  const header = document.querySelector("header"),
    tools = header.querySelector(".tools");
  const stack = [],
    dialogs = Array.from(document.querySelectorAll("dialog"));
  const top = () => stack.at(-1);
  let guard = !!history.state?.clubOverlay,
    replacePending = false;
  function paint() {
    const box = top(),
      host =
        box?.id === "letter"
          ? document.getElementById("postBar")
          : box || header;
    if (nav.parentElement !== host) {
      if (host === header) header.insertBefore(nav, tools);
      else if (box.id === "letter")
        host.insertBefore(nav, host.lastElementChild);
      else host.append(nav);
    }
    nav.hidden = !!box && ["login", "cameraSheet"].includes(box.id);
    const selected = tab(box);
    for (const b of nav.children) {
      if (b.dataset.tab === selected) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    }
    // A single same-document entry lets browser Back dismiss the active
    // surface without putting private invitation codes into additional URLs.
    const active = !!box || !document.body.classList.contains("home");
    if (!document.body.className || replacePending) return;
    if (active && !guard) {
      const url = location.href;
      if (location.hash)
        history.replaceState(null, "", location.pathname + location.search);
      history.pushState({ clubOverlay: true }, "", url);
      guard = true;
    } else if (!active && guard && history.state?.clubOverlay) {
      guard = false;
      replacePending = true;
      history.back();
    }
  }
  const observer = new MutationObserver((records) => {
    for (const { target } of records) {
      const idx = stack.indexOf(target);
      if (idx >= 0) stack.splice(idx, 1);
      if (target.open) stack.push(target);
    }
    paint();
  });
  for (const box of dialogs)
    observer.observe(box, { attributes: true, attributeFilter: ["open"] });
  new MutationObserver(paint).observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  nav.onclick = (e) => {
    const button = e.target.closest("[data-tab]");
    if (button && !locked()) go(button.dataset.tab, top());
  };
  addEventListener("popstate", () => {
    if (replacePending) {
      replacePending = false;
      paint();
      return;
    }
    if (!guard) return;
    guard = false;
    if (!locked() || ["login", "cameraSheet"].includes(top()?.id)) back(top());
    queueMicrotask(paint);
  });
  return {
    top,
    paint,
    shouldReloadHash() {
      return !!location.hash && !history.state?.clubOverlay;
    },
  };
}

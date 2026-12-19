(() => {
  "use strict";
  const consentKey = "vector_cookie_choice";
  const validChoice = value => value === "preferences" || value === "necessary";
  const readCookie = (name) => {
    try { return document.cookie.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="))?.slice(name.length + 1) || ""; }
    catch { return ""; }
  };
  const write = (name, value, age) => {
    if (location.protocol === "file:") return;
    try {
      document.cookie = `${name}=${value}; Path=/; Max-Age=${age}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    } catch { /* Storage may be restricted by the browser. */ }
  };
  const readChoice = () => {
    // Local files can have separate storage origins. Keep a same-tab fallback.
    const tabChoice = window.name?.startsWith("vector-consent:") ? window.name.slice("vector-consent:".length) : "";
    if (location.protocol === "file:") {
      if (validChoice(tabChoice)) return tabChoice;
      const linkChoice = new URLSearchParams(location.search).get("vector_consent");
      if (validChoice(linkChoice)) return linkChoice;
    }
    try {
      const saved = localStorage.getItem(consentKey);
      if (validChoice(saved)) return saved;
    } catch { /* Fall back to the cookie or tab. */ }
    const cookie = readCookie(consentKey);
    return validChoice(cookie) ? cookie : validChoice(tabChoice) ? tabChoice : "";
  };
  const saveChoice = (choice, age) => {
    let stored = false;
    try {
      localStorage.setItem(consentKey, choice);
      stored = localStorage.getItem(consentKey) === choice;
    } catch { /* Fall back to the cookie or tab. */ }
    write(consentKey, choice, age);
    if (location.protocol === "file:" || (!stored && readCookie(consentKey) !== choice)) {
      window.name = "vector-consent:" + choice;
    }
  };
  const lifetime = 180 * 24 * 60 * 60;
  const language = document.documentElement.lang === "ar" ? "ar" : "en";
  const ar = language === "ar";
  const text = (en, arabic) => ar ? arabic : en;
  let consent = readChoice();
  if (validChoice(consent)) saveChoice(consent, lifetime);
  if (consent === "preferences") {
    const requested = new URLSearchParams(location.search).get("lang");
    if (requested === "en" || requested === "ar") write("vector_language", requested, lifetime);
  }
  const style = document.createElement("style");
  style.textContent = `
    .vc-panel { position:fixed; z-index:10000; right:1rem; left:auto; bottom:1rem; width:min(350px,calc(100vw - 2rem)); box-sizing:border-box; padding:1.15rem 1.3rem; background:#fffaf1; color:#34291e; border:1px solid #d5c4aa; border-top:4px solid #a64b30; border-radius:14px; box-shadow:0 8px 32px #34291e38; font:400 15px/1.5 system-ui,sans-serif; text-align:start; }
    .vc-panel[hidden] { display:none !important; }
    .vc-panel h2 { margin:0 0 .35rem; font:700 1.25rem/1.3 Georgia,serif; color:inherit; }
    .vc-panel p { margin:0 0 .8rem; color:#55483a; }
    .vc-actions { display:flex; flex-wrap:wrap; gap:.55rem; }
    .vc-panel button, .vc-settings { cursor:pointer; font:600 14px/1.4 system-ui,sans-serif; }
    .vc-panel button { padding:.6rem .9rem; border:1px solid #a64b30; border-radius:8px; background:transparent; color:#78351f; }
    .vc-panel .vc-accept { background:#a64b30; color:white; }
    .vc-panel { transition:box-shadow .22s ease, border-color .22s ease; }
    .vc-panel button, .vc-settings { transition:transform .2s ease, background-color .2s ease, color .2s ease, box-shadow .2s ease; }
    @media (hover:hover) and (pointer:fine) {
      .vc-panel:hover { border-color:#bc8b6d; border-top-color:#a64b30; box-shadow:0 12px 36px #34291e45; }
      .vc-panel button:hover { transform:translateY(-2px); background:#f2e3d2; box-shadow:0 4px 0 #34291e25; }
      .vc-panel .vc-accept:hover { background:#87412c; color:white; }
      .vc-settings:hover { color:#87412c; }
    }
    .vc-panel button:active { transform:translateY(1px); box-shadow:none; }
    @media (prefers-reduced-motion:reduce) {
      .vc-panel, .vc-panel button, .vc-settings { transition:none; }
      .vc-panel button:hover, .vc-panel button:active { transform:none; }
    }
    .vc-panel button:focus-visible, .vc-settings:focus-visible { outline:3px solid #a64b30; outline-offset:3px; }
    .vc-settings { background:none; border:0; color:inherit; text-decoration:underline; padding:.35rem 0; }
    @media print { .vc-panel,.vc-settings { display:none !important; } }
  `;
  document.head.append(style);
  const panel = document.createElement("section");
  panel.className = "vc-panel";
  panel.lang = language;
  panel.dir = ar ? "rtl" : "ltr";
  panel.setAttribute("aria-labelledby", "vc-title");
  panel.innerHTML = `<h2 id="vc-title">${text("Cookies", "ملفات تعريف الارتباط")}</h2>
    <p>${text("We use essential cookies for dashboard access and your choice. Allow optional cookies to remember your language.", "يستخدم Vector ملف تعريف ارتباط ضروريًا للوصول إلى لوحة التحكم الخاصة وتذكر اختيارك. وبإذنك يمكننا تذكر لغتك المفضلة أيضًا. لا نستخدم ملفات تعريف ارتباط للتحليلات أو الإعلانات.")}</p>
    <div class="vc-actions"></div>`;
  const actions = panel.querySelector(".vc-actions");
  const settings = document.createElement("button");
  settings.type = "button";
  settings.className = "vc-settings";
  settings.textContent = text("Cookie settings", "إعدادات ملفات تعريف الارتباط");
  const choose = (choice) => {
    consent = choice;
    saveChoice(choice, lifetime);
    if (location.protocol === "file:") {
      try {
        const url = new URL(location.href);
        url.searchParams.set("vector_consent", choice);
        history.replaceState(history.state, "", url);
      } catch { /* The same-tab fallback remains available. */ }
    }
    if (choice === "preferences") write("vector_language", language, lifetime);
    else write("vector_language", "", 0);
    panel.hidden = true;
    settings.focus({ preventScroll:true });
  };
  for (const [label, choice] of [[text("Allow cookies", "السماح بملفات تعريف الارتباط"), "preferences"], [text("Necessary only", "الضرورية فقط"), "necessary"]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    if (choice === "preferences") button.className = "vc-accept";
    button.addEventListener("click", () => choose(choice));
    actions.append(button);
  }
  settings.addEventListener("click", () => { panel.hidden = false; panel.querySelector("button").focus(); });
  panel.addEventListener("keydown", e => { if (e.key === "Escape" && readChoice()) { panel.hidden = true; settings.focus({ preventScroll:true }); } });
  const footer = document.querySelector(".footer-bottom") || document.querySelector("footer") || document.body;
  footer.append(settings);
  panel.hidden = consent === "preferences" || consent === "necessary";
  document.body.append(panel);
  // File URLs may isolate storage and reset window.name between documents.
  // Carry the choice only to sibling Vector files in the same directory.
  if (location.protocol === "file:") {
    const carryChoice = event => {
      const link = event.target?.closest?.("a[href]");
      if (!link || !validChoice(consent)) return;
      try {
        const target = new URL(link.href, location.href);
        const here = new URL(location.href);
        const directory = path => path.slice(0, path.lastIndexOf("/") + 1);
        if (target.protocol !== "file:" || directory(target.pathname) !== directory(here.pathname) || target.pathname === here.pathname) return;
        target.searchParams.set("vector_consent", consent);
        link.href = target.href;
      } catch { /* Leave unsupported links unchanged. */ }
    };
    document.addEventListener("click", carryChoice, true);
    document.addEventListener("auxclick", carryChoice, true);
  }
  window.addEventListener("storage", event => {
    if (event.key === consentKey) {
      consent = readChoice();
      panel.hidden = validChoice(consent);
    }
  });
})();

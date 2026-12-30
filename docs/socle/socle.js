/* Socle commun des démos : langue, thème et animations. Ne pas modifier par projet. */
(function () {
  const root = document.documentElement;
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* stockage bloqué */ } };
  const calme = matchMedia("(prefers-reduced-motion: reduce)");

  window.Socle = {
    get lang() { return root.dataset.lang; },
    t: (fr, en) => (root.dataset.lang === "en" ? en : fr),
    nombre: (n, d = 0) => n.toLocaleString(root.dataset.lang === "en" ? "en-GB" : "fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }),
    /* Motion si présent et si le visiteur accepte le mouvement ; sinon null. */
    get motion() { return window.Motion && !calme.matches ? window.Motion : null; },
    onLang(fn) { document.addEventListener("socle:langue", fn); },
  };

  function attributs() {
    const en = root.dataset.lang === "en";
    document.querySelectorAll("[data-label-fr]").forEach((n) => n.setAttribute("aria-label", en ? n.dataset.labelEn : n.dataset.labelFr));
    document.title = en ? root.dataset.titleEn : root.dataset.titleFr;
  }
  document.querySelector("[data-langue]").addEventListener("click", () => {
    const l = root.dataset.lang === "en" ? "fr" : "en";
    root.dataset.lang = l; root.lang = l; keep("lang", l);
    attributs();
    document.dispatchEvent(new Event("socle:langue"));
  });
  document.querySelector("[data-theme-bouton]").addEventListener("click", () => {
    const th = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = th; keep("theme", th);
  });
  attributs();
})();

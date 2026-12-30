/* Démo BI Agent Investigator : règles fixes appliquées aux indicateurs de donnees.js, sans serveur ni IA. */
(function () {
  const D = window.DEMO, S = window.Socle, $ = (s) => document.querySelector(s);
  const el = (tag, texte, attrs = {}) => { const n = document.createElement(tag); if (texte != null) n.textContent = texte; Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const L = (p) => S.t(p[0], p[1]);

  const JEUX = { complet: ["Complètes", "Complete"], exercice: ["Quelques coûts manquent", "Some costs are missing"], sans_couts: ["Aucun coût", "No costs"] };
  const AXES = { Categorie: ["Catégorie", "Category"], Ville: ["Ville du client", "Customer city"], Segment: ["Taille du client", "Customer size"], Canal: ["Canal de vente", "Sales channel"], Commercial: ["Commercial", "Salesperson"] };
  const MOTS = {
    Ordinateurs: ["Ordinateurs", "Computers"], Ecrans: ["Écrans", "Monitors"], Telephonie: ["Téléphonie", "Phones"], Imprimantes: ["Imprimantes", "Printers"], Accessoires: ["Accessoires", "Accessories"],
    TPE: ["Très petites entreprises", "Very small businesses"], PME: ["Petites et moyennes entreprises", "Small and medium businesses"], "Grand compte": ["Grands comptes", "Large accounts"],
    Direct: ["Vente directe", "Direct sales"], Web: ["Web", "Web"], Partenaire: ["Partenaires", "Partners"], "": ["Non renseigné", "Not filled in"],
  };
  const NC = ["Non calculable", "Cannot be calculated"], EXAMINER = ["À examiner", "To examine"];

  const etat = { jeu: "complet", mois: "2026-04", axe: "Categorie" };
  const avant = (m) => `${+m.slice(0, 4) - 1}${m.slice(4)}`;
  const lire = (m) => D.jeux[etat.jeu].mois[m];
  const loc = () => (S.lang === "en" ? "en-GB" : "fr-FR");
  const nomMois = (m, options = { month: "long", year: "numeric" }) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString(loc(), { ...options, timeZone: "UTC" });
  const moins = (t) => t.replace("-", "−");
  const euros = (c) => { const n = Math.round(c / 100); return S.lang === "en" ? `${n < 0 ? "−" : ""}€${S.nombre(Math.abs(n))}` : `${moins(S.nombre(n))}\u00a0€`; };
  const signe = (c) => (c > 0 ? "+" : "") + euros(c);
  const pct = (x, d = 1) => moins(S.nombre(100 * x, d)) + S.t("\u00a0%", "%");
  const remise = (x) => x.remises / (x.facture + x.remises);
  const part = (x) => x.grosse.ca / x.facture;
  const libelle = (v) => (MOTS[v] ? L(MOTS[v]) : /^V\d+$/.test(v) ? S.t(`Commercial ${+v.slice(1)}`, `Salesperson ${+v.slice(1)}`) : v);

  function signaux(m) {
    const a = lire(m), b = lire(avant(m));
    return {
      remise: remise(a) - remise(b) >= 0.05,
      cout: a.coutCatalogue != null && a.coutCatalogue - b.coutCatalogue >= 0.05,
      commande: part(a) >= 0.1,
      retours: a.retours >= 2 * b.retours && a.retours > 15,
    };
  }

  function choix(hote, groupe, options, choisi, change) {
    const box = $(hote); box.querySelectorAll("label").forEach((n) => n.remove());
    options.forEach((o) => {
      const lab = el("label", null, { class: o.classe || "" }), inp = el("input", null, { type: "radio", name: groupe, value: o.id });
      if (o.nom) inp.setAttribute("aria-label", o.nom);
      inp.checked = o.id === choisi; inp.addEventListener("change", () => change(o.id));
      lab.append(inp, ...(o.contenu || [el("span", o.texte)])); box.append(lab);
    });
  }

  function dessinerMois(anime) {
    const max = Math.max(...D.mois.flatMap((m) => [lire(m).net, lire(avant(m)).net]));
    choix("#mois", "mois", D.mois.map((m) => {
      const a = lire(m).net, b = lire(avant(m)).net, zone = el("span", null, { class: "zone" }), barre = el("i"), trait = el("b");
      barre.style.height = `${100 * a / max}%`; trait.style.bottom = `calc(${100 * b / max}% - 1px)`; zone.append(barre, trait);
      const signale = Object.values(signaux(m)).some(Boolean);
      return { id: m, classe: signale ? "signale" : "", contenu: [zone, el("span", nomMois(m, { month: innerWidth < 620 ? "narrow" : "short" }))],
        nom: `${nomMois(m)}, ${euros(a)}, ${S.t("un an avant", "a year earlier")} ${euros(b)}${signale ? `, ${L(EXAMINER).toLowerCase()}` : ""}` };
    }), etat.mois, (id) => { etat.mois = id; afficher(); });
    if (anime && S.motion) document.querySelectorAll("#mois .zone i").forEach((n, i) => S.motion.animate(n, { scaleY: [0, 1] }, { duration: 0.35, delay: i * 0.025 }));
  }

  function afficher() {
    const m = etat.mois, a = lire(m), b = lire(avant(m)), s = signaux(m), nb = a.lignes - a.lignesConnues;
    const varNet = a.net / b.net - 1, sens = varNet >= 0 ? S.t("montent", "are up") : S.t("baissent", "are down"), taux = pct(Math.abs(varNet));
    let titre, texte, reserve = null;
    if (s.remise) {
      titre = a.marge == null ? S.t(`Les ventes montent de ${taux}, avec un taux de remise multiplié par quatre`, `Sales are up ${taux}, with a discount rate four times higher`)
        : nb ? S.t(`Les ventes montent de ${taux}, mais la marge totale ne peut pas être calculée`, `Sales are up ${taux}, but the total margin cannot be calculated`)
        : S.t(`Les ventes montent de ${taux}, et la marge devient négative`, `Sales are up ${taux}, and the margin turns negative`);
      texte = S.t(`Le taux de remise passe de ${pct(remise(b))} à ${pct(remise(a))}. ${S.nombre(a.unites)} unités sont vendues, contre ${S.nombre(b.unites)} un an plus tôt.`, `The discount rate goes from ${pct(remise(b))} to ${pct(remise(a))}. ${S.nombre(a.unites)} units are sold, against ${S.nombre(b.unites)} a year earlier.`);
      if (s.cout) texte += S.t(` En même temps, le coût monte de ${pct(b.coutCatalogue, 0)} à ${pct(a.coutCatalogue, 0)} du prix catalogue. Les produits sont donc vendus à ${pct(1 - remise(a), 0)} de ce prix, sous leur coût.`, ` At the same time, the cost rises from ${pct(b.coutCatalogue, 0)} to ${pct(a.coutCatalogue, 0)} of the list price. Products are therefore sold at ${pct(1 - remise(a), 0)} of that price, below cost.`);
      reserve = S.t("Pourquoi la remise a été accordée, ni si la hausse des ventes vient d'elle. Il faut le demander à la direction commerciale.", "Why the discount was granted, or whether it caused the rise in sales. The sales management has to be asked.");
    } else if (s.commande) {
      const sans = (a.net - a.grosse.ca) / b.net - 1;
      titre = S.t(`Les ventes ${sens} de ${taux}, surtout grâce à une seule commande`, `Sales ${sens} ${taux}, mostly because of a single order`);
      texte = S.t(`Une commande de ${euros(a.grosse.ca)} comprend ${a.grosse.unites} ordinateurs du même modèle, sur ${a.grosse.lignes} lignes identiques. Elle pèse ${pct(part(a))} des ventes facturées. Sans elle, les ventes nettes varient de ${sans > 0 ? "+" : ""}${pct(sans)} sur un an.`, `One order of ${euros(a.grosse.ca)} includes ${a.grosse.unites} computers of the same model, on ${a.grosse.lignes} identical lines. It makes up ${pct(part(a))} of invoiced sales. Without it, net sales change by ${sans > 0 ? "+" : ""}${pct(sans)} over the year.`);
      reserve = S.t("Si la seconde ligne est une vraie demande ou une saisie en double, ni si une telle commande se répétera. Il faut le vérifier avant de s'en servir pour une prévision.", "Whether the second line is a real request or was entered twice, or whether such an order will happen again. This has to be checked before using it in a forecast.");
    } else if (s.retours) {
      const [cat, nbCat] = a.retoursCategorie, [origine, nbOrigine] = a.retoursOrigine[0];
      titre = S.t(`Les retours passent de ${b.retours} à ${a.retours} unités`, `Returns go from ${b.retours} to ${a.retours} units`);
      texte = S.t(`${nbCat} des ${a.retours} unités rendues sont des écrans, dont ${nbOrigine} vendus en ${nomMois(origine)}. Les remboursements atteignent ${euros(a.remboursements)}, contre ${euros(b.remboursements)} un an plus tôt.`, `${nbCat} of the ${a.retours} returned units are ${libelle(cat).toLowerCase()}, ${nbOrigine} of them sold in ${nomMois(origine)}. Refunds reach ${euros(a.remboursements)}, against ${euros(b.remboursements)} a year earlier.`);
      reserve = S.t("Que les écrans étaient défectueux. Les données donnent la date et le montant du retour, pas son motif.", "That the monitors were faulty. The data gives the date and amount of each return, not its reason.");
    } else {
      titre = S.t(`Les ventes ${sens} de ${taux}, sans signal particulier`, `Sales ${sens} ${taux}, with nothing flagged`);
      texte = S.t("La remise, le coût, la taille des commandes et les retours restent sous les seuils de cette page.", "Discount, cost, order size and returns stay below this page's thresholds.");
      if (m.endsWith("-12")) texte += S.t(" Les ventes sont hautes, mais elles l'étaient aussi en décembre dernier : comparer à novembre serait trompeur.", " Sales are high, but they were last December too: comparing with November would be misleading.");
    }
    $("#titre").textContent = titre; $("#texte").textContent = texte;
    const blocs = [];
    if (reserve) blocs.push(el("h3", S.t("Ce que les chiffres ne disent pas", "What the figures do not say")), el("p", reserve));
    if (a.marge == null) blocs.push(el("h3", S.t("Marge non calculable", "Margin cannot be calculated")), el("p", S.t("Aucun coût n'est fourni. Les objectifs de marge existent dans les données, mais un objectif n'est pas un résultat.", "No cost is provided. The data does contain margin targets, but a target is not a result.")));
    else if (nb) blocs.push(el("h3", S.t("Marge totale non calculable", "Total margin cannot be calculated")), el("p", S.t(`Le coût manque sur ${nb} lignes de vente sur ${a.lignes}. La marge partielle porte sur les autres lignes et leurs retours, soit ${pct(a.caConnu / a.facture)} des ventes facturées.`, `The cost is missing on ${nb} of ${a.lignes} sales lines. The partial margin covers the other lines and their returns, or ${pct(a.caConnu / a.facture)} of invoiced sales.`)));
    $("#reserve").replaceChildren(...blocs);
    dessinerPreuves(a, b, s, nb); dessinerEcart(a, b);
  }

  function dessinerPreuves(a, b, s, nb) {
    const court = { month: "short", year: "numeric" };
    $("#colAvant").textContent = nomMois(avant(etat.mois), court); $("#colMois").textContent = nomMois(etat.mois, court);
    const ratio = (x) => (x.coutCatalogue == null ? null : pct(x.coutCatalogue, 0));
    const lignes = [
      [["Ventes nettes", "Net sales"], euros(b.net), euros(a.net)],
      ...(nb ? [[["Marge totale", "Total margin"], null, null]] : []),
      ...(a.marge != null ? [[nb ? ["Marge partielle", "Partial margin"] : ["Marge", "Margin"], euros(b.marge), euros(a.marge), a.marge < 0]] : []),
      [["Taux de remise", "Discount rate"], pct(remise(b)), pct(remise(a)), s.remise],
      [["Coût rapporté au prix catalogue", "Cost as a share of list price"], ratio(b), ratio(a), s.cout],
      [["Unités vendues", "Units sold"], S.nombre(b.unites), S.nombre(a.unites)],
      [["Part de la plus grosse commande", "Share of the largest order"], pct(part(b)), pct(part(a)), s.commande],
      [["Unités retournées", "Units returned"], S.nombre(b.retours), S.nombre(a.retours), s.retours],
    ];
    $("#preuves tbody").replaceChildren(...lignes.map(([nom, x, y, signal]) => {
      const tr = el("tr", null, { class: signal ? "signal" : "" }), th = el("th", L(nom), { scope: "row" });
      if (signal) th.append(el("small", L(EXAMINER)));
      tr.append(th, ...[x, y].map((v) => el("td", v ?? L(NC), { class: v == null ? "n mot" : "n" }))); return tr;
    }));
  }

  function dessinerEcart(a, b) {
    const total = a.net - b.net, x = a.axes[etat.axe], y = b.axes[etat.axe];
    $("#titreEcart").textContent = S.t(`D'où viennent les ${signe(total)} de ventes nettes en ${nomMois(etat.mois)} ?`, `Where does the ${signe(total)} in net sales come from in ${nomMois(etat.mois)}?`);
    const parts = [...new Set([...Object.keys(x), ...Object.keys(y)])].map((k) => [k, (x[k] || 0) - (y[k] || 0)]).sort((p, q) => q[1] - p[1]);
    const bas = Math.min(0, ...parts.map((p) => p[1])), haut = Math.max(0, ...parts.map((p) => p[1])), etendue = haut - bas || 1, zero = 100 * -bas / etendue;
    const ul = $("#contributions"); ul.style.setProperty("--zero", `${zero}%`);
    ul.replaceChildren(...parts.map(([k, v]) => {
      const li = el("li", null, { class: v < 0 ? "moins" : "" }), barre = el("span", null, { class: "barre", "aria-hidden": "true" }), i = el("i");
      i.style.width = `${100 * Math.abs(v) / etendue}%`; i.style.left = `${v < 0 ? zero - 100 * -v / etendue : zero}%`; barre.append(i);
      li.append(el("span", libelle(k)), barre, el("span", signe(v), { class: "n" })); return li;
    }), (() => { const li = el("li", null, { class: "total" }); li.append(el("span", S.t("Écart total", "Total gap")), el("span"), el("span", signe(total), { class: "n" })); return li; })());
  }

  function tout(anime) {
    choix("#jeux", "jeu", Object.keys(JEUX).map((id) => ({ id, texte: L(JEUX[id]) })), etat.jeu, (id) => { etat.jeu = id; dessinerMois(false); afficher(); });
    choix("#axes", "axe", Object.keys(AXES).map((id) => ({ id, texte: L(AXES[id]) })), etat.axe, (id) => { etat.axe = id; dessinerEcart(lire(etat.mois), lire(avant(etat.mois))); });
    dessinerMois(anime); afficher();
  }
  S.onLang(() => tout(false));
  matchMedia("(max-width: 619px)").addEventListener("change", () => dessinerMois(false));
  tout(true);
})();

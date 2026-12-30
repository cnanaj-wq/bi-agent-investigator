"""Génère docs/donnees.js, les données de la démo web, à partir des CSV du dépôt.

    python scripts/generer_demo.py

Calcule les indicateurs des 12 derniers mois et de l'année précédente avec les règles de docs/KPI.md,
pour trois jeux : complet, exercice (coûts manquants, doublon) et sans coûts. Le script s'arrête si les
36 mois du jeu complet ne retrouvent pas, au centime, le contrôle kpi_mensuels_controle_python.csv.
Python 3.12+, bibliothèque standard uniquement.
"""
import csv
import json
from collections import Counter, defaultdict
from decimal import Decimal
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
JEUX = {"complet": "90_corrige_prive/reference_propre", "exercice": "01_donnees_exercice", "sans_couts": "02_test_sans_couts"}
AXES = ["Categorie", "Ville", "Segment", "Canal", "Commercial"]
MOIS = [f"{2025 + (9 + n) // 12}-{(9 + n) % 12 + 1:02}" for n in range(12)]


def lire(chemin: str) -> list[dict]:
    with (RACINE / chemin).open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f, delimiter=";"))


def cents(texte: str) -> int:
    return int(Decimal(texte) * 100)


def annee_avant(mois: str) -> str:
    return f"{int(mois[:4]) - 1}{mois[4:]}"


def charger(dossier: str) -> tuple[dict[str, dict], list[dict], int]:
    """Ventes par identifiant (doublons stricts retirés et comptés) et retours, avec leurs axes d'analyse."""
    produits = {p["ProduitID"]: p for p in lire(f"{dossier}/produits.csv")}
    clients = {c["ClientID"]: c for c in lire(f"{dossier}/clients.csv")}
    ventes, doublons = {}, 0
    for v in lire(f"{dossier}/ventes.csv"):
        if v["LigneID"] in ventes:
            assert ventes[v["LigneID"]]["brut"] == v, "même identifiant, valeurs différentes"
            doublons += 1
            continue
        client = clients[v["ClientID"]]
        cout = v.get("CoutVenduHT")
        ventes[v["LigneID"]] = {
            "brut": v, "mois": v["DateVente"][:7], "commande": v["CommandeID"], "unites": int(v["Quantite"]),
            "ca": cents(v["CAFactureHT"]), "remise": cents(v["RemiseHT"]), "cout": cents(cout) if cout else None,
            "produit": produits[v["ProduitID"]]["Produit"], "Categorie": produits[v["ProduitID"]]["Categorie"],
            "Ville": client["Ville"], "Segment": client["Segment"], "Canal": v["Canal"], "Commercial": v["CommercialID"],
        }
    retours = [{"mois": r["DateRetour"][:7], "vente": ventes[r["LigneID"]], "unites": int(r["QuantiteRetournee"]),
                "montant": cents(r["RemboursementHT"]), "cout": cents(r["CoutRecupereHT"]) if "CoutRecupereHT" in r else None}
               for r in lire(f"{dossier}/retours.csv")]
    return ventes, retours, doublons


def mesurer(ventes: dict, retours: list, mois: str) -> dict:
    lignes = [v for v in ventes.values() if v["mois"] == mois]
    rendus = [r for r in retours if r["mois"] == mois]
    facture, rembourse = sum(v["ca"] for v in lignes), sum(r["montant"] for r in rendus)
    connues = [v for v in lignes if v["cout"] is not None]
    # Marge partielle : lignes de vente au coût connu, moins les retours rattachés à une vente au coût connu.
    rendus_connus = [r for r in rendus if r["vente"]["cout"] is not None]
    marge = (sum(v["ca"] - v["cout"] for v in connues) - sum(r["montant"] - r["cout"] for r in rendus_connus)) if connues else None
    par_commande = defaultdict(int)
    for v in lignes:
        par_commande[v["commande"]] += v["ca"]
    grosse = max(par_commande.values())
    contenu = [v for v in lignes if par_commande[v["commande"]] == grosse]
    axes = {}
    for axe in AXES:
        total = defaultdict(int)
        for v in lignes:
            total[v[axe]] += v["ca"]
        for r in rendus:
            total[r["vente"][axe]] -= r["montant"]
        axes[axe] = dict(sorted(total.items()))
        assert sum(total.values()) == facture - rembourse
    catalogue_connu = sum(v["ca"] + v["remise"] for v in connues)
    return {
        "facture": facture, "remises": sum(v["remise"] for v in lignes), "remboursements": rembourse,
        "net": facture - rembourse, "marge": marge, "lignes": len(lignes), "lignesConnues": len(connues),
        "caConnu": sum(v["ca"] for v in connues), "netConnu": sum(v["ca"] for v in connues) - sum(r["montant"] for r in rendus_connus),
        "coutCatalogue": round(sum(v["cout"] for v in connues) / catalogue_connu, 6) if connues else None,
        "commandes": len(par_commande), "unites": sum(v["unites"] for v in lignes),
        "retours": sum(r["unites"] for r in rendus),
        "retoursCategorie": Counter(r["vente"]["Categorie"] for r in rendus).most_common(1)[0] if rendus else None,
        "retoursOrigine": Counter(r["vente"]["mois"] for r in rendus if r["vente"]["Categorie"] == "Ecrans").most_common(1),
        "grosse": {"ca": grosse, "unites": sum(v["unites"] for v in contenu), "lignes": len(contenu),
                   "identiques": len({(v["produit"], v["unites"], v["ca"]) for v in contenu}) == 1}, "axes": axes,
    }


def controler(ventes: dict, retours: list) -> int:
    controle = lire("90_corrige_prive/kpi_mensuels_controle_python.csv")
    for c in controle:
        m = mesurer(ventes, retours, c["Mois"])
        attendu = [cents(c["CAFactureHT"]), cents(c["RemisesHT"]), cents(c["RemboursementsHT"]), cents(c["CANetHT"]),
                   cents(c["MargeBruteEUR"]), int(c["Commandes"]), int(c["UnitesVendues"]), int(c["UnitesRetournees"])]
        obtenu = [m[k] for k in ("facture", "remises", "remboursements", "net", "marge", "commandes", "unites", "retours")]
        if obtenu != attendu:
            raise SystemExit(f"{c['Mois']} : calculé {obtenu}, contrôle {attendu}")
    return len(controle)


def main() -> None:
    jeux, controles = {}, 0
    for nom, dossier in JEUX.items():
        ventes, retours, doublons = charger(dossier)
        if nom == "complet":
            controles = controler(ventes, retours)
        jeux[nom] = {
            "doublons": doublons,
            "sansCout": sum(v["cout"] is None for v in ventes.values()),
            "sansCommercial": sum(not v["Commercial"] for v in ventes.values()),
            "mois": {m: mesurer(ventes, retours, m) for m in [*map(annee_avant, MOIS), *MOIS]},
        }
        jeux[nom]["lignes"] = len(ventes)
    (RACINE / "docs" / "donnees.js").write_text(
        "// Généré par scripts/generer_demo.py : ne pas modifier à la main. Montants en centimes.\n"
        f"window.DEMO = {json.dumps({'mois': MOIS, 'jeux': jeux}, ensure_ascii=False, separators=(',', ':'))};\n",
        encoding="utf-8", newline="\n")
    print(f"{controles} mois identiques au contrôle, 3 jeux écrits")


if __name__ == "__main__":
    main()

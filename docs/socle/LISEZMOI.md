# Modèle de démo

Ce dossier contient tout ce qui est commun aux démos : couleurs, polices, boutons, tableaux, langue, thème et animations. Il se copie tel quel d'un projet à l'autre.

## Créer une nouvelle démo

1. Copier `socle/`, `index.html`, `demo.css`, `demo.js` et `.nojekyll` dans le dossier du site du projet.
2. Écrire un script qui génère `donnees.js` à partir des résultats du projet, comme `scripts/generer_demo.py`. Aucun chiffre ne se saisit à la main.
3. Dans `index.html`, garder l'en-tête, le bandeau et le pied. Remplacer les textes et les sections.
4. Dans `demo.js` et `demo.css`, remplacer le calendrier par l'interaction propre au projet.

## Ce que chaque démo garde

- Un titre qui énonce le problème, puis une interaction visible dès le premier écran.
- Un bandeau qui dit si les données sont synthétiques ou publiques, et si la page rejoue des mesures.
- Une section sur les limites.
- Chaque texte en français et en anglais, avec `<span lang="fr">` et `<span lang="en">`.
- Aucun appel réseau : la règle de sécurité de la page les bloque.

## Fonctions du socle

| Fonction | Rôle |
|---|---|
| `Socle.t(fr, en)` | Texte dans la langue affichée |
| `Socle.nombre(n, décimales)` | Nombre au format de la langue |
| `Socle.motion` | Bibliothèque Motion, ou `null` si le visiteur limite les animations |
| `Socle.onLang(fn)` | Redessine la page au changement de langue |

## Contrôles avant publication

- Chaque situation proposée affiche le chiffre de sa source.
- Français, anglais, thème clair et thème sombre.
- Clavier seul, puis largeur de 375 px sans défilement horizontal.
- Console du navigateur vide.

Polices IBM Plex sous licence OFL (`fonts/OFL.txt`). Motion sous licence MIT (`vendor/LICENSE.md`).

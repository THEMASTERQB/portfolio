# Portfolio BTS SIO SISR — site statique avec mode admin
Test en local : `python3 -m http.server 8000` puis http://localhost:8000 (le mode admin demande https ou localhost).

## Mode visiteur / mode admin
- **Visiteur** : lecture seule. Il voit `js/data.js` + `js/published.js`, rien d'autre.
- **Admin** : lien « Espace admin » en bas de page. Au 1er clic, choisis un mot de passe : le site affiche un code → colle-le dans `js/data.js` (`const ADMIN_HASH='…'`). Ensuite le mot de passe est demandé à chaque connexion.
- En admin, les textes (pointillés bleus) se modifient en cliquant dessus ; boutons « + Ajouter » / « Supprimer » (projets, expériences, formations, compétences) ; barre en bas : Paramètres (nom, e-mail, CV, photo, liens réseaux), Exporter, Réinitialiser, Quitter. La veille (actualiser, fiches, favoris, sources) et le tableau BTS ne s'éditent qu'en admin.

## Publier tes modifications
Tes modifications restent dans TON navigateur tant que tu n'as pas publié. Clique sur **Exporter** → tu télécharges `published.js` → remplace `js/published.js` sur ton site (avec les images dans `img/` et les documents dans `docs/`).

## Sécurité (honnêtement)
Le site est statique : le mot de passe est vérifié dans le navigateur, ce n'est pas une barrière absolue. Mais un visiteur qui le contournerait ne modifierait que sa propre copie locale : le site publié ne change que si tu déposes un nouveau `published.js`. Choisis un mot de passe long.

## Veille
Flux RSS via api.rss2json.com ; sources modifiables en admin ; erreurs affichées par source.
## Déploiement
Copie le dossier sur Nginx/Apache, GitHub Pages ou Netlify.

# Site IT Open Academy

Site de 93 pages, en français, fait avec Astro. Pas de base de données, pas de compte à gérer.

## Voir le site sur votre ordinateur

Il faut Node.js (version 22.23.4 ou plus récente). Dans ce dossier :

1. `npm install` (une seule fois)
2. `npm run build` : fabrique le site dans le dossier `dist`
3. `npm run preview` : ouvre l'adresse http://localhost:4322/

Pendant que vous modifiez des textes : `npm run dev`, puis http://localhost:4321/

## Changer le contenu

| Je veux changer… | Fichier |
| --- | --- |
| Une formation (heures, niveau, programme…) | `data/formations.json` |
| Un parcours | `data/parcours.json` |
| Une certification | `data/certifications.json` |
| Les besoins des entreprises | `data/entreprises.json` |
| Les textes des pages | `data/textes.json` et `data/textes-pages.json` |
| Les packs (quelles formations vont ensemble) | `data/packs.json` ; les heures se calculent seules |
| Les noms courts et les photos des domaines | `src/lib/domaines.ts` |
| Les logos et les icônes | `src/assets/icones/`, puis `node scripts/icones.mjs` ; pour la version 3D : `node scripts/icones3d.mjs` (une minute, demande Python avec Playwright) |
| Une photo | le fichier dans `src/assets/`, puis `src/lib/photos.ts` |
| L'adresse du site | `site.config.mjs` |

Gardez les guillemets et les virgules. Après un changement, lancez `npm run build` : une erreur dans un fichier arrête la fabrication et s'affiche.

## Vérifier

- `npm test` : contrôle les données et les pages fabriquées (faire `npm run build` avant).
- `python tests/navigateur/pages.py` : 18 pages sur portable, iPhone et Android (débordement, contraste, zones à toucher, erreurs).
- `python tests/navigateur/gestes.py` : menus, recherche, filtres, orientation, devis.
- `python tests/navigateur/icones3d.py` : les icônes 3D jouent une fois, puis s'arrêtent.

Ces deux contrôles demandent Python avec Playwright, et le site ouvert avec `npm run preview`.

## Mettre en ligne (Vercel)

`vercel.json` règle tout : Astro, redirections et en-têtes. L'adresse du site est dans `site.config.mjs`.
Le site est caché des moteurs de recherche (`X-Robots-Tag`) tant que les mentions légales sont incomplètes.

## Apparence

`docs/systeme-design.md` : couleurs, formes, icônes, mouvement, versions portable, iPhone et Android.

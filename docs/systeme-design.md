# Le système de design « IO »

Une seule source : `src/styles/global.css`. Chaque page n'ajoute que sa mise en page.

## L'idée

Le logo devient l'interface. Le « i » est une barre d'avancée, son point est un bouton, le « D » est une fenêtre.
On retrouve ces trois formes partout : photos, boutons, étapes, parcours, orientation.

## Couleurs (celles du logo)

| Variable | Rôle |
| --- | --- |
| `--nuit` | texte, bouton secondaire, sections sombres |
| `--orange` | action principale et avancée. Jamais en petit texte sur blanc : prendre `#c4560f` |
| `--brume`, `--peche` | fonds clairs |
| `--ligne`, `--bord` | traits, bords de champs |
| `--doux`, `--doux-nuit` | texte secondaire sur clair, sur sombre |

Sur un fond orange, le texte est bleu nuit.

## Texte

Titres : Red Hat Display. Texte : Red Hat Text. Deux fichiers de police, hébergés sur le site.
Titres courts, une phrase d'explication au plus. Pas de petites étiquettes en capitales.

## Mouvement

Il montre une avancée ou un changement de lieu, rien d'autre :
le lecteur de l'accueil (avec pause), les parcours et les étapes qui se dessinent, la carte qui devient le titre de la page.
Tout s'arrête si le visiteur a choisi « réduire les animations ».

## Icônes et logos

- **Icônes 3D** (`Icone3D.astro`) : pour reconnaître un domaine, un parcours ou une étape. L'objet est le « D » du logo.
  Faites avec Three.js (licence MIT) sur l'ordinateur de fabrication, livrées en WebP : 3 Ko fixe, 45 Ko le film.
  Elles tournent une fois en 0,9 s, à l'arrivée à l'écran ou au survol. Jamais en boucle (WCAG 2.2, critère 2.2.2).
  Rien ne se charge si le visiteur réduit les animations ou économise ses données.
- **Icônes au trait** (`Icone.astro`) : pour les actions et les faits (durée, niveau, lieu, horaires), 16 à 32 px.
- **Logos** (`Logos.astro`) : les outils vus en cours. Jamais déformés ni en 3D, jamais présentés comme des partenaires.
- **Bandes de logos** (`Defile.astro`) : elles défilent seules, avec un bouton pause ; elles s'arrêtent sous la souris et hors de l'écran.
- Pas de GIF : plus lourd, 256 couleurs, bords crénelés, et sans pause.

## Trois versions

| | Portable | iPhone | Android |
| --- | --- | --- | --- |
| Navigation | menu en haut, panneau des domaines | barre du bas, icône teintée | barre du bas, pastille Material |
| Fiche formation | encadré qui reste visible | demande sous le pouce | demande sous le pouce |
| Fenêtres | recherche au centre (Ctrl + K) | plein écran | plein écran, le geste « retour » ferme |

Le téléphone est reconnu par `data-os` sur `<html>` (`src/layouts/Base.astro`).
Zones à toucher : 40 px au moins. Champs : 16 px au moins, pour que l'iPhone ne zoome pas.

## Classes à réutiliser

`.boite`, `.section`, `.brume`, `.nuit`, `.tete`, `.chapo`, `.doux`, `.petit`, `.pile`, `.rang`, `.bouton` (`--vide`, `--nuit`, `--large`), `.lien`, `.champ`, `.puce`, `.volet`, `.glisse`.

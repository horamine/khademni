# Identité visuelle de Khademni

Référence à suivre pour tout le frontend. La page `reference-accueil.html` (à ouvrir dans un navigateur) montre la page d'accueil validée ; les illustrations sont dans `illustrations/`.

## L'idée

« Khademni » veut dire « embauche-moi » : c'est ce que chaque jeune dit aux entreprises. La plateforme est la réponse. Tout le site parle franchement, comme dans un échange entre « Toi » et « Khademni ».

## Couleurs

| Nom | Valeur | Usage |
|---|---|---|
| Encre | `#0E1530` | Texte, boutons principaux, bandeau entreprises |
| Cobalt | `#2340A8` | Nom en arabe, voix de Khademni dans les échanges, liens |
| Safran | `#E8A320` | Point du logo, soleil, bouton « Publier une mission » |
| Crème | `#FAF6EF` | Fond des pages |
| Blanc | `#FFFFFF` | Sections alternées, cartes |
| Papier gravé | `#E6DDCD` | Ciel des illustrations |
| Brun | `#9A5B12` | Notes manuscrites |
| Texte secondaire | `#4E5468` | Légendes, aides |
| Bordure douce | `#D3C6B0` | Séparateurs |

## Polices (Google Fonts)

| Rôle | Police | Graisses |
|---|---|---|
| Titres, nom, phrases de l'échange | Unbounded | 600, 700, 800 |
| Interface et texte courant | Onest | 400, 500, 600 |
| Notes manuscrites (rares) | Caveat | 600 |
| Arabe | Readex Pro | 500, 700 |

Unbounded et Onest ne couvrent pas l'arabe : en mode arabe (`dir="rtl"`), titres et texte passent en Readex Pro.

## Logo

Le mot `khademni.` en Unbounded 800, lettres serrées (`letter-spacing: -0.05em`), le point final en safran. Il s'affiche aussi en arabe : خدمني (Readex Pro 700, cobalt).

## Règles

- Une seule idée forte par écran, beaucoup d'espace, pas de surcharge.
- Boutons en pilule (`border-radius: 999px`) : principal en encre sur crème, secondaire en contour encre, « Publier une mission » en safran.
- Cartes : coins arrondis 16 à 22 px, ombre douce, fond blanc.
- Illustrations : uniquement les gravures fournies (encre, cobalt, safran, grain). Elles racontent une seule histoire, toujours légendée : le bateau, c'est le freelance ; le phare, c'est Khademni et son standard ; l'île à la porte bleue, c'est la première mission.
- Notes manuscrites (Caveat, brun) : seulement pour légender une illustration, jamais pour du texte d'interface.
- Les échanges « Toi » / « Khademni » : libellé court à gauche, phrase en Unbounded à droite ; Khademni parle en cobalt.
- Photos : de vrais membres, jamais de banque d'images.
- Montants en dinars sans décimales, au format de la langue (`4 800 DT`).

## Composants signature

- Titre bilingue « Khademni. » / خدمني.
- Gravures du parcours (`illustrations/`).
- Bulle d'échange Toi / Khademni.
- Carte de membre (gravure en tête, nom, métier, ville, promotion, numéro).
- Checklist du standard (à dessiner dans ce style lors du lot Sélection).

# Identité visuelle de Khademni

Référence à suivre pour tout le frontend.

- **`reference-plateforme.html`** (décembre 2026) : la référence actuelle pour l'espace connecté. Structure de plateforme inspirée de Fiverr (recherche, catégories, offres, fil d'actualité, messagerie) avec l'identité Khademni.
- `reference-accueil.html` : la page d'accueil publique précédente. Ses gravures (bateau, phare, île) ne sont plus utilisées pour les nouveaux écrans.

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
- Images : des aperçus réels des projets des membres (captures, maquettes). Bateau, phare, île, soleil et mer n'apparaissent que comme gravures du récit (voir « Récit »), jamais dans un cadre ni comme vignette.
- Notes manuscrites (Caveat, brun) : seulement pour légender une illustration, jamais pour du texte d'interface.
- Les échanges « Toi » / « Khademni » : libellé court à gauche, phrase en Unbounded à droite ; Khademni parle en cobalt.
- Photos : de vrais membres, jamais de banque d'images.
- Montants en dinars sans décimales, au format de la langue (`4 800 DT`).

## Structure de plateforme (espace connecté)

- En-tête posé sur le ciel de la scène du rivage (pas de fond blanc ni de bordure) : logo, grande recherche « Quel service cherches-tu aujourd'hui ? », Missions, icônes Messages et Notifications avec pastille safran, langue, avatar.
- Barre de catégories sous l'en-tête (Développement, Design, IA, Vidéo, Rédaction, Marketing, Traduction, Photo), catégorie active soulignée en safran.
- Hero sur la scène du rivage : « Khademni. » / خدمني, la phrase du récit, le salut manuscrit et « Publier une mission » ou « Voir ma carte ».
- Cartes d'offres : aperçu, membre et niveau, titre en « Je … », note et nombre d'avis, « À partir de … DT », « Contacter ».
- Fil d'actualité simple : publication (texte, image facultative), J'aime, Commenter, Partager, « Envoyer un message », « + Suivre ».
- Colonne droite : « Ta carte Khademni » d'abord, puis missions ouvertes et « À suivre ».
- Messagerie ancrée en bas à droite (conversations, non-lus, nouveau message).
- Pas de compteurs vaniteux dans le fil ; les notes et prix restent sur les offres.

## Composants signature

- Titre bilingue « Khademni. » / خدمني.
- Bulle d'échange Toi / Khademni.
- Carte de membre au format carte bancaire (voir « Récit »).
- Checklist du standard (à dessiner dans ce style lors du lot Sélection).

## Récit

Référence : `docs/design/khademni-plateforme-recit.html`. Les gravures (bateau, phare, île, soleil, mer) ne sont **jamais dans un cadre** : elles forment la page. On la descend comme un voyage : **le rivage → la traversée → l'île**.

### Les gravures

- Trait : aplats d'encre `#0E1530`, contours 1,6 px, bords découpés (polylignes irrégulières, pas de courbes parfaites), hachures horizontales arrondies, grain papier (`feTurbulence`, brun `#3A2A18`, opacité 0,5).
- Ciel = couleur du fond de page `#F1ECE3`, hachures du ciel `#D3C6B0`. Soleil safran `#E8A320` avec arcs `#F6D07A`. Mer en trois bandes : cobalt `#2340A8`, `#172654`, encre `#0E1530`. Porte et fenêtre de la maison en cobalt.
- Composants Angular (`frontend/src/app/shared/gravure/`) :
  - `<kh-scene-rivage>` : bandeau du haut, pleine largeur, sans bord. Soleil, phare au centre, bateau à gauche, route en pointillés vers l'île à porte bleue. L'en-tête est posé dessus.
  - `<kh-vague>` : séparation découpée encre → papier, avec un petit bateau.
  - `<kh-scene-ile>` : bandeau du bas, le bateau arrivé à l'île.
  - `<kh-motif nom="bateau|phare|ile">` : petits motifs de chapitre posés sur le papier.
- Recadrage : `preserveAspectRatio="xMidYMax slice"` pour le rivage (le phare reste au centre), `xMaxYMax slice` pour l'île (l'île reste visible sur téléphone) ; jusqu'à 375 px, sans débordement horizontal. Sur téléphone, la scène est ancrée en bas et son grain apparaît en fondu.
- Arabe (RTL) : la scène est mise en miroir (`scaleX(-1)`), le texte posé dessus reste en HTML et ne bouge pas.
- Mouvement : léger roulis du bateau et pointillés qui avancent ; coupés sous `prefers-reduced-motion`.
- Accessibilité : les gravures décoratives ont `aria-hidden`, les scènes porteuses de sens (rivage, île) ont un `aria-label` traduit.

### Chapitres

- Surtitre manuscrit (Caveat 600, brun `#9A5B12`, safran sur l'encre) + titre Unbounded 800, motif de chapitre à gauche.
- « Ils ont passé le phare » / Offres des membres : section encre, les cartes posées sur la mer.
- `<kh-vague>` puis « La traversée » / Fil d'actualité.
- « L'île » : « Chaque mission livrée est une île atteinte. » et les trois étapes (Dépose ton travail → Deux membres l'examinent → Ta carte est ouverte).

### Icônes gravées

`<kh-icone nom="…">`, même trait que les gravures, viewBox 24 : `search`, `message`, `bell`, `sail` (Partager, Publier), `island` (Missions, Publier une mission), `heart`, `comment`, `lighthouse`, `card`, `shield`, `seal` (niveau de membre), `plus` (Suivre). Couleur principale `currentColor`, accent `--kh-icone-accent` (safran), découpes `--kh-icone-papier`.

### Carte de membre

`<kh-carte-membre>` : format carte bancaire 1,586:1, coins 16 px, fond encre avec petite gravure (île, bateau, mer), puce safran, numéro `KH 2026 · 0058` en chiffres tabulaires, NOM EN CAPITALES, métier, promotion, « Membre depuis déc. 2026 ».

- Membre : la carte, puis « Ce que ta carte t'ouvre » (missions réservées, paiement protégé, réputation qui te suit, ligne directe).
- Candidat non admis : carte grisée « Ta carte t'attend » et l'avancement du dossier.
- Visiteur : carte vide « Ouvre ta carte Khademni » et un bouton vers l'inscription.
- Le numéro de membre est attribué à l'admission, dans l'ordre, et n'est jamais réutilisé.

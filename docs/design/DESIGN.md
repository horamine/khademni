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
| Safran | `#E8A320` | Voile et soleil du logo, soleil des gravures, bouton « Publier une mission » |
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

Le logo « le voyage » : le mot **khademni**, avec le récit dedans. Deux touches safran, et rien d'autre :

- **le bras du k est une voile safran** : le k devient un mât, c'est le départ ;
- **le point du i est un rond safran** : le soleil, l'arrivée ;
- **pas de point final** : on lit le voyage de gauche à droite, du départ à l'arrivée.

Le reste du mot est en encre `#0E1530` sur fond clair, en crème `#FAF6EF` sur fond encre. Le logo reste en caractères latins et **ne s'inverse pas en arabe** ; le nom arabe خدمني (Readex Pro 700, cobalt) s'affiche à côté quand la page le montre.

**Favicon et icône d'application** : le k et sa voile, crème sur un carré encre aux coins arrondis.

Fichiers (`frontend/public/brand/`) :

| Fichier | Usage |
|---|---|
| `khademni-logo.svg` | Logo encre, fonds clairs |
| `khademni-logo-clair.svg` | Logo crème, fonds encre (barre latérale, carte de membre) |
| `favicon.svg`, `favicon-32.png` | Onglet du navigateur (le PNG en secours) |
| `apple-touch-icon.png` | Écran d'accueil iOS (180 px, sans coins : iOS arrondit lui-même) |
| `icone-192.png`, `icone-512.png` | `manifest.webmanifest` (Android, application installée) |

Dans l'interface, le logo passe toujours par `<kh-logo [clair] [hauteur] [lien] [selonTheme]>` : le fichier dessiné, alt « Khademni » traduit, lien vers l'accueil. **Ne jamais redessiner le logo en texte** (pas de « khademni. » en Unbounded avec un point coloré), ni le recolorer, le déformer ou y ajouter une forme.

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
  - `<kh-lisiere>` : séparation découpée encre → papier, avec un petit bateau (anciennement `<kh-vague>`).
  - `<kh-scene-ile>` : bandeau du bas, le bateau arrivé à l'île.
  - `<kh-motif nom="bateau|phare|ile">` : petits motifs de chapitre posés sur le papier.
- Recadrage : `preserveAspectRatio="xMidYMax slice"` pour le rivage (le phare reste au centre), `xMaxYMax slice` pour l'île (l'île reste visible sur téléphone) ; jusqu'à 375 px, sans débordement horizontal. Sur téléphone, la scène est ancrée en bas et son grain apparaît en fondu.
- Arabe (RTL) : la scène est mise en miroir (`scaleX(-1)`), le texte posé dessus reste en HTML et ne bouge pas.
- Mouvement : léger roulis du bateau et pointillés qui avancent ; coupés sous `prefers-reduced-motion`.
- Accessibilité : les gravures décoratives ont `aria-hidden`, les scènes porteuses de sens (rivage, île) ont un `aria-label` traduit.

### Chapitres

- Surtitre manuscrit (Caveat 600, brun `#9A5B12`, safran sur l'encre) + titre Unbounded 800, motif de chapitre à gauche.
- « Ils ont passé le phare » / Offres des membres : section encre, les cartes posées sur la mer.
- `<kh-lisiere>` puis « La traversée » / Fil d'actualité.
- « L'île » : « Chaque mission livrée est une île atteinte. » et les trois étapes (Dépose ton travail → Deux membres l'examinent → Ta carte est ouverte).

### Icônes gravées

`<kh-icone nom="…">`, même trait que les gravures, viewBox 24 : `search`, `message`, `bell`, `sail` (Partager, Publier), `island` (Missions, Publier une mission), `heart`, `comment`, `lighthouse`, `card`, `shield`, `seal` (niveau de membre), `plus` (Suivre), `people` (Réseau, Utilisateurs), `gear` (Paramètres). Couleur principale `currentColor`, accent `--kh-icone-accent` (safran), découpes `--kh-icone-papier`.

### Carte de membre

`<kh-carte-membre>` : format carte bancaire 1,586:1, coins 16 px, fond encre avec petite gravure (île, bateau, mer), puce safran, numéro `KH 2026 · 0058` en chiffres tabulaires, NOM EN CAPITALES, métier, promotion, « Membre depuis déc. 2026 ».

- Membre : la carte, puis « Ce que ta carte t'ouvre » (missions réservées, paiement protégé, réputation qui te suit, ligne directe).
- Candidat non admis : carte grisée « Ta carte t'attend » et l'avancement du dossier.
- Visiteur : carte vide « Ouvre ta carte Khademni » et un bouton vers l'inscription.
- Le numéro de membre est attribué à l'admission, dans l'ordre, et n'est jamais réutilisé.

## Identité renforcée

Références : `docs/design/khademni-identite-accueil.html`, `khademni-identite-freelance.html`, `khademni-identite-entreprise.html`, `khademni-identite-admin.html` (maquettes 1440 px). Ces règles valent pour **toutes les pages connectées** et priment sur « Structure de plateforme » ci-dessus. Le site public (visiteur) ne change pas.

### Matière

- Fond de page `#F4F1EB` avec une grille de points très légère (`radial-gradient` encre à 7 %, pas de 22 px).
- **Cartes en verre** : fond blanc à 66 % + `backdrop-filter: blur(18px) saturate(140%)`, bord blanc 1 px (90 %), coins 24 px, ombre en trois couches — fine (`0 2px 4px -2px` encre 8 %), moyenne (`0 14px 28px -14px` encre 22 %), longue teintée cobalt (`0 40px 80px -40px` cobalt 32 %) — et un liseré blanc intérieur en haut. Texture gravée discrète dans le coin haut droit : sept hachures cobalt qui raccourcissent et pâlissent (opacité 10 % → 3 %), 160 × 90 px.
- Boutons en **pilule** (`999px`). Principal : encre sur blanc ; secondaire : blanc, ombre portée.
- **Chiffres clés** en Unbounded 500, grands (30 px) et légers, chiffres tabulaires, interlettrage −0,04 em.
- Couleurs : encre `#0E1530`, cobalt `#2340A8`, safran `#E8A320` **en touches** (liseré actif, point de notification, soleil). Graphiques de l'admin : `#4169DD` et `#C98309`.
- Icônes : toujours `<kh-icone>` (gravées) ; plus d'icônes Material dans le cadre.

### Le cadre `<kh-shell>`

- **Barre latérale encre flottante** : 252 px, marge 16 px, coins 28 px, dégradé `#121A3A → #0E1530`, ombre longue. Logo crème (`<kh-logo clair>`), navigation du rôle avec icônes gravées, intertitres de groupe (Mon activité / Mon entreprise / Administration, Compte). Page active : fond safran 16 % en dégradé, **liseré safran lumineux** côté début (`inset 2px 0 0` + halo). Petite mer gravée (vagues et bateau) en bas, sous la carte de l'utilisateur (initiales, nom, rôle).
- Navigation par rôle :
  - freelance : Accueil, Missions, Messages · Mon espace, Portfolio, Réseau · Paramètres ;
  - entreprise : Accueil, Talents, Messages · Tableau de bord, Mes missions, Paiements · Paramètres ;
  - admin : Accueil, Messages · Vue d'ensemble, Sélection, Utilisateurs, Modération · Paramètres.
  Les pages existantes qui n'ont pas d'entrée propre (candidatures, invitations, contrats, examens…) apparaissent en sous-liens sous leur entrée quand on y est. Paramètres ouvre un menu (langue, thème, guide, à propos, déconnexion).
- **Barre du haut flottante**, sans fond : recherche en pilule de verre (vers l'Accueil), « العربية » / « Français », cloche gravée dans un rond de verre avec point safran, bouton principal du rôle en encre (Publier / Publier une mission / Examiner les dossiers).
- Mobile (< 900 px) : la barre latérale devient une **barre du bas** avec les cinq liens principaux ; le reste passe dans le menu de l'avatar en haut.
- RTL : tout est en miroir — barre latérale à droite, liseré actif à droite, fil du voyage à droite.

### La scène `<kh-scene type="fil|freelance|entreprise|admin">`

- Gravée **au trait**, en haut de chaque espace (380 px dans les maquettes, 300 px dans le cadre, 220 px sur téléphone) : horizon encre, mer en **lignes fines** cobalt qui s'amincissent et **s'effacent** vers le bas et vers le début de la ligne (masque en dégradé), soleil en **anneaux** safran + halo radial.
- Selon le type : `fil` — phare, bateau et route en pointillés vers l'île ; `freelance` — un bateau qui file vers l'île ; `entreprise` — le port (grande maison, deux bateaux) ; `admin` — le phare et ses faisceaux.
- Surtitre manuscrit Caveat brun `#9A5B12` : **La traversée / Ta route / Ton port / Le phare**. Le contenu de la page commence sur le ciel et **ses cartes chevauchent le bas de la scène**.
- Recadrage `xMidYMax slice` ; en RTL la gravure est mise en miroir (le bateau va vers la gauche), le texte non.

### Mise en page

- **Grille unique** : contenu 2/3 + colonne 1/3 (`minmax(0, 2fr) minmax(280px, 1fr)`, gouttière 24 px, largeur max 1120 px) — classes `.kh-grille`, `.kh-principal`, `.kh-colonne`. Une page sans colonne occupe toute la largeur de la même grille (`.kh-plein`). Sous 1100 px, la colonne passe sous le contenu.
- **Le fil du voyage** : pointillés cobalt verticaux dans la marge de début du contenu ; chaque partie (`<kh-bloc>` ou `.kh-partie`) y pose un **repère gravé** (rond blanc 30 px avec son icône).

### Composants

- `<kh-bloc titre="…" titreAr="…" icone="…">` : en-tête de bloc, gravure dans un petit carré crème (30 px, coins 10 px) + titre + nom arabe en Readex Pro cobalt (ex. « Mes missions · مهماتي »). Les deux titres sont des clés de traduction (le nom arabe est le même dans `fr.json` et `ar.json`, et masqué en arabe pour ne pas se répéter).
- `<kh-route [valeur]="70" [payee]="false">` : l'avancement est une **route en pointillés** cobalt ; le bateau avance vers l'île ; à 100 % payée, un point vert `#2E7D4F`. `role="img"`, `aria-label` « Avancement 70 % ».
- `<kh-vague>` : séparateur de trois vagues gravées avec un bateau (l'ancienne découpe encre → papier s'appelle désormais `<kh-lisiere>`).
- `<kh-note>` : note manuscrite Caveat avec flèche, légèrement inclinée, **purement décorative** (`aria-hidden`), texte traduit.

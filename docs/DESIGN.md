# Direction artistique et design system

## Esprit

**Clarté** (espace, typographie monumentale, storytelling) et **profondeur** (lumière, matière,
sensation de « système » premium). Moderne, minimaliste, cinématographique. Rien de décoratif
sans fonction. Le cairn — empilement de pierres qui balise un chemin — est la métaphore :
on avance pas à pas, chaque pierre posée est une preuve.

Deux registres :

- **Vitrine** : spectaculaire (3D, scroll épinglé, parallaxe, lueurs).
- **Application** : sobre, rapide, lisible ; animations courtes (≤ 400 ms), jamais bloquantes.

## Grille et espacement

- Grille 12 colonnes, gouttière `clamp(16px, 2vw, 32px)`, conteneur max 1240 px (vitrine 1360 px).
- Échelle d'espacement en base 4 : 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192.
- Une idée par écran sur la vitrine ; dans l'application, densité moyenne, cartes de 16 à 24 px de padding.

## Typographie

Mona Sans variable (graisse + chasse) pour tout le texte : chasse 118 % pour l'affichage, 108 % pour les titres, 100 % pour la lecture. Geist Mono uniquement pour les références (SIREN, identifiants). `font-variant-numeric: tabular-nums` pour
scores, montants, compteurs.

| Jeton          | Taille (clamp)                         | Graisse | Interlignage | Usage                                             |
| -------------- | -------------------------------------- | ------- | ------------ | ------------------------------------------------- |
| `--fs-display` | clamp(3rem, 8vw + 1rem, 8.5rem)        | 650     | 0.95         | Hero vitrine                                      |
| `--fs-h1`      | clamp(2.25rem, 4vw + 1rem, 4.5rem)     | 650     | 1.02         | Titres de scène                                   |
| `--fs-h2`      | clamp(1.75rem, 2.4vw + 1rem, 3rem)     | 600     | 1.1          | Sections                                          |
| `--fs-h3`      | clamp(1.25rem, 1vw + 1rem, 1.75rem)    | 600     | 1.2          | Cartes                                            |
| `--fs-body-lg` | clamp(1.0625rem, .4vw + 1rem, 1.25rem) | 400     | 1.55         | Chapeaux                                          |
| `--fs-body`    | 1rem                                   | 400     | 1.6          | Texte                                             |
| `--fs-small`   | 0.875rem                               | 400     | 1.5          | Légendes                                          |
| `--fs-micro`   | 0.8125rem                              | 520     | 1.4          | Étiquettes (casse de phrase, jamais en capitales) |

Titres : interlettrage négatif (-0,03 em à -0,045 em).

## Couleurs

Thème sombre par défaut. Toutes les valeurs sont des variables CSS (`src/design-system/tokens/tokens.css`).

| Rôle                                    | Sombre                  | Clair                |
| --------------------------------------- | ----------------------- | -------------------- |
| Fond « basalte » (`--bg`)               | `#07080C`               | `#F6F7FB`            |
| Surface « graphite » (`--surface-1`)    | `#11131A`               | `#FFFFFF`            |
| Surface 2 (`--surface-2`)               | `#181B24`               | `#EEF0F5`            |
| Bordure (`--border`)                    | `rgba(255,255,255,.08)` | `rgba(10,12,20,.10)` |
| Texte « glacier » (`--fg`)              | `#ECEEF6`               | `#0B0C12`            |
| Texte atténué (`--fg-muted`)            | `#A3A9B8`               | `#4F5566`            |
| Texte discret (`--fg-subtle`)           | `#8A90A0`               | `#5F6576`            |
| Accent Iris (`--accent`)                | `#7B7BFF`               | `#4F46E5`            |
| Accent texte sur accent (`--accent-fg`) | `#07080C`               | `#FFFFFF`            |
| Sain « mousse » (`--ok`)                | `#3DDC97`               | `#0A6B42`            |
| Attention « ambre » (`--warn`)          | `#FFB547`               | `#8A5000`            |
| Critique « braise » (`--crit`)          | `#FF6B78`               | `#C01F32`            |

Tous les couples texte/fond visent ≥ 4,5:1 (≥ 3:1 pour les grands titres et les éléments graphiques),
y compris sur les lueurs : les lueurs sont toujours sous le texte, à opacité ≤ 0,35, et le contraste est
vérifié sur la couleur la plus claire du halo. L'information d'état n'est jamais portée par la seule
couleur : icône + libellé systématiques.

## Profondeur et matière

- **Verre dépoli** : `background: color-mix(in oklab, var(--surface-1) 72%, transparent)`,
  `backdrop-filter: blur(18px) saturate(140%)`, bordure 1 px `--border`, reflet haut `inset 0 1px 0 rgba(255,255,255,.06)`.
- **Ombres** : `--shadow-1` à `--shadow-3`, douces, teintées de l'accent en sombre.
- **Grain** : SVG `feTurbulence` en `background-image`, opacité 0,035, fixe.
- **Spotlight** : dégradé radial suivant le curseur (variables `--mx`, `--my`) sur les cartes, désactivé
  au tactile et en mouvement réduit.
- **Lueurs** : halos radiaux Iris à 10–25 % derrière les éléments-clés (anneau de score, CTA).

## Signature : le cairn

Chaque domaine de conformité est une pierre ; le score global est l'empilement. Le composant
`DomainCairn` pose les pierres de bas en haut (cause → effet), leur remplissage montre le score.
Le même motif sert à l'icône, aux états vides et à l'objet 3D de la vitrine.

Rayons selon la hiérarchie : scène 28 px · panneau 16 px · contrôle 10 px · pastille 999 px.

Contrastes vérifiés par axe-core (WCAG 2.1 AA) sur la vitrine du design system en sombre et en clair
(`tests/e2e/a11y.spec.ts`).

## Composants (design system maison sur primitives Radix)

Button (primaire, secondaire, fantôme, danger ; tailles sm/md/lg ; variante magnétique), IconButton,
Card (verre, spotlight), Badge, StatusPill (icône + texte), ScoreRing, DomainBar, Counter,
Progress, Checkbox dessinée, Switch, Radio cards, Input, Textarea, Select, Field (libellé + aide + erreur),
Dialog, Sheet (panneau coulissant), Tabs, Tooltip, Term (jargon expliqué au survol/clic),
Toast, Skeleton, EmptyState, Kbd, CommandPalette, Avatar, Disclaimer (mentions légales).

## Focus

Anneau `2px solid var(--accent)` + `outline-offset: 3px` + halo `0 0 0 6px color-mix(accent 25%)`,
visible uniquement au clavier (`:focus-visible`). Jamais supprimé.

## Ton éditorial

- On parle au dirigeant, en « vous ». Phrases courtes, verbes d'action, concret.
- Rassurer sans minimiser : « Voici ce qui manque et comment le corriger. »
- Pas de jargon sans explication : chaque terme technique passe par le composant `Term`.
- Jamais de fausse urgence, de culpabilisation, ni de compte à rebours artificiel.
- Les chiffres sont sourcés et datés. Les contenus réglementaires portent la mention
  « Brouillon — à valider par un professionnel ».
- Libellés de boutons à l'infinitif ou impératif courts : « Faire mon diagnostic », « Ajouter une preuve ».

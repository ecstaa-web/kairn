# Système de motion

Chaque animation a une raison : **guider l'œil**, **confirmer une action** ou **montrer une cause à effet**.
Sinon, elle n'existe pas.

## Bibliothèques
| Usage | Bibliothèque |
| ----- | ------------ |
| Transitions d'interface, layout, présences | Motion (`motion/react`) |
| Storytelling au scroll, épinglage | `position: sticky` + `useScrollProgress` (natif, rAF) ; GSAP + ScrollTrigger pour la parallaxe desktop, chargés à la demande |
| Défilement fluide (vitrine, desktop à pointeur fin) | Lenis, chargé à la demande ; défilement natif au tactile |
| Objet 3D hero | React Three Fiber + drei, chargé en différé |
| Transitions de route | View Transitions API (si disponible) + `layoutId` |

## Jetons (`src/design-system/motion/tokens.ts` et variables CSS)
### Durées
| Jeton | ms | Usage |
| ----- | -- | ----- |
| `instant` | 100 | Survol, pression |
| `fast` | 200 | Toasts, menus, cases |
| `normal` | 400 | Panneaux, cartes, transitions de vue |
| `slow` | 700 | Anneau de score, compteurs |
| `cinematic` | 1200 | Révélations de la vitrine |

### Courbes
| Jeton | Valeur | Usage |
| ----- | ------ | ----- |
| `outExpo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Entrées |
| `inOut` | `cubic-bezier(0.65, 0, 0.35, 1)` | Déplacements |
| `in` | `cubic-bezier(0.7, 0, 0.84, 0)` | Sorties |
| `spring.soft` | stiffness 170, damping 26 | Éléments vivants (anneau, cartes) |
| `spring.snappy` | stiffness 400, damping 30 | Boutons magnétiques, toasts |

### Cascades (stagger)
`tight` 40 ms · `base` 70 ms · `loose` 120 ms. Au-delà de 8 éléments, la cascade est plafonnée à 400 ms au total.

## Règles
1. Entrées en séquence logique (titre → texte → action), jamais toutes en même temps.
2. Application : ≤ 400 ms, sauf anneau de score (700 ms). Aucune animation ne bloque une saisie.
3. Les sorties sont plus rapides que les entrées (≈ 60 %).
4. Pas de clignotement > 3 Hz. Pas de mouvement en boucle sauf la « respiration » du Pouls Kairn
   (période ≥ 4 s, amplitude ≤ 3 %), stoppée en mouvement réduit.
5. Animer `transform` et `opacity` ; `will-change` posé juste avant et retiré après.
6. Une animation n'est jamais le seul vecteur d'information (le gain de points est aussi écrit).

## Mouvement réduit
- `prefers-reduced-motion: reduce` **ou** l'interrupteur « Réduire les animations » (réglages, stocké en
  cookie `kairn_motion=reduced` pour être appliqué dès le rendu serveur via `data-motion="reduced"`).
- Effets : durées ramenées à 0–100 ms (fondus simples), pas de parallaxe, pas d'épinglage (scènes
  empilées normalement), pas de Lenis, 3D remplacée par l'image statique, compteurs affichés à la valeur finale.
- Hook unique : `useMotionPreference()` ; CSS : `[data-motion="reduced"]` et `@media (prefers-reduced-motion)`.

## Sons
Désactivés par défaut, activables dans les réglages, volume 0,15. Trois sons synthétisés en Web Audio
(aucun fichier tiers) : `confirm` (action validée), `milestone` (palier), `score` (nouveau score).

## Budgets de performance (vitrine)
| Mesure | Budget |
| ------ | ------ |
| LCP | < 2,5 s (mobile, Lighthouse) |
| CLS | < 0,05 |
| INP / TBT | INP < 200 ms ; TBT < 300 ms en laboratoire |
| JS initial accueil | < 250 Ko gzip hors 3D |
| 3D | chargée après `requestIdleCallback`, < 200 Ko gzip |
| Fréquence | 60 i/s visées, pas de tâche longue > 50 ms pendant le scroll |

Contrôle : `npm run lhci` (Lighthouse CI) en CI et en local.

## Budget mobile

Sur mobile, aucune bibliothèque de défilement n'est chargée : la progression se calcule en natif
(scroll passif, `getBoundingClientRect` limité à une mesure par image, rien hors écran). La 3D n'est
jamais lancée sur un moteur WebGL logiciel (SwiftShader, llvmpipe) : l'image statique la remplace.
Les scènes de l'accueil sont des frontières `Suspense` pour une hydratation par morceaux.

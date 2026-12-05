# Registre des décisions et hypothèses

Format : contexte → décision → conséquences. Les hypothèses sont marquées **[H]**.

## D-001 Monolithe Next.js plutôt que service Node séparé

Un seul dépôt, un seul déploiement, des services métier en TypeScript appelés par les Server
Components, Server Actions et route handlers. Le worker pg-boss réutilise le même code.
Un service séparé n'apporterait que de la latence et de la surface d'attaque à ce stade.

## D-002 Versions

Next.js 16, React 19, Tailwind CSS 4, Prisma **7.10 (stable)** — la 8 est en release
candidate, écartée. Zod 4. Playwright épinglé sur la version du Chromium préinstallé (1.63).

## D-003 Authentification maison plutôt qu'Auth.js

Auth.js v5 est toujours publié en `beta`. Le besoin (identifiants + Argon2id + TOTP obligatoire
pour certains rôles + verrouillage progressif + sessions révocables en base) est couvert par
~300 lignes auditables : sessions opaques (jeton aléatoire 256 bits, stocké haché SHA-256),
cookie `__Host-` HttpOnly Secure SameSite=Lax. Pas de JWT : révocation immédiate possible.
Le code est isolé dans `src/server/auth` pour permettre une migration ultérieure.

## D-004 Accent « Iris » bleu-violet électrique

`#7B7BFF` en thème sombre, `#4F46E5` en thème clair. Le bleu évoque la confiance et le
contrôle (conformité), la pointe de violet la modernité et la « lumière » du système. Un cyan
aurait été confondu avec un état « information » et se rapproche du vert « sain ». L'Iris reste
distinct des trois couleurs sémantiques (sain vert, attention ambre, critique rouge).

## D-005 Police Mona Sans (au lieu de Geist)

**Mona Sans** variable (SIL OFL 1.1) : axes de graisse 200–900 **et de chasse 75–125 %**. Une seule
famille, mais deux voix : chasse élargie (118 %) pour les titres monumentaux, chasse normale pour la
lecture. Geist ou Inter auraient donné un rendu générique ; Mona Sans reste sobre tout en portant
l'identité. Geist Mono (OFL) est réservée aux références (SIREN, identifiants). Fichiers
auto-hébergés via `next/font/local` (préchargement, police de repli ajustée contre le CLS, aucun
CDN tiers ni transfert hors UE). Un seul fichier latin (98 Ko) couvre le français.

## D-006 Isolation multi-tenant applicative

`tenantDb(ctx)` encapsule Prisma et impose `organizationId` sur chaque lecture/écriture des
modèles « tenant ». Les identifiants d'objet reçus du client ne sont jamais utilisés sans
filtre d'organisation. Des tests prouvent qu'une organisation ne peut ni lire ni modifier une
autre. La Row Level Security Postgres est notée dans le backlog comme défense en profondeur.

## D-007 Jobs : pg-boss

Pas de Redis à opérer : la file vit dans Postgres, transactionnelle avec les données.

## D-008 Emails : Mailpit en dev

Mailpit remplace MailHog (non maintenu depuis 2020) ; même rôle, mêmes ports SMTP 1025 /
UI 8025. Production : SMTP configurable ou Resend.

## D-009 Limitation de débit en Postgres

Fenêtre fixe par clé (`ip:route`, `email:login`) dans une table dédiée, upsert atomique.
Correct en multi-instance, sans dépendance supplémentaire. Purge par job.

## D-010 Stripe en mode test uniquement

Le code refuse de démarrer avec une clé `sk_live_` (validation d'environnement).
Sans clé de test, le module de facturation affiche un état « paiement non configuré » ;
les webhooks restent testés avec des signatures générées localement par le SDK officiel.

## D-011 Contenus réglementaires

Tous les contenus réglementaires sont des **brouillons à faire valider par un professionnel**.

- [H] Réception des factures électroniques obligatoire pour toutes les entreprises françaises
  depuis le 1er septembre 2026 ; émission obligatoire pour les GE/ETI à cette date, pour les
  PME/TPE au 1er septembre 2027 (calendrier de la loi de finances 2024). À vérifier.
- [H] NIS2 non encore transposée en droit français à mi-octobre 2026 (projet de loi
  « résilience »). L'applicabilité est donc **indicative**.
- [H] Les montants de sanctions RGPD (jusqu'à 4 % du CA mondial ou 20 M€) sont ceux de
  l'article 83 RGPD.

## D-012 Société et secteurs

Raison sociale fictive « Kairn SAS », centralisée dans `src/config/company.ts`.
Secteurs prioritaires : cabinets comptables, BTP, industrie ; secteurs secondaires générés
depuis `content/sectors/`.

## D-013 Monétisation

Frais d'installation 1 500 à 3 000 € HT, abonnement 300 à 800 € HT/mois selon l'effectif,
paramétrés dans `content/plans.yaml`. Remise annuelle : 2 mois offerts **[H]**.

## D-014 3D hero

React Three Fiber + drei, chargé dynamiquement après le premier rendu (`next/dynamic`,
`ssr: false`) et seulement si WebGL est disponible, que l'appareil n'est pas jugé faible
(`deviceMemory`, `hardwareConcurrency`) et que le mouvement n'est pas réduit. Sinon : image
statique pré-rendue (SVG) du cairn. Le LCP est le titre, jamais le canvas.

## D-015 Règles typographiques anti-génériques

Pas d'étiquettes en capitales espacées au-dessus des titres, pas de flèche « → » ajoutée aux
boutons, pas de cartes identiques : les rayons suivent la hiérarchie (scène 28 px, panneau 16 px,
contrôle 10 px). La signature visuelle est le **cairn** (pierres empilées) : objet 3D de la vitrine,
décomposition des scores par domaine (`DomainCairn`), icône, états vides.

## D-016 CSP et styles

`script-src` est strict (nonce + `strict-dynamic`). `style-src` autorise `'unsafe-inline'` car React
et Motion rendent des attributs `style` côté serveur ; le risque d'injection de style est faible et
les scripts restent verrouillés. Le nonce impose un rendu dynamique de chaque page.

## D-017 Storybook 11 (CSF Factories)

`@storybook/nextjs-vite`, addons a11y (tests axe en erreur) et docs. Barres d'outils « Thème » et
« Mouvement » pour voir chaque composant en sombre/clair et en mouvement réduit.

## D-018 Vérification des hypothèses réglementaires (relevé du 2026-12-05)
- **Facturation électronique** — confirmé par impots.gouv.fr et economie.gouv.fr : réception
  obligatoire pour toutes les entreprises depuis le 1er septembre 2026 ; émission et e-reporting
  pour les GE/ETI à la même date, pour les PME/TPE au 1er septembre 2027.
- **NIS2** — la loi « Résilience » a été adoptée en première lecture à l'Assemblée nationale le
  17 novembre 2026 ; une commission mixte paritaire et la promulgation restent à venir. La France
  n'a donc pas encore de texte transposé en vigueur : l'applicabilité reste **indicative**.
- **Chiffres de la vitrine** — ANSSI (37 % des victimes de rançongiciels connues en 2024 sont des
  TPE/PME/ETI), Cybermalveillance.gouv.fr (≈ 420 000 demandes d'assistance en 2024), RGPD art. 83.
  Tous sont dans `content/stats.json` avec source, URL et dates.

## D-019 Parrainage sans cookie

Un cookie d'attribution d'affiliation n'est pas clairement exempté de consentement (CNIL). Plutôt
qu'un bandeau, l'attribution passe par le lien lui-même : le prescripteur partage
`/diagnostic?ref=CODE` (ou `/inscription?ref=CODE`) ; le code est validé (format, existence) puis
rattaché au lead. Aucun traceur, la page Cookies reste « strictement nécessaires uniquement ».

## D-020 Mesure de performance et budget mobile

- Lighthouse « simulé » (Lantern) sur `localhost` compte tout le JavaScript exécuté avant la première
  peinture comme bloquant et annonce un LCP de 3–4 s alors que le LCP observé est de 0,15–0,4 s.
  Le profil mobile utilise donc le bridage réel (`throttlingMethod: devtools`).
- Desktop : budgets bloquants. Mobile : LCP et CLS bloquants, TBT en avertissement (250–620 ms
  mesurés, voir BACKLOG V5). Pistes : réduire le JavaScript client de l'accueil (scènes en
  composants serveur, animations CSS au lieu de Motion), découper Radix.
- La détection WebGL écarte les moteurs logiciels : sans GPU, la scène 3D coûtait 23 s de TBT.

## D-021 Typographie française et chiffres

Les contenus passent par `frenchSpacing` (espaces insécables avant « : ; ? ! » et dans les
guillemets). Les chiffres tabulaires de Mona Sans ont un zéro barré : ils sont réservés aux
tableaux et petits compteurs ; les grands chiffres d'affichage restent proportionnels.

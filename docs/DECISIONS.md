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

## D-022 Référentiel publié en un « Socle Kairn » figé

Les quatre fichiers `content/referentials/*.yaml` sont assemblés en un seul paquet (clé `kairn`),
publié comme `ReferentialVersion` avec un checksum SHA-256 calculé sur un JSON canonique (clés
triées). La publication est idempotente ; un contenu modifié sous le même numéro reçoit un
suffixe (`-2`). Chaque audit pointe vers sa version : modifier le YAML ne réécrit jamais un audit
en cours ni un rapport passé.

## D-023 PDF : pas d'interligne global avec @react-pdf

Un `lineHeight` posé sur la page (ou sur une vue englobante) masque les textes calculés au rendu
(`render`, utilisés pour « 1 / 2 ») et gonfle l'espacement des vues. Constaté par bissection,
reproductible en 4.9.2. Le pied de page est donc fait de textes `fixed` en position absolue et
aucun interligne global n'est défini. Le PDF embarque Mona Sans statique (`@fontsource/mona-sans`,
WOFF), le moteur ne lisant pas les polices variables.

## D-024 Niveaux de maturité alignés sur la santé

Repérage (0), Fondations (30), Structuré (50), Maîtrisé (75), Exemplaire (90). Les seuils 50 et
75 coïncident avec « À renforcer » et « Sous contrôle » : un même score ne peut plus afficher un
niveau flatteur et un état critique. La progression affichée exige un point de départ vieux
d'au moins un jour (pas de « −47 points » entre deux réponses du même matin).

## D-025 Dates affichées en Europe/Paris

Tous les `Intl.DateTimeFormat("fr-FR")` fixent `timeZone: "Europe/Paris"`. Sans cela, le serveur
(UTC) et le navigateur (heure locale) rendent des heures différentes : erreur d'hydratation et
dates décalées autour de minuit. Le produit vise des PME françaises ; un fuseau par organisation
pourra venir plus tard.

## D-026 Analyse antivirus en ligne, avant stockage

L'upload attend le résultat du scan (signatures intégrées, ClamAV via `CLAMAV_HOST` si configuré)
avant d'écrire le fichier : un fichier infecté n'atteint jamais le stockage et n'est jamais
téléchargeable. Coût : quelques centaines de ms par fichier, acceptable à 15 Mo maximum. Un scan
différé (job) laisserait une fenêtre où le fichier existe sans verdict.

## D-027 Journal d'audit : condensat sur JSON canonique

Le condensat de chaque entrée est calculé sur une sérialisation canonique (clés triées) : la
colonne `jsonb` réordonne les clés, et un `JSON.stringify` brut rendait la chaîne invérifiable dès
qu'une métadonnée comportait plusieurs clés. Les entrées écrites avant ce correctif dans une base
de développement peuvent être signalées comme rompues ; repartir d'une base neuve
(`npm run db:reset`). Aucune base de production n'existait avant ce changement.

## D-028 Facturation : montants en centimes depuis `plans.yaml`, prix créés à la volée

Les montants partent du catalogue en centimes (`planPricing`) et sont transmis à Checkout en
`price_data` : pas de produits ni de prix à synchroniser dans le tableau de bord Stripe, le YAML
reste la seule source. L'annuel vaut `mensuel × (12 − mois offerts)`, jamais un mensuel arrondi
multiplié par 12. Les frais d'installation sont une ligne ponctuelle de la première facture et
ne sont pas refacturés à une reprise après résiliation. TVA en sus (`tax_behavior: exclusive`).

## D-029 Suspension douce plutôt que coupure

Un impayé déclenche trois relances (J0, J+3, J+7) puis, à J+14, une lecture seule : tout reste
consultable, exportable et supprimable (droits RGPD), seul le paiement reste modifiable. La règle
vit dans `assertCan` (`ALLOWED_WHEN_SUSPENDED`) : aucun service ne peut l'oublier. Le paiement
régularisé (`invoice.paid`) réactive automatiquement l'espace.

## D-030 Commission prescripteur sur le HT encaissé

Base : `total_excluding_tax` des factures payées, taux propre à chaque prescripteur (10 % par
défaut). Une ligne par client et par mois ; plusieurs factures le même mois (installation +
premier mois) sont cumulées. Rien n'est dû sur une facture impayée ou remboursée avant paiement.

## D-031 Stockage en base pour les hébergements sans disque

`STORAGE_DRIVER=database` stocke les preuves dans Postgres (`StoredFile`, bytea). Prévu pour une
démonstration sur Vercel, où le disque des fonctions est éphémère. Limite : 15 Mo par fichier,
volume total contraint par la base ; en production, préférer S3 (Scaleway, OVH).

## D-032 Clés dérivées pour la démonstration hébergée

Sur la démo Vercel, `ENCRYPTION_KEY` et `SIGNING_SECRET` peuvent être dérivées (HKDF-SHA256,
libellés distincts) de `DATABASE_URL`, secret injecté par l'intégration Postgres : aucune clé
ne transite par un poste ou une conversation. Activation explicite et cumulative
(`DEMO_MODE=true` **et** `DEMO_DERIVE_SECRETS=true`), refusée sinon par `parseEnv`. Contrepartie
assumée pour une démo à données fictives : qui lit l'URL de base lit aussi les secrets chiffrés,
et une rotation du mot de passe de base invalide les TOTP et liens de partage existants. Une
production réelle fournit des clés indépendantes (`openssl rand -hex 32`).

## D-033 Attribution prescripteur par cookie signé

Le clic sur `/p/CODE` crée une trace `Referral` (CLICKED) et pose `kairn_ref` (httpOnly, lax,
90 jours) contenant l'identifiant de la trace et sa signature HMAC : impossible d'attribuer un
client à un autre prescripteur en modifiant le cookie. À l'inscription, la trace est réutilisée
si elle n'est rattachée à aucune organisation ; sinon une nouvelle est créée. Les clics sont
limités à 30 par heure et par IP (hachée) pour ne pas gonfler les statistiques. Dernier clic
gagnant non retenu : le premier lien reste attribué tant que le cookie vit (règle simple à
expliquer aux cabinets).

## D-034 Ce que voit un prescripteur

Nom de l'entreprise recommandée, date, statut d'abonnement et commissions : nécessaires au
suivi commercial et à la facturation. Le score (global et par domaine) seulement si le
dirigeant l'a autorisé ; jamais les réponses, preuves, actions ou rapports. L'accord est
révocable à tout moment, chaque changement crée une ligne `Consent` et une entrée de journal.

## D-035 CRM réservé à l'équipe Kairn, opt-in strict

Le CRM ne sert qu'au super-administrateur (`crm:manage`). Un import ne vaut opt-in que pour la
valeur explicite « oui » ; une adresse présente dans la liste de suppression n'est jamais
réinscrite. La séquence (J+2, J+6, J+13) ne part qu'aux opt-in non désinscrits, chaque envoi
étant réservé par une mise à jour conditionnelle (pas de doublon si deux workers tournent).
Chaque email porte un lien de désinscription signé.

## D-036 Aides de démonstration

En `DEMO_MODE`, la page de connexion liste les comptes fictifs et l'écran de double
authentification affiche le code courant, **uniquement** pour un compte dont le secret TOTP est
le secret public de démo (`src/config/demo.ts`). Les contrôles restent entiers : anti-rejeu
(la page indique d'attendre le code suivant), limitation de débit, verrouillage. Hors démo,
rien de tout cela n'est rendu. Le seed de démo est idempotent et rejoué à chaque déploiement
pour ajouter les nouvelles données fictives sans toucher à l'existant.

## D-037 Indicateurs de pilotage : définitions

MRR = somme des équivalents mensuels HT (`planPricing`, annuel lissé sur 12 mois) des
abonnements `ACTIVE` et `PAST_DUE` : un impayé en relance reste dû. L'historique est recalculé à
chaque fin de mois ; faute de date de résiliation dédiée, un abonnement résilié est réputé actif
jusqu'à sa dernière mise à jour (approximation acceptable tant que rien d'autre ne modifie un
abonnement résilié ; une colonne `canceledAt` sera ajoutée avec Stripe en réel). Churn logo
30 jours = résiliations de la période / abonnés facturés au début de la période. Graphiques :
une série, une teinte (accent), valeur au survol et au focus, tableau équivalent (D-038 pour le
reste du design des données).

## D-038 Portefeuille : vigilance explicable

Un client remonte en tête s'il cumule des motifs simples et affichés tels quels : impayé ou
lecture seule, score < 50, au moins 3 actions en retard, action bloquée, preuve expirée, aucune
activité (fil métier ou recalcul de score) depuis 30 jours. Pas de score de risque opaque : le
consultant voit toujours pourquoi.

## D-039 Administration : ce qui s'édite à l'écran, ce qui reste dans le dépôt

S'éditent à l'écran : versions du socle (import JSON → brouillon → différences → publication),
modèles d'emails, état des comptes. Restent dans le dépôt : offres et prix (`plans.yaml`), car un
prix modifié doit l'être aussi côté Stripe et relu ; calendrier réglementaire. Publier un socle
n'affecte jamais un audit commencé (il pointe vers sa version). Les modèles n'acceptent que
`{{prenom}}` et `{{entreprise}}` : une variable inconnue est refusée plutôt qu'envoyée vide.
L'administrateur ne voit ni empreinte de mot de passe ni secret TOTP ; il peut déverrouiller
un compte ou fermer ses sessions, pas en prendre le contrôle. Chaque geste est journalisé, y
compris la vérification de la chaîne d'audit.

## D-040 — Page de confiance : contenu choisi, jamais de fichier, révocable

La page `/trust/[slug]` n'affiche que ce que le dirigeant coche : le score, les domaines, les
titres de preuves et des engagements rédigés. Les fichiers ne sont jamais téléchargeables
publiquement. Une preuve qui expire ou qui est supprimée disparaît d'elle-même. Le badge
« Kairn Vérifié » n'apparaît que si un consultant a validé l'audit ; sinon la page indique
une « auto-évaluation ». Par défaut, la page n'est pas indexée par les moteurs de recherche.
L'adresse combine le nom de l'entreprise et un suffixe aléatoire. On peut la changer, et
l'ancienne cesse aussitôt de répondre. Le retrait de la page rend une erreur 404.

## D-041 — Langues : français, anglais, italien, par cookie et sans préfixe d'URL

- **Choix** : la langue vient du cookie `kairn_locale`, sinon de l'en-tête `Accept-Language`, sinon du français. Pas de `/en/...` dans les adresses.
- **Pourquoi** : les adresses publiques (secteurs, offres, page de confiance, liens de partage) restent stables et partageables. Aucun routage à dupliquer, et le middleware CSP reste simple.
- **Dictionnaires** : `src/i18n/dict/{fr,en,it}.ts`. Le type est dérivé du français, donc une clé manquante en anglais ou en italien ne compile pas. Les textes propres aux pages serveur sont dans `src/i18n/pages.ts`, hors du paquet client.
- **Contenus YAML et JSON** : surcouche par langue dans `content/i18n/<langue>/`, fusionnée champ par champ avec le français. Les identifiants, poids, barèmes et prix restent ceux du français : un test le vérifie.
- **Portée** :
  - traduits : le site public, le diagnostic gratuit, la connexion et l'inscription, la navigation, le menu et les titres de l'application ;
  - restent en français : les questionnaires d'audit, les PDF, les emails, le blog et les pages légales. Ces deux derniers affichent la mention « en français uniquement » et sont balisés `lang="fr"`.
- **Consentements** : le texte de consentement fait foi en français, car c'est sa version horodatée qui est enregistrée.
- **Limite** : les traductions anglaise et italienne sont des premières versions. Les contenus réglementaires restent des brouillons à faire valider.

## D-042 — Thème : choix mémorisé, sinon réglage du système

Un thème choisi par l'utilisateur est mémorisé dans le cookie `kairn_theme` et rendu côté serveur, donc sans flash. Sans choix enregistré, un petit script en ligne protégé par le nonce CSP applique le thème clair si le système le demande, avant le premier rendu. Les bascules (site public et menu de l'application) lisent l'état réel du document.

Sur la vitrine, Lenis passe en interpolation douce (`lerp`) au lieu d'une durée fixe. Les ancres internes défilent en glissant, et le logo remonte en haut de page en glissant. Tout cela est désactivé en mouvement réduit et au tactile, où le défilement natif est meilleur.

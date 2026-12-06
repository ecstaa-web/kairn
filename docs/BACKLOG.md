# Backlog et critères d'acceptation

Statuts : ☐ à faire · ◐ en cours · ☑ fait (vérifié par exécution).

## Phase 1 — Socle

- ◐ **S1 Qualité** : `npm run lint`, `typecheck`, `test`, `build` passent en local et en CI.
  Vérifié en local ; la CI GitHub Actions n'a pas encore tourné (dépôt distant non créé).
- ☑ **S2 Environnement** : démarrage refusé si une variable requise manque ou si une clé Stripe `sk_live_` est fournie.
- ☑ **S3 Auth** : connexion par email + mot de passe Argon2id ; message d'erreur générique ; verrouillage après 5 échecs (1 min, puis 5, puis 15) ; TOTP obligatoire pour SUPER_ADMIN et CONSULTANT.
- ☑ **S4 RBAC** : matrice rôle × permission dans un fichier unique, testée exhaustivement.
- ☑ **S5 Multi-tenant** : test automatisé — l'utilisateur de l'org A reçoit 404 sur chaque ressource de l'org B (lecture et écriture).
- ☑ **S6 Journal d'audit** : toute action sensible écrit une entrée ; `UPDATE`/`DELETE` refusés par la base ; chaîne de hash vérifiable.
- ☑ **S7 SIREN** : format 9 chiffres + clé de Luhn, testé (l'exception La Poste ne concerne que les SIRET).
- ☑ **S8 Exploitation** : `/health` renvoie 200 et l'état de la base ; logs pino JSON sans PII.

## Phase 2 — Design system

- ☑ **D1** Jetons couleur/typo/espacement/motion en variables CSS, thèmes sombre et clair.
- ☑ **D2** Composants de base documentés dans Storybook avec leurs états.
- ☑ **D3** axe-core sans violation sur les stories et les pages.
- ☑ **D4** Mouvement réduit : préférence système + interrupteur ; aucune animation de déplacement en mode réduit.

## Phase 3 — Vitrine

- ☑ **V1** Accueil en 9 scènes, lisible et complet sans JavaScript d'animation.
- ☑ **V2** Cairn 3D chargé en différé, repli statique si WebGL indisponible ou mouvement réduit.
- ☑ **V3** Diagnostic gratuit 10 questions → score + 3 actions prioritaires → email avec consentement explicite → lead CRM.
- ☑ **V4** Pages secteurs générées depuis `content/sectors/` ; pages légales ; blog.
- ◐ **V5** Lighthouse CI : LCP < 2,5 s, CLS < 0,05, TBT < 300 ms, accessibilité ≥ 95.
  Desktop : tenu sur 5 pages (LCP 0,7–0,8 s, CLS 0, TBT ≤ 6 ms, scores 98–100). Mobile en bridage réel
  (CPU ×4, 4G lente) : LCP 1,6–1,7 s et CLS ≤ 0,024 tenus ; **TBT 250–620 ms, au-dessus du budget**
  (coût de base React/Next + hydratation de l'accueil). Assertion en avertissement, voir D-020.

## Phase 4 — Cœur métier

- ☑ **M1 Onboarding** : création d'organisation avec SIREN valide, consentements horodatés et versionnés, invitations à usage unique expirant en 7 jours.
  Parcours en 4 étapes (entreprise, outils, équipe, départ) ; parcours complet inscription → audit couvert par Playwright.
- ☑ **M2 Audit** : référentiels YAML (e-facture ≥ 15, cyber ≥ 25, RGPD ≥ 15, NIS2 indicatif) ; mode scènes + liste ; sauvegarde automatique ; historique des réponses.
  Les quatre fichiers forment le « Socle Kairn », publié en version figée avec checksum (D-022) ; audit validé = lecture seule.
- ☑ **M3 Preuves** : upload limité (PDF, PNG, JPEG, WebP, DOCX, XLSX, TXT, CSV ; 15 Mo), octets magiques vérifiés, scan, date de validité.
  Scan en ligne avant stockage (signatures + ClamAV optionnel, D-026) ; fichier infecté supprimé et journalisé ; intégrité SHA-256 vérifiée au téléchargement.
- ☑ **M4 Scoring** : fonction pure testée (cas limites) ; score par domaine et global ; historique.
  Instantané enregistré à chaque variation ; niveaux de maturité alignés sur les seuils de santé (D-024).
- ☑ **M5 Plan d'action** : généré depuis les réponses, priorisé ; vues tableau, kanban, calendrier ; terminer une action met à jour le score en direct.
  Kanban au clavier avec annonces en français ; micro-célébration désactivée en mouvement réduit (le gain reste écrit).
- ☑ **M6 Rapports** : PDF synthèse (2–3 pages) et détaillé ; CSV ; rapport web à lien signé, expirable, révocable ; mention « aide à la décision ».
  Rapports figés à la génération ; synthèse 2 pages, détaillé 8 pages sur la démo ; CSV neutralisé contre l'injection de formules.

## Phase 5 — Revenus

- ◐ **R1** Offres paramétrables, Checkout Stripe test, portail client.
  Code et tests faits (passerelle factice) ; **parcours Checkout réel non exécuté** tant qu'aucune clé `sk_test_` n'est configurée.
- ☑ **R2** Webhooks signés et idempotents (rejouer un événement ne change rien).
  Signatures générées localement avec l'outil officiel du SDK ; corps modifié, signature absente ou horodatage ancien refusés.
- ☑ **R3** Échec de paiement → relances → suspension douce (lecture seule) après délai paramétrable.
  J0, J+3, J+7 puis lecture seule à J+14 (`src/features/billing/dunning.ts`) ; aucune donnée supprimée.
- ☑ **R4** Prescripteurs : lien de parrainage, attribution, commissions, export CSV mensuel, aucun accès aux données de conformité sans consentement tracé.
  `/p/CODE` pose un cookie signé 90 jours ; l'inscription rattache la trace du clic. Espace partenaire, export CSV (toutes périodes ou `?mois=AAAA-MM`). Le score n'apparaît qu'avec un consentement actif, accordé ou retiré par le dirigeant depuis « Équipe » (tracé dans `Consent` + journal d'audit). Tests API (7) et E2E (2).
- ☑ **R5** CRM : pipeline 6 étapes, import CSV, séquence d'emails, désinscription fonctionnelle, registre des consentements.
  Kanban glisser-déposer (avec sélecteur accessible au clavier), fiche prospect (notes, relance), import CSV `;` ou `,` (2 000 lignes, opt-in seulement sur « oui » explicite), séquence J+2/J+6/J+13 réservée aux opt-in non désinscrits, registre exportable. Tests unitaires, API (6) et E2E (1). Envoi réel non exécuté : transport `log` en démo.

## Phase 6 — Pilotage et fidélisation

- ☑ **P1** Tableaux de bord consultant (portefeuille, clients à risque) et admin (MRR, churn, entonnoir, secteurs, prescripteurs).
  `/app/portefeuille` (clients assignés, motifs de vigilance explicites, ouverture de l'espace client) et `/app/admin` (MRR/ARR, panier moyen, churn 30 j, MRR sur 12 mois, entonnoir 90 j, secteurs, prescripteurs). Tests API (5) et E2E.
- ◐ **P2** Administration des référentiels (import/export, versionnage, publication), modèles d'emails, offres, utilisateurs, journal d'audit.
  Fait : référentiels (export JSON, import en brouillon validé, différences, publication sans effet rétroactif), modèles d'emails (variables contrôlées, aperçu, retour à l'original), comptes (déverrouillage, déconnexion de tous les appareils, aucun secret exposé), journal (filtre, pagination, vérification de la chaîne journalisée). Tests API (7) et E2E. **Offres** : restent dans `content/plans.yaml` (versionné, revu en PR, montants synchronisés avec Stripe) — pas d'écran d'édition, volontairement (D-039).
- ☐ **P3** Trust Center publiable avec sélection fine, badge « Kairn Vérifié », révocable.
- ☐ **P4** Palette Cmd/Ctrl+K, raccourcis affichés.
- ☐ **P5** Résumé hebdomadaire (email + in-app), progression (niveaux, jalons, séries), sans dark pattern.
- ☐ **P6** Comparaison anonymisée affichée seulement si cohorte ≥ 10.
- ☐ **P7** Mode présentation, mode démo, PWA installable.

## Phase 7 — Durcissement

- ☐ **H1** Playwright : parcours démo complet, permissions, isolation, axe.
- ☐ **H2** Tests visuels de non-régression.
- ☐ **H3** Test de charge simple (`/health`, accueil, API diagnostic).
- ☐ **H4** Revue de sécurité consignée dans `docs/SECURITY.md`.

## Phase 8 — Livraison

- ☐ **L1** README (installation < 10 min), DEPLOIEMENT, EXPLOITATION, RGPD.
- ☐ **L2** `docker compose up` lance l'application avec la démo.

## Évolutions ultérieures (hors périmètre initial)

- Row Level Security Postgres en défense en profondeur (D-006).
- Traduction anglaise de l'interface (structure i18n prête).
- Connecteurs comptables (Pennylane, Cegid…) pour l'audit facturation électronique.
- Signature électronique des rapports.

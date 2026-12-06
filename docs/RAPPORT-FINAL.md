# Rapport final — Kairn (6 décembre 2026)

Ce rapport a été arrêté **avant la fin du plan initial**, à la demande de l'utilisateur, pour limiter la consommation de crédits. Il indique ce qui a été réellement exécuté et vérifié, et ce qui ne l'a pas été.

## En ligne

- Démo : https://kairn-chi.vercel.app (Vercel + Neon). Chaque push sur `main` redéploie.
- Les comptes de démonstration sont listés dans le `README.md`. Toutes les données sont fictives.

## Fait et vérifié (tests exécutés)

| Lot               | Contenu                                                                                                                                                                                  | Preuve                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Socle             | Auth maison (Argon2id, TOTP chiffré, anti-rejeu), RBAC, isolation par organisation (`tenantDb`), journal d'audit chaîné, limitation de débit, en-têtes de sécurité et CSP                | Tests unitaires et API                 |
| Design system     | Jetons, composants, mouvement réduit, Storybook, axe                                                                                                                                     | 0 violation axe en phase 2             |
| Site public       | 9 scènes, diagnostic gratuit vers le CRM, pages secteurs, pages légales, blog                                                                                                            | E2E diagnostic                         |
| Cœur métier       | Onboarding, audit YAML, preuves (analyse, quarantaine), score, plan d'action (tableau, kanban, calendrier), cockpit, rapports PDF et CSV, lien de partage signé                          | E2E parcours et rapports               |
| Revenus           | Offres, abonnement (adaptateur Stripe), prescripteurs (lien, attribution, commissions, partage consenti), CRM (pipeline, import, séquences, désinscription)                              | Tests API et E2E growth                |
| Pilotage          | MRR, ARR, churn, entonnoir, secteurs, prescripteurs ; portefeuille consultant avec risques expliqués                                                                                     | 5 tests API                            |
| Administration    | Référentiels (import validé, diff, publication), modèles d'emails, comptes (déverrouillage, sessions), journal vérifiable                                                                | 7 tests API                            |
| Page de confiance | `/trust/[slug]` : contenu choisi, aucun fichier exposé, révocable, adresse changeable, `noindex` par défaut                                                                              | 4 tests API et 2 E2E                   |
| Vitrine animée    | Parallaxe, révélation au défilement, galerie épinglée, bandeau défilant, cartes en relief ; tout est neutralisé en mouvement réduit. Défilement doux (Lenis), retour en haut par le logo | Contrôle visuel, axe sur l'accueil     |
| Thèmes et langues | Thème clair ou sombre (système par défaut) ; FR, EN, IT pour le site public, le diagnostic, la connexion et les menus de l'application (D-041, D-042)                                    | Tests unitaires i18n et E2E de bascule |

Dernière exécution locale : **362 tests vitest au vert**, E2E i18n, diagnostic, mobile et a11y (25 tests) au vert, lint et types OK. La suite E2E complète est passée à 36 tests avant P1 et P2. Les specs ajoutés ensuite (growth, trust) ont été lancés seuls, avec succès.

## Non fait (backlog restant)

- **P4** Palette Cmd/Ctrl+K : seule la logique de recherche est écrite et testée (`src/features/app-shell/palette.ts`). Le composant n'est pas branché.
- **P5** Résumé hebdomadaire et progression. **P6** Comparaison anonymisée (cohorte ≥ 10). **P7** Mode présentation et service worker hors ligne.
- **Phase 7** : matrice E2E complète des permissions et de l'isolation, tests visuels, test de charge, revue ASVS L2 formelle. L'isolation et les permissions sont tout de même couvertes par les tests API existants.
- **Phase 8** : DEPLOIEMENT, EXPLOITATION et RGPD détaillés ; `docker compose up` non vérifié (démon Docker absent du conteneur).

## Limites à connaître

- **Stripe Checkout n'a jamais été exécuté** : aucune clé de test fournie. Les webhooks sont testés avec des signatures générées localement.
- **Aucun email réel n'est envoyé** : transport `log` partout.
- La chaîne d'audit de la **base de dev locale** est cassée à l'entrée 15 (manipulation de test). Les bases neuves, dont celle de Vercel, ont une chaîne intacte. Réinitialiser la base locale est un choix laissé à l'utilisateur.
- Des variables Neon (`NEON_*`, `AWS_*`) sont injectées par l'intégration Vercel, mais l'application ne les utilise pas.
- Le contenu réglementaire est un brouillon à faire valider par un professionnel.

## 3 prochaines étapes recommandées

1. Fournir une clé Stripe **de test** pour valider le parcours Checkout de bout en bout.
2. Brancher la palette Cmd+K (la logique est prête), puis le résumé hebdomadaire.
3. Faire relire les référentiels par un juriste ou un DPO avant toute utilisation réelle.

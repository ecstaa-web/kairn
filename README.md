# Kairn

Kairn est une plateforme SaaS **fictive** (Kairn SAS) de conformité et de cybersécurité pour les PME françaises de 10 à 250 salariés. Elle couvre la facturation électronique, le socle cyber, le RGPD et une veille NIS2.

> Tous les contenus réglementaires sont des **brouillons, à valider par un professionnel**. Les rapports sont une **aide à la décision et ne constituent pas un avis juridique**.

## Démo en ligne

- https://kairn-chi.vercel.app
- Comptes de démonstration (mot de passe `Kairn-demo-2026`) :
  - `dirigeant@mecanova.example`
  - `dirigeant@batisud.example`
  - `contributeur@batisud.example`
  - `dirigeant@comptapro.example`
  - `prescripteur@cabinet-exemple.example`
  - `consultant@kairn.example` et `admin@kairn.example` : double authentification, le code est affiché en mode démo.
- Page de confiance publique : `/trust/mecanova-industrie-demo`
- Toutes les données sont fictives.
- Langues : français, anglais, italien (sélecteur dans l'en-tête et dans l'application, choix mémorisé). Thèmes clair et sombre, qui suivent le système tant qu'aucun choix n'est fait.

## Lancer en local

```bash
cp .env.example .env        # puis renseigner DATABASE_URL, ENCRYPTION_KEY, SIGNING_SECRET
npm ci
npx prisma migrate deploy
npm run db:seed
npm run dev                 # http://localhost:3000
```

## Vérifier

```bash
npm run lint && npx tsc --noEmit
npx vitest run                              # tests unitaires et API (base de test séparée)
npx playwright test tests/e2e --trace off   # parcours de bout en bout
```

## Pile technique

- Next.js 16 (App Router), React 19, TypeScript strict, Tailwind 4.
- Prisma 7 et PostgreSQL, Zod, pg-boss, @react-pdf/renderer.
- Vitest et Playwright pour les tests.
- Hébergement de la démo : Vercel avec une base Neon. Chaque push sur `main` redéploie.

## Documentation

`docs/` contient : ARCHITECTURE, DECISIONS, BACKLOG, SECURITY, DESIGN, MOTION, LICENCES et le **RAPPORT-FINAL**.

# Architecture — Kairn

> Plateforme SaaS B2B de Kairn SAS (société fictive) : service managé de conformité
> (facturation électronique, NIS2, RGPD, socle cyber) pour PME françaises de 10 à 250 salariés.

## 1. Vue d'ensemble

Kairn est un **monolithe modulaire Next.js (App Router)** écrit en TypeScript strict, adossé à
PostgreSQL. Un même code produit deux processus :

| Processus | Commande         | Rôle                                                              |
| --------- | ---------------- | ----------------------------------------------------------------- |
| `web`     | `npm start`      | Site public, application, API, pages publiques (Trust Center…)    |
| `worker`  | `npm run worker` | Tâches asynchrones pg-boss : emails, rappels, résumé hebdo, scans |

```mermaid
flowchart LR
  subgraph Navigateur
    V[Vitrine<br/>scroll natif · GSAP/Lenis desktop · R3F]
    A[Application<br/>Motion · Recharts]
    T[Trust Center / Rapport web<br/>lecture seule]
  end
  subgraph "Next.js (web)"
    MW[Middleware<br/>CSP nonce · en-têtes · session]
    RSC[Server Components<br/>+ Server Actions]
    API[Route handlers /api/*]
  end
  subgraph Domaine
    SVC[src/features/*<br/>services métier]
    SEC[src/server/*<br/>auth · rbac · tenant · audit-log · crypto]
  end
  W[Worker pg-boss]
  DB[(PostgreSQL)]
  S3[(Stockage S3 / local)]
  SMTP[SMTP / Resend]
  STRIPE[Stripe (test)]
  V & A & T --> MW --> RSC & API --> SVC --> SEC --> DB
  SVC --> S3
  SVC -- jobs --> DB --> W
  W --> SMTP
  API <-- webhooks signés --> STRIPE
```

## 2. Arborescence

```
content/              Données versionnées : référentiels YAML, pondérations, échéances,
                      chiffres sourcés, secteurs, offres, blog, pages légales
prisma/               Schéma, migrations SQL versionnées, seed de démonstration
src/app/              Routes Next.js
  (marketing)/        Vitrine : accueil 9 scènes, secteurs, offres, blog, légal, diagnostic
  (auth)/             Connexion, inscription, TOTP, invitation, mot de passe oublié
  app/                Application authentifiée (cockpit, audit, plan, preuves, rapports…)
  trust/[slug]/       Trust Center public d'un client
  r/[token]/          Rapport web partagé (lien signé, expirable, révocable)
  api/                Route handlers (webhooks, uploads, exports, health)
src/config/           company.ts (identité Kairn SAS), env.ts (validation Zod au démarrage)
src/design-system/    Jetons CSS, motion, sons, composants habillés
src/features/<module>/  Services métier, schémas Zod, composants spécifiques
src/server/           Socle transverse : db, auth, rbac, tenant, audit-log, security, jobs,
                      storage, email, pdf, logger
src/i18n/             Messages (fr par défaut, structure prête pour en)
tests/                unit · api · e2e · visual
```

## 3. Modules

| #   | Module           | Dossier                       | Points clés                                                      |
| --- | ---------------- | ----------------------------- | ---------------------------------------------------------------- |
| 1   | Onboarding       | `features/onboarding`         | SIREN (format + Luhn), invitations à usage unique, consentements |
| 2   | Audit            | `features/audit`              | Moteur piloté par YAML, autosave, historique, preuves            |
| 3   | Scoring & plan   | `features/scoring`, `actions` | Fonction pure, priorisation criticité × gain / effort            |
| 4   | Rapports         | `features/reports`            | Contenu figé, PDF @react-pdf, CSV, rapport web à lien signé      |
| 5   | Tableaux de bord | `features/dashboards`         | Client, consultant, super admin (MRR, churn, entonnoir)          |
| 6   | Abonnements      | `features/billing`            | Stripe Checkout, portail, webhooks idempotents, suspension douce |
| 7   | Prescripteurs    | `features/referral`           | Liens, attribution, commissions, consentement de partage         |
| 8   | CRM léger        | `features/crm`                | Pipeline, import CSV, séquences, désinscription                  |
| 9   | Administration   | `features/admin`              | Référentiels, modèles d'emails, offres, journal d'audit          |
| 10  | Trust Center     | `features/trust`              | Page publique, publication fine des preuves                      |

Chaque service métier reçoit un **contexte d'exécution** `Ctx = { user, membership, organizationId }`
obtenu côté serveur depuis la session ; il n'accepte jamais un `organizationId` venant du client
sans le confronter aux appartenances de l'utilisateur.

## 4. Modèle de données

```mermaid
erDiagram
  Organization ||--o{ Membership : has
  User ||--o{ Membership : has
  User ||--o{ Session : has
  Organization ||--o{ Invitation : issues
  Organization ||--o{ Consent : records
  User ||--o{ ConsultantAssignment : "consultant of"
  Organization ||--o{ ConsultantAssignment : "assigned to"
  Referential ||--o{ ReferentialVersion : versions
  Organization ||--o{ Assessment : runs
  ReferentialVersion ||--o{ Assessment : "based on"
  Assessment ||--o{ Answer : contains
  Answer ||--o{ AnswerRevision : history
  Organization ||--o{ Evidence : stores
  Answer }o--o{ Evidence : "justified by"
  Assessment ||--o{ ScoreSnapshot : produces
  Organization ||--o{ Action : plans
  Action }o--o{ Evidence : "proved by"
  Organization ||--o{ Report : generates
  Organization ||--o{ ShareLink : shares
  Organization ||--o| TrustCenter : publishes
  TrustCenter ||--o{ TrustItem : shows
  Organization ||--o| Subscription : pays
  Plan ||--o{ Subscription : priced
  Subscription ||--o{ Invoice : bills
  Prescriber ||--o{ Referral : brings
  Referral |o--o| Organization : converts
  Referral ||--o{ Commission : earns
  Prescriber ||--o{ SharingConsent : granted
  Lead ||--o{ LeadActivity : logs
  PublicDiagnostic |o--o| Lead : creates
  Organization ||--o{ Notification : receives
  Organization ||--o{ Milestone : reaches
  AuditLog }o--|| Organization : "scoped to (nullable)"
```

Règles :

- Toute table métier porte `organizationId` (non nul) + index. Les tables « plateforme »
  (`Plan`, `Referential`, `Lead`, `AuditLog` global) sont réservées au super admin.
- `AuditLog` est **append-only** (trigger SQL qui refuse `UPDATE`/`DELETE`) et chaîné
  (`hash = sha256(prevHash ‖ payload)`), ce qui rend toute altération détectable.
- Les secrets (TOTP, jetons d'intégration) sont chiffrés AES-256-GCM au niveau applicatif.
- Les jetons (invitation, réinitialisation, session) sont stockés **hachés** (SHA-256).

## 5. Flux d'authentification

```mermaid
sequenceDiagram
  participant U as Utilisateur
  participant W as Next.js
  participant DB as PostgreSQL
  U->>W: POST /login (email, mot de passe)
  W->>DB: rate-limit (IP + email), lecture User
  W->>W: argon2id.verify (temps constant même si l'email n'existe pas)
  alt échec
    W->>DB: failedLogins++ , lockedUntil progressif
    W-->>U: message générique
  else rôle admin/consultant ou TOTP activé
    W->>DB: Session(pending_mfa) jeton haché
    W-->>U: cookie __Host-kairn_session, redirection /login/totp
    U->>W: code TOTP
    W->>W: otplib verify (fenêtre ±1), anti-rejeu (dernier pas utilisé)
    W->>DB: Session.mfaVerifiedAt = now
  end
  W-->>U: cookie HttpOnly Secure SameSite=Lax, redirection /app
```

- Sessions en base (révocables), durée glissante 7 jours, absolue 30 jours, rotation à la connexion.
- CSRF : Server Actions (vérification d'origine native Next.js) + vérification `Origin` explicite sur
  les route handlers mutants ; cookies `SameSite=Lax`.
- Un administrateur ou consultant sans TOTP configuré est forcé vers l'enrôlement TOTP.

## 6. Flux de paiement

```mermaid
sequenceDiagram
  participant C as Client dirigeant
  participant K as Kairn
  participant S as Stripe (test)
  C->>K: Choisir une offre (effectif → prix)
  K->>K: authorize(billing:manage)
  K->>S: Checkout Session (customer, price, metadata.organizationId)
  S-->>C: Page de paiement Stripe
  S->>K: webhook checkout.session.completed (signé)
  K->>K: vérif signature + idempotence (StripeEvent.id unique)
  K->>K: Subscription active, audit log, email de bienvenue (job)
  S->>K: invoice.payment_failed
  K->>K: statut past_due, relances J+1/J+3/J+7 (jobs)
  K->>K: après N jours : suspension douce (lecture seule, données conservées)
```

## 7. Données réglementaires

Aucune échéance légale n'est codée en dur. Tout vit dans `content/` :

- `referentials/*.yaml` : questions, poids, criticité, références, actions recommandées ;
- `scoring.yaml` : multiplicateurs de criticité, poids des domaines, plafonds ;
- `regulatory-calendar.yaml` : échéances (avec statut `hypothèse à vérifier`) ;
- `stats.json` : chiffres de la vitrine, chacun avec source, URL et date de relevé.

Les référentiels sont importés en base sous forme de `ReferentialVersion` figée (snapshot JSON) ;
un audit reste lié à la version sur laquelle il a été réalisé. Les quatre domaines sont publiés
ensemble comme « Socle Kairn » (D-022).

### Rapports

```mermaid
flowchart LR
  A[Audit + plan + preuves] -->|buildReportData| D[(Report.data figé)]
  D --> P[PDF /api/reports/:id]
  D --> W[Page /r/:jeton]
  W --> P2[PDF /r/:jeton/pdf]
  A -->|à la volée| C[CSV /api/exports/plan, /reponses]
```

Un rapport est calculé une seule fois et stocké : le PDF, la page web et le PDF partagé lisent le
même contenu. Les exports CSV, eux, reflètent l'état du jour.

## 8. Observabilité

- Journaux JSON pino (`level`, `reqId`, `orgId` haché), sans secrets ni données personnelles.
- `GET /health` : état base + version ; `GET /health?deep=1` (admin) : file de jobs.

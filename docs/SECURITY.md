# Sécurité — modèle de menaces (STRIDE simplifié)

Cible : OWASP ASVS niveau 2, OWASP Top 10 2021.

## Actifs

Réponses d'audit et preuves des clients (confidentielles), identités et sessions, secrets TOTP,
données de facturation, journal d'audit, liens de partage, pages Trust Center.

## Frontières de confiance

Navigateur ↔ Next.js · Next.js ↔ PostgreSQL · Next.js ↔ stockage objet · Stripe → webhooks ·
Worker ↔ SMTP · visiteurs anonymes ↔ pages publiques (vitrine, diagnostic, Trust Center, rapport).

## STRIDE

| Menace                     | Exemple                                                                      | Contre-mesures                                                                                                                                                                                                                 |
| -------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **S**poofing               | Vol de session, bourrage d'identifiants                                      | Argon2id, verrouillage progressif, limitation de débit IP+email, TOTP obligatoire admin/consultant, cookies `__Host-` HttpOnly Secure SameSite=Lax, rotation de session                                                        |
| **T**ampering              | Modifier la réponse d'une autre org (IDOR), rejouer un webhook               | `tenantDb` + `authorize` sur chaque requête, validation Zod, signature Stripe + idempotence, journal d'audit chaîné et non modifiable                                                                                          |
| **R**epudiation            | « Ce n'est pas moi qui ai publié ce rapport »                                | Journal d'audit (acteur, action, cible, IP hachée, horodatage), immuable                                                                                                                                                       |
| **I**nformation disclosure | Fuite via logs, lien de partage deviné, preuve téléchargée par un tiers      | Logs sans PII ni secrets (redaction pino), jetons 256 bits signés HMAC, expirables et révocables, téléchargements via route contrôlée, chiffrement des secrets au repos, prescripteur sans accès aux données sans consentement |
| **D**enial of service      | Flood du diagnostic public ou du login, upload géant                         | Limitation de débit, taille max d'upload, pagination, timeouts                                                                                                                                                                 |
| **E**levation of privilege | Contributeur qui accède à la facturation, client qui appelle une route admin | RBAC centralisé (`permissions.ts`), contrôle côté serveur systématique, tests de matrice de permissions                                                                                                                        |

## Contrôles transverses

- **En-têtes** : CSP à nonce (`script-src 'self' 'nonce-…' 'strict-dynamic'`), `frame-ancestors 'none'`,
  HSTS 2 ans + preload, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` restrictive, `Cross-Origin-Opener-Policy: same-origin`.
- **CSRF** : Server Actions (contrôle d'origine natif) ; route handlers mutants : contrôle `Origin`/`Host`.
- **SSRF** : aucune URL fournie par l'utilisateur n'est récupérée côté serveur. Les webhooks sortants n'existent pas.
- **XSS** : React échappe par défaut ; aucun `dangerouslySetInnerHTML` hors JSON-LD sérialisé ; contenus MDX
  uniquement issus du dépôt ; CSP en filet.
- **Upload** : liste blanche MIME + vérification des octets magiques, taille max 15 Mo, nom assaini, stockage
  sous clé aléatoire, scan antivirus (interface remplaçable), téléchargement avec `Content-Disposition: attachment`.
- **Secrets** : uniquement via variables d'environnement validées au démarrage (Zod) ; `.env` ignoré par git.
- **Clés Stripe** : refus des clés `sk_live_`.
- **Suppression** : export puis suppression complète d'une organisation, journalisées.
- **Dépendances** : `npm audit --audit-level=high` en CI.

## Signalement

Écrire à l'adresse sécurité définie dans `src/config/company.ts` (fictive). `/.well-known/security.txt` publié.

## Vitrine (phase 3)

- **Diagnostic public** : réponses validées par Zod (exactement les 10 questions publiées), limitation
  de débit par IP hachée (20/h), jeton de rattachement email signé HMAC (un identifiant deviné ne
  suffit pas), consentements versionnés et horodatés, journal d'audit.
- **Markdown** (pages légales, blog) : fichiers du dépôt uniquement ; le HTML brut est échappé au
  rendu (`marked` avec renderer `html` neutralisé).
- **Désinscription** : jeton HMAC sans état, page de confirmation + POST en un clic (RFC 8058),
  idempotente, journalisée ; la liste de suppression est vérifiée à chaque envoi marketing.
- **security.txt** (RFC 9116) servi sur `/.well-known/security.txt`.
- **Aucun traceur** : parrainage par paramètre de lien, pas de cookie (D-019).

## Cœur métier (phase 4)

- **Isolation** : chaque service reçoit le contexte serveur et passe par `tenantDb` ; tests API
  dédiés (lecture, modification, partage et téléchargement du bien d'une autre organisation →
  introuvable). Les routes de téléchargement répondent 404, pas 403, pour ne rien révéler.
- **Droits** : `assertCan` dans chaque service, en plus des contrôles de page ; un contributeur ne
  génère, n'exporte ni ne partage ; le prescripteur n'accède à aucune donnée client.
- **Preuves** : type réel par octets magiques (l'extension annoncée doit concorder), liste
  blanche, 15 Mo, nom assaini, clé de stockage aléatoire, SHA-256 vérifié au téléchargement, scan
  avant stockage (D-026), réponse `attachment` + `nosniff` + `CSP: sandbox` + `no-store`.
- **Invitations et réinitialisations** : jetons aléatoires, stockés hachés, usage unique garanti par
  une mise à jour conditionnelle (pas de double acceptation concurrente), expiration 7 jours,
  limitation à 30 invitations par jour et par organisation.
- **Liens de partage de rapport** : jeton signé HMAC, condensat seul en base, durée 1 à 90 jours,
  révocable, compteur de vues ; page servie avec `Referrer-Policy: no-referrer`,
  `X-Robots-Tag: noindex` et `Cache-Control: private, no-store`. Le contenu est figé : un lien ne
  révèle jamais l'état actuel de l'audit.
- **CSV** : cellules commençant par `= + - @` (et tabulation, retour chariot) préfixées d'une
  apostrophe contre l'injection de formules.
- **Journal d'audit** : génération, téléchargement, partage, révocation, export, upload, rejet
  antivirus, changement d'organisation active ; chaîne vérifiable (D-027).
- **Limitation de débit** : la connexion est limitée à 5 tentatives par email et 10 par IP sur
  15 minutes ; nos propres scripts de capture s'y heurtent, c'est voulu.

## Revenus (phase 5)

- **Webhooks Stripe** : signature vérifiée sur le corps brut, horodatage borné, idempotence par
  `StripeEvent` (D-028) ; aucune clé réelle dans le dépôt ni dans la démo.
- **Prescripteurs** : cookie d'attribution signé (D-033), rôle sans organisation contrôlé par
  `requirePlatform` / `assertPlatform` ; aucune requête de conformité n'est faite pour un client
  sans consentement actif (D-034). Export CSV journalisé, paramètre `mois` validé.
- **Lien `/p/CODE`** : `Referrer-Policy: no-referrer`, `Cache-Control: private, no-store`,
  redirection 303 vers l'accueil ; code inconnu → aucun cookie.
- **CRM** : réservé au super-administrateur (2FA obligatoire) ; import limité à 2 Mo et
  2 000 lignes, validé ligne à ligne ; liste de suppression respectée ; chaque déplacement et
  note est journalisé.
- **Mode démo** : code TOTP affiché seulement pour le secret public de démo (D-036) ; la démo
  n'héberge que des données fictives (`.example`).

## Pilotage et administration (phase 6)

- Espaces plateforme contrôlés deux fois : page (`requirePlatform`, 404 sinon) et service
  (`assertPlatform`) ; actions serveur via `platformCtxOrThrow` (2FA exigée). Consultant : son
  portefeuille seulement (tests API et E2E) ; aucun accès au pilotage ni à l'administration.
- Import de référentiel : 2 Mo, JSON validé par schéma Zod + unicité des identifiants, stocké en
  brouillon ; export servi en pièce jointe `no-store`, réponse 404 hors droit.
- Journal : filtres validés par liste blanche de caractères (pas d'injection), pagination par
  identifiant ; la chaîne se vérifie depuis l'écran. Sur la base de développement locale, la
  chaîne est rompue à l'entrée 15 (modification manuelle d'une phase précédente) : c'est
  l'outil qui le détecte, comme prévu ; une base neuve (démo en ligne, CI) est intacte.
- Comptes : aucune donnée secrète sélectionnée ; un administrateur ne peut pas fermer ses propres
  sessions par erreur depuis cet écran.

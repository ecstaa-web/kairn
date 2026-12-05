# Sécurité — modèle de menaces (STRIDE simplifié)

Cible : OWASP ASVS niveau 2, OWASP Top 10 2021.

## Actifs
Réponses d'audit et preuves des clients (confidentielles), identités et sessions, secrets TOTP,
données de facturation, journal d'audit, liens de partage, pages Trust Center.

## Frontières de confiance
Navigateur ↔ Next.js · Next.js ↔ PostgreSQL · Next.js ↔ stockage objet · Stripe → webhooks ·
Worker ↔ SMTP · visiteurs anonymes ↔ pages publiques (vitrine, diagnostic, Trust Center, rapport).

## STRIDE

| Menace | Exemple | Contre-mesures |
| ------ | ------- | -------------- |
| **S**poofing | Vol de session, bourrage d'identifiants | Argon2id, verrouillage progressif, limitation de débit IP+email, TOTP obligatoire admin/consultant, cookies `__Host-` HttpOnly Secure SameSite=Lax, rotation de session |
| **T**ampering | Modifier la réponse d'une autre org (IDOR), rejouer un webhook | `tenantDb` + `authorize` sur chaque requête, validation Zod, signature Stripe + idempotence, journal d'audit chaîné et non modifiable |
| **R**epudiation | « Ce n'est pas moi qui ai publié ce rapport » | Journal d'audit (acteur, action, cible, IP hachée, horodatage), immuable |
| **I**nformation disclosure | Fuite via logs, lien de partage deviné, preuve téléchargée par un tiers | Logs sans PII ni secrets (redaction pino), jetons 256 bits signés HMAC, expirables et révocables, téléchargements via route contrôlée, chiffrement des secrets au repos, prescripteur sans accès aux données sans consentement |
| **D**enial of service | Flood du diagnostic public ou du login, upload géant | Limitation de débit, taille max d'upload, pagination, timeouts |
| **E**levation of privilege | Contributeur qui accède à la facturation, client qui appelle une route admin | RBAC centralisé (`permissions.ts`), contrôle côté serveur systématique, tests de matrice de permissions |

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

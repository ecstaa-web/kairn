---
title: "Sécurité"
description: "Comment Kairn protège vos données, et comment nous signaler une vulnérabilité."
updatedAt: "2026-12-05"
---

## Nos engagements

- **Isolation stricte** : chaque requête est filtrée par organisation côté serveur ; des tests automatisés prouvent qu'une organisation ne peut ni lire ni modifier les données d'une autre.
- **Authentification** : mots de passe hachés avec Argon2id, verrouillage progressif, double authentification (TOTP) obligatoire pour les comptes Kairn (administrateurs, consultants).
- **Chiffrement** : HTTPS partout (HSTS), secrets sensibles chiffrés au repos (AES-256-GCM), stockage des preuves chiffré.
- **Traçabilité** : journal d'audit en ajout seul, chaîné par empreintes, que la base refuse de modifier.
- **Partage maîtrisé** : liens de rapport signés, expirables et révocables.
- **Hygiène** : en-têtes de sécurité stricts (CSP à nonce), dépendances auditées à chaque intégration continue.

## Signaler une vulnérabilité

Écrivez à {{email.security}} (voir aussi `/.well-known/security.txt`). Merci de nous laisser un délai raisonnable avant toute publication et de ne pas accéder aux données d'autres clients. Nous accusons réception sous 3 jours ouvrés.

### Page de confiance publique (phase 6)

- Réservée au rôle `trust:manage` (dirigeant). Les preuves sont vérifiées dans l'organisation via `tenantDb`, et seules les preuves saines et en cours de validité sont acceptées.
- L'adresse est validée par une expression régulière avant toute requête. Une page non publiée ou inconnue renvoie une 404. Les réponses portent `Cache-Control: private, no-store` et `noindex` par défaut.
- Aucune clé de stockage, aucun nom de fichier ni aucune empreinte n'est exposé (vérifié par un test). Chaque modification est journalisée : `trust.updated`, `trust.published` et `trust.unpublished`, `trust.slug_rotated`.

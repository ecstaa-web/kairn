-- Trust Center : indexation explicite (refusée par défaut).
ALTER TABLE "TrustCenter" ADD COLUMN "indexable" BOOLEAN NOT NULL DEFAULT false;

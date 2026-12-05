import "server-only";
import { db } from "@/server/db";

/** Modèles portant un organizationId : toute requête via tenantDb y est automatiquement filtrée. */
export const TENANT_MODELS = new Set([
  "Membership",
  "ConsultantAssignment",
  "Invitation",
  "Consent",
  "Assessment",
  "Answer",
  "AnswerRevision",
  "Evidence",
  "ScoreSnapshot",
  "Action",
  "Report",
  "ShareLink",
  "TrustCenter",
  "Subscription",
  "Invoice",
  "Notification",
  "Milestone",
  "Activity",
  "SharingConsent",
]);

const WHERE_OPS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "delete",
  "deleteMany",
]);
const CREATE_OPS = new Set(["create", "createMany", "createManyAndReturn"]);

type Args = Record<string, unknown>;

export class TenantViolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TenantViolationError";
  }
}

function withOrgData(data: unknown, organizationId: string): Args {
  const d = (data ?? {}) as Args;
  if (d.organizationId !== undefined && d.organizationId !== organizationId) {
    throw new TenantViolationError("Écriture vers une autre organisation refusée");
  }
  if ("organization" in d) {
    throw new TenantViolationError("Utiliser organizationId (scalaire), pas une relation");
  }
  return { ...d, organizationId };
}

function guardNoOrgChange(data: unknown, organizationId: string) {
  const d = (data ?? {}) as Args;
  if (d.organizationId !== undefined && d.organizationId !== organizationId) {
    throw new TenantViolationError("Changement d'organisation interdit");
  }
}

/**
 * Renvoie un client Prisma restreint à une organisation. Lectures, mises à jour et suppressions
 * sont filtrées par organizationId ; les créations le reçoivent d'office. Toute requête sur un
 * modèle hors périmètre tenant est refusée.
 */
export function tenantDb(organizationId: string) {
  if (!organizationId) throw new TenantViolationError("organizationId manquant");
  return db.$extends({
    name: "tenant",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!TENANT_MODELS.has(model)) {
            throw new TenantViolationError(`Le modèle ${model} n'est pas accessible via tenantDb`);
          }
          const a = { ...(args as Args) };
          if (WHERE_OPS.has(operation)) {
            a.where = { ...((a.where as Args) ?? {}), organizationId };
            if ("data" in a) guardNoOrgChange(a.data, organizationId);
          } else if (CREATE_OPS.has(operation)) {
            a.data = Array.isArray(a.data)
              ? a.data.map((d) => withOrgData(d, organizationId))
              : withOrgData(a.data, organizationId);
          } else if (operation === "upsert") {
            a.where = { ...((a.where as Args) ?? {}), organizationId };
            a.create = withOrgData(a.create, organizationId);
            guardNoOrgChange(a.update, organizationId);
          } else {
            throw new TenantViolationError(
              `Opération ${operation} non prise en charge par tenantDb`,
            );
          }
          return query(a as typeof args);
        },
      },
    },
  });
}

export type TenantDb = ReturnType<typeof tenantDb>;

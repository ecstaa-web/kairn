import { describe, expect, it } from "vitest";
import { can, PERMISSIONS, type Permission } from "@/server/rbac";
import type { Role } from "@/generated/prisma/enums";

const allowed: Record<Role, Permission[]> = {
  SUPER_ADMIN: [...PERMISSIONS],
  CONSULTANT: [
    "org:read",
    "members:read",
    "assessment:read",
    "assessment:answer",
    "assessment:validate",
    "evidence:read",
    "evidence:upload",
    "actions:read",
    "actions:update",
    "actions:validate",
    "reports:read",
    "reports:generate",
    "reports:share",
    "portfolio:read",
  ],
  CLIENT_OWNER: [
    "org:read",
    "org:update",
    "org:export",
    "org:delete",
    "members:read",
    "members:manage",
    "assessment:read",
    "assessment:answer",
    "evidence:read",
    "evidence:upload",
    "evidence:delete",
    "actions:read",
    "actions:update",
    "reports:read",
    "reports:generate",
    "reports:share",
    "billing:read",
    "billing:manage",
    "trust:manage",
    "sharing:manage",
  ],
  CLIENT_CONTRIBUTOR: [
    "org:read",
    "members:read",
    "assessment:read",
    "assessment:answer",
    "evidence:read",
    "evidence:upload",
    "actions:read",
    "actions:update",
    "reports:read",
  ],
  PRESCRIBER: ["referral:read"],
};

describe("matrice RBAC (exhaustive)", () => {
  for (const role of Object.keys(allowed) as Role[]) {
    for (const permission of PERMISSIONS) {
      const expected = allowed[role].includes(permission);
      it(`${role} ${expected ? "peut" : "ne peut pas"} ${permission}`, () => {
        expect(can(role, permission)).toBe(expected);
      });
    }
  }
  it("aucun rôle = aucun droit", () => {
    expect(can(null, "org:read")).toBe(false);
  });
  it("le contributeur n'accède jamais à la facturation", () => {
    expect(can("CLIENT_CONTRIBUTOR", "billing:read")).toBe(false);
    expect(can("CLIENT_CONTRIBUTOR", "billing:manage")).toBe(false);
  });
  it("le prescripteur n'accède à aucune donnée de conformité", () => {
    for (const p of ["assessment:read", "evidence:read", "reports:read", "actions:read"] as const) {
      expect(can("PRESCRIBER", p)).toBe(false);
    }
  });
});

import { describe, expect, it } from "vitest";
import { assertCan, ForbiddenError, ReadOnlyError } from "@/server/auth/guard";

describe("garde de permission", () => {
  it("refuse une permission absente du rôle", () => {
    expect(() => assertCan({ role: "CLIENT_CONTRIBUTOR" }, "reports:generate")).toThrow(
      ForbiddenError,
    );
    expect(() => assertCan({ role: "CLIENT_OWNER" }, "reports:generate")).not.toThrow();
  });

  it("organisation suspendue : lecture, export et régularisation permis, écritures refusées", () => {
    const ctx = { role: "CLIENT_OWNER" as const, org: { status: "SUSPENDED" as const } };
    for (const p of [
      "org:read",
      "assessment:read",
      "reports:read",
      "org:export",
      "billing:read",
      "billing:manage",
      "org:delete",
    ] as const)
      expect(() => assertCan(ctx, p)).not.toThrow();
    for (const p of [
      "assessment:answer",
      "evidence:upload",
      "actions:update",
      "reports:generate",
      "reports:share",
      "members:manage",
    ] as const)
      expect(() => assertCan(ctx, p)).toThrow(ReadOnlyError);
  });

  it("une organisation active n'est pas restreinte", () => {
    expect(() =>
      assertCan({ role: "CLIENT_OWNER", org: { status: "ACTIVE" } }, "assessment:answer"),
    ).not.toThrow();
  });
});

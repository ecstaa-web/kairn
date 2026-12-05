import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { ForbiddenError } from "@/server/auth/guard";
import {
  acceptInvitation,
  createInvitation,
  listTeam,
  removeMember,
  revokeInvitation,
} from "@/features/team/service";
import { makeCtx, makeUser, resetDb } from "../support/db";

const ip = "ip-test";
const account = { name: "Invitée Exemple", password: "Une-phrase-solide-2026" };

describe("équipe et invitations", () => {
  beforeEach(resetDb);

  it("invite, puis l'invité crée son compte et rejoint l'organisation (usage unique)", async () => {
    const ctx = await makeCtx();
    const inv = await createInvitation(ctx, { email: "Nouvelle@Exemple.test" });
    if (!inv.ok) throw new Error(inv.error);
    const stored = await db.invitation.findUniqueOrThrow({ where: { id: inv.id } });
    expect(stored.email).toBe("nouvelle@exemple.test");
    expect(stored.tokenHash).not.toContain(inv.token.split(".")[0]!);
    const res = await acceptInvitation(inv.token, { newAccount: account }, ip);
    expect(res.ok).toBe(true);
    const m = await db.membership.findFirstOrThrow({
      where: { organizationId: ctx.org.id, user: { email: "nouvelle@exemple.test" } },
    });
    expect(m.role).toBe("CLIENT_CONTRIBUTOR");
    expect((await acceptInvitation(inv.token, { newAccount: account }, ip)).ok).toBe(false);
  });

  it("refuse une invitation expirée, révoquée ou falsifiée", async () => {
    const ctx = await makeCtx();
    const a = await createInvitation(ctx, { email: "a@exemple.test" });
    const b = await createInvitation(ctx, { email: "b@exemple.test" });
    if (!a.ok || !b.ok) throw new Error("invitation");
    await db.invitation.update({
      where: { id: a.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await revokeInvitation(ctx, b.id);
    expect((await acceptInvitation(a.token, { newAccount: account }, ip)).ok).toBe(false);
    expect((await acceptInvitation(b.token, { newAccount: account }, ip)).ok).toBe(false);
    expect((await acceptInvitation("faux.jeton", { newAccount: account }, ip)).ok).toBe(false);
  });

  it("une nouvelle invitation à la même adresse révoque la précédente", async () => {
    const ctx = await makeCtx();
    const first = await createInvitation(ctx, { email: "c@exemple.test" });
    await createInvitation(ctx, { email: "c@exemple.test" });
    if (!first.ok) throw new Error("invitation");
    expect((await acceptInvitation(first.token, { newAccount: account }, ip)).ok).toBe(false);
  });

  it("un compte connecté ne peut accepter que l'invitation qui lui est adressée", async () => {
    const ctx = await makeCtx();
    const other = await makeUser("autre@exemple.test");
    const inv = await createInvitation(ctx, { email: "cible@exemple.test" });
    if (!inv.ok) throw new Error("invitation");
    expect((await acceptInvitation(inv.token, { currentUser: other }, ip)).ok).toBe(false);
    const target = await makeUser("cible@exemple.test");
    expect((await acceptInvitation(inv.token, { currentUser: target }, ip)).ok).toBe(true);
  });

  it("le contributeur ne peut pas inviter ; on ne retire ni soi-même ni le dernier dirigeant", async () => {
    const contributor = await makeCtx("CLIENT_CONTRIBUTOR");
    await expect(createInvitation(contributor, { email: "x@exemple.test" })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    const owner = await makeCtx();
    const { members } = await listTeam(owner);
    expect((await removeMember(owner, members[0]!.id)).ok).toBe(false);
  });

  it("isolation : une organisation ne révoque pas l'invitation d'une autre", async () => {
    const a = await makeCtx("CLIENT_OWNER", "A");
    const b = await makeCtx("CLIENT_OWNER", "B");
    const inv = await createInvitation(b, { email: "d@exemple.test" });
    if (!inv.ok) throw new Error("invitation");
    expect(await revokeInvitation(a, inv.id)).toBe(false);
    expect((await listTeam(a)).invitations).toHaveLength(0);
  });
});

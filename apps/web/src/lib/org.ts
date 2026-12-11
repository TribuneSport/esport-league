import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";

export async function requireOrgAdmin(organizationId: string) {
  const user = await requireUser();
  const membership = await prisma.organizationMember.findFirst({
    where: {
      organizationId,
      userId: user.id,
      role: { in: ["OWNER", "COMPETITION_ADMIN"] },
    },
  });
  if (!membership) redirect("/organisations");
  return user;
}

export async function getOrgOwner(organizationId: string) {
  const user = await requireUser();
  const membership = await prisma.organizationMember.findFirst({
    where: { organizationId, userId: user.id, role: "OWNER" },
  });
  return membership ? user : null;
}
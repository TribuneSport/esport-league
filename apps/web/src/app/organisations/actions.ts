"use server";

import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";
import { slugify } from "@/lib/slug";

export async function createOrganization(formData: FormData) {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "")
    .trim()
    .slice(0, 500);

  if (name.length < 3 || name.length > 60) {
    redirect(
      "/organisations?erreur=" +
        encodeURIComponent("Le nom doit contenir entre 3 et 60 caractères."),
    );
  }

  const base = slugify(name) || "organisation";
  let slug = base;
  for (
    let i = 0;
    i < 5 && (await prisma.organization.findUnique({ where: { slug } }));
    i++
  ) {
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }

  await prisma.organization.create({
    data: {
      name,
      slug,
      description: description || null,
      members: { create: { userId: user.id, role: "OWNER" } },
    },
  });

  redirect("/organisations");
}
"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const role = z.enum(["VIEWER", "EDITOR", "ADMIN"]);
const account = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(180),
  password: z
    .string()
    .min(12)
    .max(72)
    .refine((s) => Buffer.byteLength(s) <= 72 && s.trim().length >= 12),
  role,
});
const change = z.object({
  id: z.string().min(1).max(150),
  version: z.string().datetime(),
  role,
  status: z.enum(["active", "inactive"]),
});
const path = "/admin/team";
function finish(state: string): never {
  revalidatePath(path);
  redirect(path + "?state=" + state);
}

export async function addMember(form: FormData) {
  const owner = await requireAdmin("team.manage");
  const input = account.safeParse(Object.fromEntries(form));
  if (!input.success) finish("invalid");
  const { name, email, role, password } = input.data;
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await prisma.$transaction(async (tx) => {
      const member = await tx.adminUser.create({
        data: { name, email, role, passwordHash },
        select: { id: true },
      });
      await tx.adminAuditLog.create({
        data: {
          userId: owner.id,
          action: "CREATE",
          entityType: "AdminUser",
          entityId: member.id,
          summary: "Ekip üyesi eklendi · " + role,
        },
      });
    });
  } catch (error) {
    finish(
      error instanceof Error && "code" in error && error.code === "P2002"
        ? "duplicate"
        : "error",
    );
  }
  finish("added");
}

export async function updateMember(form: FormData) {
  const owner = await requireAdmin("team.manage");
  const input = change.safeParse(Object.fromEntries(form));
  if (!input.success || input.data.id === owner.id) finish("invalid");
  const { id, role, status, version } = input.data;
  const isActive = status === "active";
  const result = await prisma.$transaction(async (tx) => {
    const member = await tx.adminUser.findUnique({
      where: { id },
      select: { role: true, isActive: true, updatedAt: true },
    });
    if (
      !member ||
      member.role === "OWNER" ||
      member.updatedAt.toISOString() !== version
    )
      return "conflict";
    if (member.role === role && member.isActive === isActive)
      return "unchanged";
    const updated = await tx.adminUser.updateMany({
      where: { id, role: member.role, updatedAt: member.updatedAt },
      data: { role, isActive },
    });
    if (updated.count !== 1) return "conflict";
    await tx.adminSession.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.adminAuditLog.create({
      data: {
        userId: owner.id,
        entityType: "AdminUser",
        entityId: id,
        action: "UPDATE",
        summary:
          "Ekip erişimi güncellendi · " +
          member.role +
          " → " +
          role +
          " · " +
          (isActive ? "Aktif" : "Pasif"),
        beforeJson: { role: member.role, isActive: member.isActive },
        afterJson: { role, isActive },
      },
    });
    return "saved";
  });
  finish(result);
}

"use server";
import { stageOf } from "@/lib/ai/insights";
import { redirect } from "next/navigation";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function deleteAssistantLead(formData: FormData) {
  await requireAdmin("inbox.manage");
  const id = formData.get("id");
  if (typeof id !== "string" || !/^[a-f0-9-]{36}$/i.test(id)) return;
  await prisma.$executeRaw`DELETE FROM "AssistantLead" WHERE "id" = ${id}`;
  revalidatePath("/admin/assistant");
}

export async function setStage(form: FormData) {
  const user = await requireAdmin("inbox.manage");
  const parsed = z
    .object({
      id: z.string().uuid(),
      stage: z.enum(["new", "contacted", "won", "lost"]),
      version: z.string().max(80),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const { id, stage, version } = parsed.data;
  const ok = await prisma.$transaction(async (tx) => {
    const rows =
      await tx.$queryRaw`SELECT id FROM "AssistantLead" WHERE id=${id} AND "createdAt">NOW()-interval '30 days' FOR UPDATE`;
    if (!Array.isArray(rows) || !rows.length) return false;
    const previous = await tx.adminAuditLog.findFirst({
      where: { entityType: "LeadStage", entityId: id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    if ((previous?.id ?? "") !== version) return false;
    if (stageOf(previous?.afterJson) !== stage)
      await tx.adminAuditLog.create({
        data: {
          userId: user.id,
          action: "UPDATE",
          entityType: "LeadStage",
          entityId: id,
          summary: "Lead status · " + stage,
          beforeJson: stageOf(previous?.afterJson),
          afterJson: stage,
        },
      });
    return true;
  });
  revalidatePath("/admin/assistant");
  if (!ok) redirect("/admin/assistant?conflict=1");
}

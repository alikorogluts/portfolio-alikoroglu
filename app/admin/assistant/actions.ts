"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function deleteAssistantLead(formData: FormData) {
  await requireAdmin("inbox.manage");
  const id=formData.get("id");
  if (typeof id!=="string" || !/^[a-f0-9-]{36}$/i.test(id)) return;
  await prisma.$executeRaw`DELETE FROM "AssistantLead" WHERE "id" = ${id}`;
  revalidatePath("/admin/assistant");
}

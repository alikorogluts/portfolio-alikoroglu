import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { options, readReplies } from "@/lib/ai/options";
import { dailyLimit } from "@/lib/ai/assistant-control";
import { encryptTwoFactorSecret } from "@/lib/two-factor";
import { AdminShell } from "../../admin-shell";
import { PolicyEditor } from "./PolicyEditor";
import { encodePolicy, policySchema } from "@/lib/ai/routing";
import { z } from "zod";

const path = "/admin/assistant/settings";
async function owner() {
  const user = await requireAdmin();
  if (user.role !== "OWNER") redirect("/admin");
  return user;
}
async function save(form: FormData) {
  "use server";
  const user = await owner();
  const validated = z
    .object({
      revision: z.coerce.number().int().nonnegative(),
      daily: z.coerce.number().int().min(1).max(dailyLimit()),
      rpm: z.coerce.number().int().min(1).max(10),
      visitor: z.coerce.number().int().min(1).max(40),
      policy: z.string().max(65000),
      messages: z.string().trim().max(11000),
    })
    .safeParse(Object.fromEntries(form));
  if (!validated.success) redirect(path + "?state=invalid");
  const { daily, rpm, visitor, revision, messages } = validated.data;
  let raw: unknown;
  try {
    raw = JSON.parse(validated.data.policy);
  } catch {
    redirect(path + "?state=invalid");
  }
  const parsed = policySchema.safeParse(raw);
  if (!parsed.success) redirect(path + "?state=invalid");
  const rules = encodePolicy(parsed.data);
  const lines = [
    ...new Set(
      messages
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  if (
    lines.length === 1 ||
    lines.length > 20 ||
    lines.some((s) => s.length > 500)
  )
    redirect(path + "?state=invalid");
  const replies = lines.length
    ? encryptTwoFactorSecret("assistant:" + JSON.stringify(lines))
    : null;
  const changed = await prisma.$transaction(async (tx) => {
    const updated =
      revision === 0
        ? await tx.$executeRaw`INSERT INTO "AssistantOptions" (id,revision,daily,rpm,visitor,rules,replies)
      VALUES (1,1,${daily},${rpm},${visitor},${rules},${replies}) ON CONFLICT DO NOTHING`
        : await tx.$executeRaw`UPDATE "AssistantOptions" SET revision=revision+1,daily=${daily},rpm=${rpm},
      visitor=${visitor},rules=${rules},replies=${replies} WHERE id=1 AND revision=${revision}`;
    if (updated)
      await tx.adminAuditLog.create({
        data: {
          userId: user.id,
          action: "UPDATE",
          entityType: "AssistantOptions",
          entityId: "1",
          summary: "Asistan ayarları güncellendi · Sürüm " + (revision + 1),
        },
      });
    return updated;
  });
  redirect(path + (changed ? "?state=saved" : "?state=conflict"));
}
const field =
  "mt-2 block w-full rounded-xl border border-white/15 bg-black/20 p-3";
export default async function Settings({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  await owner();
  const config = await options();
  const messages: string[] = JSON.parse(readReplies(config.replies) ?? "[]");
  const { state } = await searchParams;
  return (
    <AdminShell
      title="Asistan ayarları"
      description="Yalnızca site sahibi bu ayarları değiştirebilir. Gizlilik ve erişim kontrolleri daima açık kalır."
    >
      <form
        action={save}
        key={config.revision}
        className="max-w-5xl space-y-5 text-sm text-white/80"
      >
        <input type="hidden" name="revision" value={config.revision} />
        {state && (
          <p role="status" className="rounded-xl bg-white/10 p-4">
            {state === "saved"
              ? "Ayarlar kaydedildi."
              : state === "conflict"
                ? "Ayarlar başka bir oturumda değişti. Yeni değerleri kontrol edin."
                : "Kuralları, limitleri ve özel yanıt sayısını kontrol edin."}
          </p>
        )}
        <PolicyEditor initial={config.policy}>
          <section className="rounded-xl border border-white/10 p-5">
            <h2 className="mb-4 text-base font-medium">Gemini sınırları</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {(
                [
                  ["daily", "Site / gün", dailyLimit()],
                  ["rpm", "Site / dakika", 10],
                  ["visitor", "Ziyaretçi ağı / gün", 40],
                ] as const
              ).map(([name, label, max]) => (
                <label key={name}>
                  {label} (1–{max})
                  <input
                    className={field}
                    required
                    type="number"
                    name={name}
                    min={1}
                    max={max}
                    defaultValue={config[name]}
                  />
                </label>
              ))}
            </div>
          </section>
          <details className="rounded-xl border border-white/10 p-5">
            <summary className="cursor-pointer text-base">
              Özel yanıtlar
            </summary>
            <label className="mt-4 block">
              Her satıra bir yanıt yazın. 2–20 farklı yanıt, her biri en fazla
              500 karakter. Boş bırakırsanız sunucu varsayılanları kullanılır.
              <textarea
                name="messages"
                autoComplete="off"
                rows={6}
                className={field}
                maxLength={11000}
                defaultValue={messages.join("\n")}
              />
            </label>
          </details>
        </PolicyEditor>
      </form>
    </AdminShell>
  );
}

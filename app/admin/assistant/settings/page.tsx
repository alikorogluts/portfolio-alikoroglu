import { adminTr } from "@/app/admin/locale";
import { revalidatePath } from "next/cache";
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
  const user = await requireAdmin("assistant.configure");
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
      messages: z.string().trim().max(11000).optional(),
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
      (messages ?? "")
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
  const replies =
    messages === undefined
      ? (await options()).replies
      : lines.length
        ? encryptTwoFactorSecret("assistant:" + JSON.stringify(lines))
        : null;
  const changed = await prisma.$transaction(async (tx) => {
    const updated =
      revision === 0
        ? await tx.$executeRaw`INSERT INTO "AssistantOptions" (id,revision,daily,rpm,visitor,rules,replies)
      VALUES (1,1,${daily},${rpm},${visitor},${rules},${replies}) ON CONFLICT (id) DO UPDATE SET revision=1,
      daily=EXCLUDED.daily,rpm=EXCLUDED.rpm,visitor=EXCLUDED.visitor,rules=EXCLUDED.rules,replies=EXCLUDED.replies
      WHERE "AssistantOptions".revision=0`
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
  if (changed) revalidatePath("/admin/assistant", "layout");
  redirect(path + (changed ? "?state=saved" : "?state=conflict"));
}
const field =
  "mt-2 block w-full rounded-xl border border-white/15 bg-black/20 p-3";
export default async function Settings({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const tr = await adminTr();

  await owner();
  const config = await options();
  let messages: string[] = [];
  let unreadable = false;
  try {
    messages = JSON.parse(readReplies(config.replies) ?? "[]");
  } catch {
    unreadable = true;
  }
  const { state } = await searchParams;
  return (
    <AdminShell
      title={tr ? "Asistan ayarları" : "Assistant settings"}
      description={
        tr
          ? "Yalnızca site sahibi bu ayarları değiştirebilir. Gizlilik ve erişim kontrolleri daima açık kalır."
          : "Only the site owner can change these settings. Privacy and access checks always apply."
      }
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
              ? tr
                ? "Ayarlar kaydedildi."
                : "Settings saved."
              : state === "conflict"
                ? tr
                  ? "Ayarlar başka bir oturumda değişti. Yeni değerleri kontrol edin."
                  : "Settings changed in another session. Review the latest values."
                : tr
                  ? "Kuralları, limitleri ve özel yanıt sayısını kontrol edin."
                  : "Check rules, limits and private reply count."}
          </p>
        )}
        <PolicyEditor initial={config.policy}>
          <section className="rounded-xl border border-white/10 p-5">
            <h2 className="mb-4 text-base font-medium">
              {tr ? "Gemini sınırları" : "Gemini limits"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {(
                [
                  ["daily", tr ? "Site / gün" : "Site / day", dailyLimit()],
                  ["rpm", tr ? "Site / dakika" : "Site / minute", 10],
                  [
                    "visitor",
                    tr ? "Ziyaretçi ağı / gün" : "Visitor network / day",
                    40,
                  ],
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
          {unreadable ? (
            <p role="alert">
              {tr
                ? "Özel yanıtların şifresi çözülemedi. Bu kayıtlar korunacak."
                : "Private replies could not be decrypted. They will remain unchanged."}
            </p>
          ) : (
            <details className="rounded-xl border border-white/10 p-5">
              <summary className="cursor-pointer text-base">
                {tr ? "Özel yanıtlar" : "Private replies"}
              </summary>
              <label className="mt-4 block">
                {tr
                  ? "Her satıra bir yanıt yazın. 2–20 farklı yanıt, her biri en fazla 500 karakter. Boş bırakırsanız sunucu varsayılanları kullanılır."
                  : "Enter 2–20 distinct replies, one per line, up to 500 characters each. Leave empty to use server defaults."}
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
          )}
        </PolicyEditor>
      </form>
    </AdminShell>
  );
}

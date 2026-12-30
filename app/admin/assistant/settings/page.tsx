import { adminTr } from "@/app/admin/locale";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { options, readReplies } from "@/lib/ai/options";
import { dailyLimit } from "@/lib/ai/assistant-control";
import { encryptTwoFactorSecret } from "@/lib/two-factor";
import { AdminShell } from "../../admin-shell";
import { ConfirmSubmitButton } from "../../form-controls";
import { ChatLab } from "./ChatLab";
import { subjects } from "@/lib/ai/insights";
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
  const current = await options();
  if (current.revision !== revision) redirect(path + "?state=conflict");
  const replies =
    messages === undefined
      ? current.replies
      : lines.length
        ? encryptTwoFactorSecret("assistant:" + JSON.stringify(lines))
        : null;
  await writeVersion(user.id, current, { daily, rpm, visitor, rules, replies });
}
async function restore(form: FormData) {
  "use server";
  const user = await owner();
  const current = await options();
  if (String(current.revision) !== form.get("revision"))
    redirect(path + "?state=conflict");
  const entry = await prisma.adminAuditLog.findFirst({
    where: {
      id: String(form.get("entry")),
      entityType: "AssistantOptions",
      entityId: "1",
      action: "UPDATE",
    },
    select: { beforeJson: true },
  });
  const previous = policySchema.safeParse(entry?.beforeJson);
  if (!previous.success) redirect(path + "?state=invalid");
  await writeVersion(
    user.id,
    current,
    {
      daily: current.daily,
      rpm: current.rpm,
      visitor: current.visitor,
      rules: encodePolicy(previous.data),
      replies: current.replies,
    },
    true,
  );
}
type Config = Awaited<ReturnType<typeof options>>;
async function writeVersion(
  userId: string,
  current: Config,
  values: Pick<Config, "daily" | "rpm" | "visitor" | "rules" | "replies">,
  restoring = false,
) {
  const revision = current.revision;
  const { daily, rpm, visitor, rules, replies } = values;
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
          userId,
          beforeJson: current.policy,
          afterJson: { revision: revision + 1, restoring },
          action: "UPDATE",
          entityType: "AssistantOptions",
          entityId: "1",
          summary:
            (restoring ? "Rules restored" : "Assistant updated") +
            " · v" +
            (revision + 1),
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
  searchParams: Promise<{ state?: string; topic?: string }>;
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
  const { state, topic } = await searchParams;
  const list = await prisma.adminAuditLog.findMany({
    where: { entityType: "AssistantOptions", entityId: "1" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      beforeJson: true,
      summary: true,
      createdAt: true,
      user: { select: { email: true } },
    },
    take: 30,
  });
  const suggested =
    topic && Object.hasOwn(subjects, topic)
      ? subjects[topic as keyof typeof subjects][tr ? 2 : 3]
      : "";

  return (
    <AdminShell
      title={tr ? "Asistan ayarları" : "Assistant settings"}
      description={
        tr
          ? "Yalnızca site sahibi bu ayarları değiştirebilir. Gizlilik ve erişim kontrolleri daima açık kalır."
          : "Only the site owner can change these settings. Privacy and access checks always apply."
      }
    >
      <ChatLab />
      <details className="mb-5 max-w-5xl rounded-xl border border-white/10 p-4 text-sm">
        <summary className="cursor-pointer text-teal-200">
          {tr ? "Kural geçmişi" : "Rule history"} · v{config.revision}
        </summary>
        <p className="my-3 text-slate-400">
          {tr
            ? "Son 30 değişiklik. Geri alma yalnızca kaydedilmiş kuralları ve yanıt tercihlerini etkiler. Limitler ve özel mesajlar korunur."
            : "Last 30 changes. Restore rolls back saved rules and response preferences only. Limits and private replies stay unchanged."}
        </p>
        {!list.length && <p>{tr ? "Değişiklik yok" : "No changes yet"}</p>}
        {list.map((entry) => {
          const before = policySchema.safeParse(entry.beforeJson);
          return (
            <div className="border-t border-white/10 py-3" key={entry.id}>
              <p>
                {entry.createdAt.toLocaleString(tr ? "tr-TR" : "en-US", {
                  timeZone: "Europe/Istanbul",
                })}{" "}
                · {entry.user?.email} · {entry.summary.match(/v\d+$/)?.[0]}
              </p>
              {before.success ? (
                <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
                  <details className="min-w-0 flex-1">
                    <summary className="cursor-pointer">
                      {tr ? "Önceki ayarlar" : "Previous settings"} ·{" "}
                      {before.data.routes.length} {tr ? "kural" : "rules"}
                    </summary>
                    <div className="mt-2 max-h-72 space-y-2 overflow-auto rounded-lg bg-black/20 p-3">
                      <p>
                        {before.data.mode === "site"
                          ? tr
                            ? "Site"
                            : "Site only"
                          : "Gemini"}{" "}
                        · {before.data.cacheMinutes}{" "}
                        {tr ? "dk önbellek" : "min cache"}
                      </p>
                      {before.data.routes.map((r, i) => (
                        <p key={i} className="border-t border-white/10 pt-2">
                          <strong>{r.trigger}</strong> ·{" "}
                          {r.match === "phrase"
                            ? tr
                              ? "İçerir"
                              : "Contains"
                            : tr
                              ? "Tam"
                              : "Exact"}{" "}
                          →{" "}
                          {
                            {
                              offer: tr ? "İş teklifi" : "Job offer",
                              block: tr ? "Engelle" : "Block",
                              reply: tr ? "Yanıt" : "Reply",
                              gemini: "Gemini",
                            }[r.action]
                          }{" "}
                          {r.value}
                        </p>
                      ))}
                      {before.data.blocked && (
                        <p>
                          {tr ? "Engel listesi" : "Blocked terms"} ·{" "}
                          {before.data.blocked}
                        </p>
                      )}
                      <details>
                        <summary>{tr ? "Tüm alanlar" : "All fields"}</summary>
                        <pre className="whitespace-pre-wrap break-all text-xs">
                          {JSON.stringify(before.data, null, 2)}
                        </pre>
                      </details>
                    </div>
                  </details>
                  <form action={restore}>
                    <input type="hidden" name="entry" value={entry.id} />
                    <input
                      type="hidden"
                      name="revision"
                      value={config.revision}
                    />
                    <ConfirmSubmitButton
                      title={
                        tr
                          ? "Önceki kurallar geri yüklensin mi?"
                          : "Restore previous rules?"
                      }
                      description={
                        tr
                          ? "Kaydedilmemiş değişiklikler kaybolacak."
                          : "Unsaved edits will be lost."
                      }
                      confirmLabel={tr ? "Geri yükle" : "Restore"}
                    >
                      {tr ? "Geri yükle" : "Restore"}
                    </ConfirmSubmitButton>
                  </form>
                </div>
              ) : (
                <p className="text-slate-400">
                  {tr
                    ? "Eski kayıt, kopya yok"
                    : "Legacy entry without a snapshot"}
                </p>
              )}
            </div>
          );
        })}
      </details>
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
        <PolicyEditor initial={config.policy} suggested={suggested}>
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

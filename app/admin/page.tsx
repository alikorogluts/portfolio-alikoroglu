import { can, roleNames } from "@/lib/admin-access";
import Link from "next/link";
import {
  Mail,
  FolderKanban,
  Bot,
  BriefcaseBusiness,
  ChevronRight,
  ArrowUpRight,
  TriangleAlert,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dailyStats } from "@/lib/ai/usage";
import { options } from "@/lib/ai/options";
import { mailStatus } from "@/lib/notify-owner";
import { AdminShell } from "./admin-shell";
import { StatCard, SectionCard } from "./admin-ui";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ access?: string }>;
}) {
  const user = await requireAdmin("account.self");
  const denied = (await searchParams).access === "denied";
  const allowed = can(user.role, "inbox.manage");
  const notice = denied ? (
    <p
      role="alert"
      className="mb-5 rounded-lg bg-amber-300/10 p-4 text-sm text-amber-200"
    >
      Bu işlem için yetkiniz yok. Gerekirse site sahibiyle görüşün.
    </p>
  ) : null;
  if (!allowed) {
    const [total, published] = await Promise.all([
      prisma.portfolioProject.count(),
      prisma.portfolioProject.count({ where: { isPublished: true } }),
    ]);
    const write = can(user.role, "content.write");
    return (
      <AdminShell
        title="Genel bakış"
        description={
          roleNames[user.role] +
          " · " +
          (write
            ? "İçerikleri düzenleyebilir ve yayımlayabilirsiniz. Silme işlemleri yöneticilere aittir."
            : "Projeleri görüntüleyebilir ve kendi hesabınızı yönetebilirsiniz.")
        }
      >
        {notice}
        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/admin/projects?status=live">
            <StatCard
              label="Yayındaki projeler"
              value={String(published)}
              description="Yayını incele"
              icon={FolderKanban}
            />
          </Link>
          <Link href="/admin/projects?status=draft">
            <StatCard
              label="Taslaklar"
              value={String(total - published)}
              description="Taslakları incele"
              icon={FolderKanban}
            />
          </Link>
        </div>
        <div className="mt-6 flex flex-wrap gap-5 text-sm text-teal-200">
          {write && (
            <>
              <Link href="/admin/projects/new">Proje ekle →</Link>
              <Link href="/admin/media">Medya yükle →</Link>
            </>
          )}
          <Link href="/admin/security">Hesap güvenliği →</Link>
        </div>
      </AdminShell>
    );
  }
  const [published, total, unread, messages, failed, account, assistant] =
    await Promise.all([
      prisma.portfolioProject.count({ where: { isPublished: true } }),
      prisma.portfolioProject.count(),
      prisma.contactMessage.count({
        where: { archivedAt: null, isRead: false },
      }),
      prisma.contactMessage.findMany({
        where: { archivedAt: null },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          name: true,
          subject: true,
          isRead: true,
          createdAt: true,
        },
      }),
      prisma.adminLoginLog.count({
        where: {
          status: { in: ["FAILED", "TWO_FACTOR_FAILED", "LOCKED"] },
          createdAt: { gte: new Date(Date.now() - 86400000) },
        },
      }),
      prisma.adminUser.findUnique({
        where: { id: user.id },
        select: { twoFactorEnabled: true, lastLoginAt: true },
      }),
      allowed
        ? Promise.all([
            dailyStats(),
            options(),
            prisma.$queryRaw<
              { id: string; name: string; createdAt: Date; jobs: boolean }[]
            >`SELECT id,name,"createdAt",'Hiring / collaboration'=ANY(topics) AS jobs FROM "AssistantLead" WHERE "createdAt">=NOW()-INTERVAL '30 days' ORDER BY "createdAt" DESC`,
          ]).catch(() => null)
        : null,
    ]);
  const [stats, config, leads] = assistant ?? [
    {} as Record<string, number>,
    null,
    [],
  ];
  const jobs = leads.filter((l) => l.jobs).length;
  const errors = [
    "mail-config",
    "mail-auth",
    "mail-from",
    "mail-limit",
    "mail-error",
  ].reduce((n, k) => n + (stats[k] || 0), 0);
  const cards = [
    {
      href: "messages?status=unread",
      label: "Okunmamış mesaj",
      value: String(unread),
      description: "Gelen kutusuna git",
      icon: Mail,
    },
    ...(allowed
      ? [
          {
            href: "assistant",
            label: "İş fırsatı",
            value: assistant ? String(jobs) : "—",
            description: assistant
              ? leads.length + " talep · Son 30 gün"
              : "Veri alınamadı",
            icon: BriefcaseBusiness,
          },
          {
            href: "assistant#usage",
            label: "Gemini kullanımı",
            value: config ? (stats.gemini || 0) + " / " + config.daily : "—",
            description:
              config?.policy.mode === "site"
                ? "Site modu açık"
                : "Bugün · " + (stats.tokens || 0) + " token",
            icon: Bot,
          },
        ]
      : []),
    {
      href: "projects",
      label: "Yayındaki proje",
      value: String(published),
      description: total - published + " taslak",
      icon: FolderKanban,
    },
  ];
  const feed = [
    ...messages.map((m) => ({
      ...m,
      href: "messages#msg-" + m.id,
      kind: m.isRead ? "Mesaj" : "Yeni mesaj",
    })),
    ...leads.slice(0, 6).map((l) => ({
      ...l,
      href: "assistant#lead-" + l.id,
      kind: l.jobs ? "İş fırsatı" : "Talep",
      subject: "Asistan üzerinden iletişim",
    })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 6);
  return (
    <AdminShell
      title="Genel bakış"
      description="İletişim talepleri, yayın durumu ve bugün dikkat gerektiren işlemler."
    >
      {notice}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ href, ...card }) => (
          <Link
            className="rounded-xl transition hover:ring-1 hover:ring-teal-200/50"
            href={"/admin/" + href}
            key={href}
          >
            <StatCard {...card} tone="success" />
          </Link>
        ))}
      </div>
      <div className="my-5 grid items-start gap-5 xl:grid-cols-[1.8fr_1fr]">
        <SectionCard>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-medium">Son talepler</h2>
            <Link href="/admin/messages" className="text-sm text-teal-200">
              Gelen kutusu →
            </Link>
          </div>
          {!feed.length && (
            <p className="py-8 text-sm text-slate-400">
              Henüz iletişim talebi gelmedi.
            </p>
          )}
          {feed.map((m) => (
            <Link
              href={"/admin/" + m.href}
              key={m.href}
              className="flex items-center gap-3 border-t border-white/10 py-4 text-sm hover:text-teal-200"
            >
              <span className="min-w-0 flex-1">
                <strong className="block truncate font-medium">{m.name}</strong>
                <span className="mt-1 block truncate text-xs text-slate-400">
                  {m.subject}
                </span>
              </span>
              <span className="text-right text-xs text-teal-200">
                {m.kind}
                <time className="mt-1 block text-slate-400">
                  {m.createdAt.toLocaleString("tr-TR", {
                    timeZone: "Europe/Istanbul",
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </span>
              <ChevronRight size={16} />
            </Link>
          ))}
        </SectionCard>
        <div className="grid gap-4">
          <SectionCard>
            <h2 className="mb-3 font-medium">Hızlı işlemler</h2>
            {[
              ["projects/new", "Proje ekle"],
              ...(can(user.role, "assistant.configure")
                ? [["assistant/settings", "Asistanı yapılandır"]]
                : []),
              ...(can(user.role, "team.manage")
                ? [["team", "Ekip ve yetkiler"]]
                : []),
              ["settings", "Site ayarları"],
              ["audit-logs", "İşlem geçmişi"],
            ].map(([path, label]) => (
              <Link
                key={path}
                href={"/admin/" + path}
                className="flex items-center justify-between py-2.5 text-sm text-slate-300 hover:text-teal-200"
              >
                {label}
                <ArrowUpRight size={16} />
              </Link>
            ))}
          </SectionCard>
          <SectionCard className="space-y-3 text-sm">
            <h2 className="text-base font-medium">Sistem durumu</h2>
            {allowed &&
              (!assistant ||
                errors > 0 ||
                mailStatus() !== "resend" ||
                stats.failed > 0 ||
                !process.env.GEMINI_API_KEY) && (
                <Link
                  href="/admin/assistant#usage"
                  className="flex gap-2 text-amber-200"
                >
                  <TriangleAlert size={18} />
                  Asistan veya e-posta ayarlarını kontrol et
                </Link>
              )}
            <Link href="/admin/security" className="block text-slate-300">
              İki adımlı doğrulama ·{" "}
              {account?.twoFactorEnabled ? "Açık" : "Kapalı"}
            </Link>
            <Link href="/admin/audit-logs" className="block text-slate-300">
              Son 24 saatte {failed} başarısız giriş
            </Link>
            {account?.lastLoginAt && (
              <p className="text-xs text-slate-400">
                Son giriş ·{" "}
                {account.lastLoginAt.toLocaleString("tr-TR", {
                  timeZone: "Europe/Istanbul",
                })}
              </p>
            )}
          </SectionCard>
        </div>
      </div>
    </AdminShell>
  );
}

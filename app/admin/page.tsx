import {adminTr} from "@/app/admin/locale";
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
 const tr=await adminTr();

  const user = await requireAdmin("account.self");
  const denied = (await searchParams).access === "denied";
  const allowed = can(user.role, "inbox.manage");
  const notice = denied ? (
    <p
      role="alert"
      className="mb-5 rounded-lg bg-amber-300/10 p-4 text-sm text-amber-200"
    >
      {tr ? "Bu işlem için yetkiniz yok. Gerekirse site sahibiyle görüşün." : "You do not have permission for this action. Contact the site owner if needed."}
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
        title={tr ? "Genel bakış" : "Overview"}
        description={
          (tr ? roleNames[user.role] : user.role) +
          " · " +
          (write
            ? (tr ? "İçerikleri düzenleyebilir ve yayımlayabilirsiniz. Silme işlemleri yöneticilere aittir." : "You can edit and publish content. Only administrators can delete records.")
            : (tr ? "Projeleri görüntüleyebilir ve kendi hesabınızı yönetebilirsiniz." : "View projects and manage your account."))
        }
      >
        {notice}
        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/admin/projects?status=live">
            <StatCard
              label={tr ? "Yayındaki projeler" : "Published projects"}
              value={String(published)}
              description={tr ? "Yayını incele" : "View published projects"}
              icon={FolderKanban}
            />
          </Link>
          <Link href="/admin/projects?status=draft">
            <StatCard
              label={tr ? "Taslaklar" : "Drafts"}
              value={String(total - published)}
              description={tr ? "Taslakları incele" : "View drafts"}
              icon={FolderKanban}
            />
          </Link>
        </div>
        <div className="mt-6 flex flex-wrap gap-5 text-sm text-teal-200">
          {write && (
            <>
              <Link href="/admin/projects/new">{tr ? "Proje ekle →" : "Add project →"}</Link>
              <Link href="/admin/media">{tr ? "Medya yükle →" : "Upload media →"}</Link>
            </>
          )}
          <Link href="/admin/security">{tr ? "Hesap güvenliği →" : "Account security →"}</Link>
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
      label: (tr ? "Okunmamış mesaj" : "Unread messages"),
      value: String(unread),
      description: (tr ? "Gelen kutusuna git" : "Open inbox"),
      icon: Mail,
    },
    ...(allowed
      ? [
          {
            href: "assistant",
            label: (tr ? "İş fırsatı" : "Job opportunity"),
            value: assistant ? String(jobs) : "—",
            description: assistant
              ? leads.length + " " + (tr ? "talep · Son 30 gün" : "requests · Last 30 days")
              : (tr ? "Veri alınamadı" : "Data unavailable"),
            icon: BriefcaseBusiness,
          },
          {
            href: "assistant#usage",
            label: (tr ? "Gemini kullanımı" : "Gemini usage"),
            value: config ? (stats.gemini || 0) + " / " + config.daily : "—",
            description:
              config?.policy.mode === "site"
                ? (tr ? "Site modu açık" : "Site mode is on")
                : (tr ? "Bugün ·" : "Today ·") + " " + (stats.tokens || 0) + " token",
            icon: Bot,
          },
        ]
      : []),
    {
      href: "projects",
      label: (tr ? "Yayındaki proje" : "Published projects"),
      value: String(published),
      description: total - published + (tr?" taslak":" drafts"),
      icon: FolderKanban,
    },
  ];
  const feed = [
    ...messages.map((m) => ({
      ...m,
      href: "messages#msg-" + m.id,
      kind: m.isRead ? (tr ? "Mesaj" : "Messages") : (tr ? "Yeni mesaj" : "New message"),
    })),
    ...leads.slice(0, 6).map((l) => ({
      ...l,
      href: "assistant#lead-" + l.id,
      kind: l.jobs ? (tr ? "İş fırsatı" : "Job opportunity") : (tr ? "Talep" : "Request"),
      subject: (tr ? "Asistan üzerinden iletişim" : "Contact through the assistant"),
    })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 6);
  return (
    <AdminShell
      title={tr ? "Genel bakış" : "Overview"}
      description={tr ? "İletişim talepleri, yayın durumu ve bugün dikkat gerektiren işlemler." : "Contact requests, publishing status and items needing attention today."}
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
            <h2 className="font-medium">{tr ? "Son talepler" : "Recent requests"}</h2>
            <Link href="/admin/messages" className="text-sm text-teal-200">
              {tr ? "Gelen kutusu →" : "Inbox →"}
            </Link>
          </div>
          {!feed.length && (
            <p className="py-8 text-sm text-slate-400">
              {tr ? "Henüz iletişim talebi gelmedi." : "No contact requests yet."}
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
                  {m.createdAt.toLocaleString(tr?"tr-TR":"en-US", {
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
            <h2 className="mb-3 font-medium">{tr ? "Hızlı işlemler" : "Quick actions"}</h2>
            {[
              ["projects/new", (tr ? "Proje ekle" : "Add project")],
              ...(can(user.role, "assistant.configure")
                ? [["assistant/settings", (tr ? "Asistanı yapılandır" : "Configure assistant")]]
                : []),
              ...(can(user.role, "team.manage")
                ? [["team", (tr ? "Ekip ve yetkiler" : "Team & permissions")]]
                : []),
              ["settings", (tr ? "Site ayarları" : "Site settings")],
              ["audit-logs", (tr ? "İşlem geçmişi" : "Activity log")],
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
            <h2 className="text-base font-medium">{tr ? "Sistem durumu" : "System status"}</h2>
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
                  {tr ? "Asistan veya e-posta ayarlarını kontrol et" : "Check assistant or mail settings"}
                </Link>
              )}
            <Link href="/admin/security" className="block text-slate-300">
              {tr ? "İki adımlı doğrulama ·" : "Two-factor authentication ·"}{" "}
              {account?.twoFactorEnabled ? (tr ? "Açık" : "On") : (tr ? "Kapalı" : "Off")}
            </Link>
            <Link href="/admin/audit-logs" className="block text-slate-300">
              {tr ? "Son 24 saatte" : "Last 24 hours ·"} {failed} {tr ? "başarısız giriş" : "failed sign-ins"}
            </Link>
            {account?.lastLoginAt && (
              <p className="text-xs text-slate-400">
                {tr ? "Son giriş ·" : "Last sign-in ·"}{" "}
                {account.lastLoginAt.toLocaleString(tr?"tr-TR":"en-US", {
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

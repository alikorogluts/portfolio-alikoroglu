import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { LoginStatus } from "@prisma/client";
export async function SignIns({
  tr,
  index,
  status,
}: {
  tr: boolean;
  index?: string;
  status?: string;
}) {
  const names: Record<LoginStatus, string> = {
    SUCCESS: tr ? "Başarılı" : "Successful",
    FAILED: tr ? "Başarısız" : "Failed",
    TWO_FACTOR_REQUIRED: tr ? "İkinci adım bekleniyor" : "2FA requested",
    TWO_FACTOR_FAILED: tr ? "Doğrulama başarısız" : "2FA failed",
    LOCKED: tr ? "Kilitli" : "Locked",
  };
  const filter =
    status && Object.hasOwn(names, status)
      ? (status as LoginStatus)
      : undefined;
  const page = Math.max(1, Math.min(parseInt(index || "1", 10) || 1, 100000));
  const logs = await prisma.adminLoginLog.findMany({
    where: { status: filter },
    select: { id: true, email: true, status: true, createdAt: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 11,
    skip: (page - 1) * 10,
  });
  const href = (n: number, s = filter) =>
    "?loginPage=" + n + "&status=" + (s || "") + "#signins";
  return (
    <section
      id="signins"
      className="mb-8 rounded-xl border border-white/10 bg-white/[.025] p-5 text-sm"
    >
      <h2 className="mb-3 text-base font-medium">
        {tr ? "Yönetici girişleri" : "Admin sign-ins"} · Istanbul
      </h2>
      <div className="mb-3 flex flex-wrap gap-3 text-slate-400">
        <Link
          href="?loginPage=1#signins"
          className={!filter ? "text-teal-200" : ""}
        >
          {tr ? "Tümü" : "All"}
        </Link>
        {Object.entries(names).map(([k, label]) => (
          <Link
            key={k}
            href={href(1, k as LoginStatus)}
            className={filter === k ? "text-teal-200" : ""}
          >
            {label}
          </Link>
        ))}
      </div>
      {!logs.length && <p>{tr ? "Giriş kaydı yok." : "No sign-in records."}</p>}
      {logs.slice(0, 10).map((log) => (
        <div
          className="grid gap-1 border-t border-white/10 py-3 sm:grid-cols-3"
          key={log.id}
        >
          <time dateTime={log.createdAt.toISOString()}>
            {log.createdAt.toLocaleString(tr ? "tr-TR" : "en-US", {
              timeZone: "Europe/Istanbul",
            })}
          </time>
          <span className="break-all">{log.email}</span>
          <span
            className={
              log.status === "SUCCESS" ? "text-teal-200" : "text-amber-200"
            }
          >
            {names[log.status]}
          </span>
        </div>
      ))}
      <div className="mt-2 flex justify-between text-teal-200">
        {page > 1 && (
          <Link href={href(page - 1)}>{tr ? "Önceki" : "Previous"}</Link>
        )}
        {logs.length > 10 && (
          <Link className="ml-auto" href={href(page + 1)}>
            {tr ? "Sonraki" : "Next"}
          </Link>
        )}
      </div>
    </section>
  );
}

import { requireAdmin } from "@/lib/auth";
import { roleNames } from "@/lib/admin-access";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "../admin-shell";
import { SectionCard, StatusBadge } from "../admin-ui";
import { SubmitButton, ConfirmSubmitButton } from "../form-controls";
import { addMember, updateMember } from "./actions";

const results: Record<string, string> = {
  added: "Hesap oluşturuldu.",
  saved: "Erişim güncellendi ve üyenin açık oturumları kapatıldı.",
  unchanged: "Herhangi bir değişiklik yok.",
  invalid: "Alanları kontrol edin. Sahip hesapları bu ekrandan değiştirilemez.",
  conflict:
    "Hesap değişti veya artık düzenlenemiyor. Güncel bilgileri kontrol edin.",
  duplicate: "Bu e-posta adresi zaten kayıtlı.",
  error: "Hesap kaydedilemedi. Tekrar deneyin.",
};
const field =
  "mt-1.5 block w-full rounded-lg border border-white/15 bg-[#0b0e12] px-3 py-2 text-sm";
function RoleSelect({ value = "VIEWER" }: { value?: string }) {
  return (
    <label>
      Rol
      <select name="role" defaultValue={value} className={field}>
        {(["VIEWER", "EDITOR", "ADMIN"] as const).map((r) => (
          <option key={r} value={r}>
            {roleNames[r]}
          </option>
        ))}
      </select>
    </label>
  );
}
export default async function Team({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const owner = await requireAdmin("team.manage");
  const { state } = await searchParams;
  const members = await prisma.adminUser.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      updatedAt: true,
    },
  });
  return (
    <AdminShell
      title="Ekip ve yetkiler"
      description="Yalnızca sahipler hesap ekleyebilir, rol değiştirebilir ve erişimi durdurabilir. Sahip hesapları korumalıdır."
    >
      {state && Object.hasOwn(results, state) && (
        <p
          role="status"
          className="mb-5 rounded-xl border border-white/15 p-4 text-sm"
        >
          {results[state]}
        </p>
      )}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          ["Görüntüleyici", "Taslak ve yayımlanmış projeleri inceler."],
          [
            "Editör",
            "İçerik ekler, düzenler, yayımlar ve medya yükler. Kayıt silemez.",
          ],
          [
            "Yönetici",
            "İçerik silebilir. Mesajları, talepleri, GitHub aktarımını ve site ayarlarını yönetir. İşlem geçmişini görür.",
          ],
        ].map(([title, text]) => (
          <SectionCard key={title}>
            <h2 className="font-medium text-teal-200">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
          </SectionCard>
        ))}
      </div>
      <details className="mb-6 rounded-xl border border-white/10 bg-[#12161c] p-5">
        <summary className="font-medium">Yeni üye ekle</summary>
        <form
          action={addMember}
          className="mt-5 grid gap-4 text-sm sm:grid-cols-2"
        >
          <label>
            Ad soyad
            <input
              className={field}
              name="name"
              required
              minLength={2}
              maxLength={80}
            />
          </label>
          <label>
            E-posta
            <input
              className={field}
              name="email"
              required
              type="email"
              maxLength={180}
              autoComplete="off"
            />
          </label>
          <label>
            İlk parola
            <input
              className={field}
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={72}
            />
          </label>
          <RoleSelect />
          <p className="text-xs leading-5 text-slate-400">
            En az 12 karakter, en fazla 72 bayt. Otomatik e-posta gönderilmez.
            Parolayı güvenli bir kanaldan iletin ve ilk girişte değiştirilmesini
            isteyin.
          </p>
          <SubmitButton className="justify-self-end">
            Hesap oluştur
          </SubmitButton>
        </form>
      </details>
      <h2 className="mb-4 text-lg font-medium">Üyeler · {members.length}</h2>
      <div className="grid gap-3">
        {members.map((m) => (
          <SectionCard
            key={m.id}
            className="flex flex-wrap items-center justify-between gap-5"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <strong>
                  {m.name || m.email}
                  {m.id === owner.id ? " (siz)" : ""}
                </strong>
                <StatusBadge tone={m.isActive ? "success" : "neutral"}>
                  {m.isActive ? "Aktif" : "Pasif"}
                </StatusBadge>
              </div>
              <p className="mt-1 text-sm text-slate-400">{m.email}</p>
              <p className="mt-2 text-xs text-slate-400">
                {m.lastLoginAt
                  ? "Son giriş · " +
                    m.lastLoginAt.toLocaleString("tr-TR", {
                      timeZone: "Europe/Istanbul",
                    })
                  : "Henüz giriş yapmadı"}
              </p>
            </div>
            {m.role === "OWNER" ? (
              <span className="text-sm text-teal-200">Sahip · Korumalı</span>
            ) : (
              <form
                action={updateMember}
                className="flex flex-wrap items-end gap-3 text-sm"
              >
                <input type="hidden" name="id" value={m.id} />
                <input
                  type="hidden"
                  name="version"
                  value={m.updatedAt.toISOString()}
                />
                <RoleSelect value={m.role} />
                <label>
                  Erişim
                  <select
                    className={field}
                    name="status"
                    defaultValue={m.isActive ? "active" : "inactive"}
                  >
                    <option value="active">Aktif</option>
                    <option value="inactive">Pasif</option>
                  </select>
                </label>
                <ConfirmSubmitButton
                  className="border-white/15 bg-white/5 text-white"
                  title="Erişim güncellensin mi?"
                  description={
                    m.email +
                    " hesabının rolü veya durumu değişirse tüm açık oturumları kapatılır."
                  }
                  confirmLabel="Güncelle"
                >
                  Kaydet
                </ConfirmSubmitButton>
              </form>
            )}
          </SectionCard>
        ))}
      </div>
    </AdminShell>
  );
}

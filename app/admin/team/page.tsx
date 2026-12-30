import {adminTr} from "@/app/admin/locale";
import { requireAdmin } from "@/lib/auth";
import { roleNames } from "@/lib/admin-access";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "../admin-shell";
import { SectionCard, StatusBadge } from "../admin-ui";
import { SubmitButton, ConfirmSubmitButton } from "../form-controls";
import { addMember, updateMember } from "./actions";

const field =
  "mt-1.5 block w-full rounded-lg border border-white/15 bg-[#0b0e12] px-3 py-2 text-sm";
async function RoleSelect({ value = "VIEWER" }: { value?: string }) {
 const tr=await adminTr();

  return (
    <label>
      {tr ? "Rol" : "Role"}
      <select name="role" defaultValue={value} className={field}>
        {(["VIEWER", "EDITOR", "ADMIN"] as const).map((r) => (
          <option key={r} value={r}>
            {(tr ? roleNames[r] : r)}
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
 const tr=await adminTr();

  const results: Record<string, string> = {
  added: (tr ? "Hesap oluşturuldu." : "Account created."),
  saved: (tr ? "Erişim güncellendi ve üyenin açık oturumları kapatıldı." : "Access updated and the member’s sessions closed."),
  unchanged: (tr ? "Herhangi bir değişiklik yok." : "No changes."),
  invalid: (tr ? "Alanları kontrol edin. Sahip hesapları bu ekrandan değiştirilemez." : "Check the fields. Owner accounts are protected."),
  conflict:
    (tr ? "Hesap değişti veya artık düzenlenemiyor. Güncel bilgileri kontrol edin." : "This account changed or can no longer be edited. Review the latest values."),
  duplicate: (tr ? "Bu e-posta adresi zaten kayıtlı." : "This email address is already registered."),
  error: (tr ? "Hesap kaydedilemedi. Tekrar deneyin." : "Unable to save the account. Please try again."),
};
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
      title={tr ? "Ekip ve yetkiler" : "Team & permissions"}
      description={tr ? "Yalnızca sahipler hesap ekleyebilir, rol değiştirebilir ve erişimi durdurabilir. Sahip hesapları korumalıdır." : "Only owners can add accounts, change roles and suspend access. Owner accounts are protected."}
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
          [(tr ? "Görüntüleyici" : "Viewer"), (tr ? "Taslak ve yayımlanmış projeleri inceler." : "Review drafts and published projects.")],
          [
            (tr ? "Editör" : "Editor"),
            (tr ? "İçerik ekler, düzenler, yayımlar ve medya yükler. Kayıt silemez." : "Create, edit and publish content and upload media. Cannot delete records."),
          ],
          [
            (tr ? "Yönetici" : "Administrator"),
            (tr ? "İçerik silebilir. Mesajları, talepleri, GitHub aktarımını ve site ayarlarını yönetir. İşlem geçmişini görür." : "Delete content, manage messages, leads, GitHub imports and site settings, and view the activity log."),
          ],
        ].map(([title, text]) => (
          <SectionCard key={title}>
            <h2 className="font-medium text-teal-200">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
          </SectionCard>
        ))}
      </div>
      <details className="mb-6 rounded-xl border border-white/10 bg-[#12161c] p-5">
        <summary className="font-medium">{tr ? "Yeni üye ekle" : "Add member"}</summary>
        <form
          action={addMember}
          className="mt-5 grid gap-4 text-sm sm:grid-cols-2"
        >
          <label>
            {tr ? "Ad soyad" : "Full name"}
            <input
              className={field}
              name="name"
              required
              minLength={2}
              maxLength={80}
            />
          </label>
          <label>
            {tr ? "E-posta" : "Email"}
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
            {tr ? "İlk parola" : "Initial password"}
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
            {tr ? "En az 12 karakter, en fazla 72 bayt. Otomatik e-posta gönderilmez. Parolayı güvenli bir kanaldan iletin ve ilk girişte değiştirilmesini isteyin." : "At least 12 characters, up to 72 bytes. No email is sent. Share the password securely and ask the member to change it at first sign-in."}
          </p>
          <SubmitButton className="justify-self-end">
            {tr ? "Hesap oluştur" : "Create account"}
          </SubmitButton>
        </form>
      </details>
      <h2 className="mb-4 text-lg font-medium">{tr ? "Üyeler ·" : "Members ·"} {members.length}</h2>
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
                  {m.id === owner.id ? (tr ? "(siz)" : "(you)") : ""}
                </strong>
                <StatusBadge tone={m.isActive ? "success" : "neutral"}>
                  {m.isActive ? (tr ? "Aktif" : "Active") : (tr ? "Pasif" : "Inactive")}
                </StatusBadge>
              </div>
              <p className="mt-1 text-sm text-slate-400">{m.email}</p>
              <p className="mt-2 text-xs text-slate-400">
                {m.lastLoginAt
                  ? (tr ? "Son giriş ·" : "Last sign-in ·") + " " +
                    m.lastLoginAt.toLocaleString(tr?"tr-TR":"en-US", {
                      timeZone: "Europe/Istanbul",
                    })
                  : (tr ? "Henüz giriş yapmadı" : "No sign-ins yet")}
              </p>
            </div>
            {m.role === "OWNER" ? (
              <span className="text-sm text-teal-200">{tr ? "Sahip · Korumalı" : "Owner · Protected"}</span>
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
                  {tr ? "Erişim" : "Access"}
                  <select
                    className={field}
                    name="status"
                    defaultValue={m.isActive ? "active" : "inactive"}
                  >
                    <option value="active">{tr ? "Aktif" : "Active"}</option>
                    <option value="inactive">{tr ? "Pasif" : "Inactive"}</option>
                  </select>
                </label>
                <ConfirmSubmitButton
                  className="border-white/15 bg-white/5 text-white"
                  title={tr ? "Erişim güncellensin mi?" : "Update access?"}
                  description={
                    m.email + " " +
                    (tr ? "hesabının rolü veya durumu değişirse tüm açık oturumları kapatılır." : "will be signed out of all sessions if the role or status changes.")
                  }
                  confirmLabel={tr ? "Güncelle" : "Update"}
                >
                  {tr ? "Kaydet" : "Save"}
                </ConfirmSubmitButton>
              </form>
            )}
          </SectionCard>
        ))}
      </div>
    </AdminShell>
  );
}

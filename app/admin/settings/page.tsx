import {adminTr} from "@/app/admin/locale";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { updateSettings } from "../actions";
import { AdminShell } from "../admin-shell";
import { AdminFeedback, SubmitButton } from "../form-controls";
import { FieldDescription, SectionCard } from "../admin-ui";
import { MediaUrlInput, type MediaPickerAsset } from "../media/media-picker";

type SettingsPageProps = {
  searchParams: Promise<{ success?: string; error?: string }>;
};

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
 const tr=await adminTr();

  await requireAdmin("site.manage");
  const { success, error } = await searchParams;
  const [settings, mediaAssets] = await Promise.all([
    prisma.siteSettings.findFirst({ orderBy: { updatedAt: "desc" } }),
    prisma.adminMediaAsset.findMany({ where: { kind: "IMAGE" }, orderBy: { createdAt: "desc" } }),
  ]);
  const pickerAssets: MediaPickerAsset[] = mediaAssets.map((asset) => ({
    id: asset.id,
    originalName: asset.originalName,
    url: asset.url,
    mimeType: asset.mimeType,
    size: asset.size,
    kind: asset.kind,
    createdAt: asset.createdAt.toISOString(),
  }));

  return (
    <AdminShell title={tr ? "Site ayarları" : "Site settings"} description={tr ? "Görünürlük, bakım modu, iletişim ve ziyaretçi ölçümleri." : "Visibility, maintenance, contact and analytics."}>
      <AdminFeedback message={success} />
      <AdminFeedback message={error} type="error" />
      <form action={updateSettings} className="grid gap-5">
        <SectionCard>
          <h2 className="mb-5 text-lg font-medium">{tr ? "Genel" : "General"}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="siteTitle" label={tr ? "Site başlığı" : "Site title"} value={settings?.siteTitle ?? "Ali Koroglu - Full-Stack & Mobile Developer"} required placeholder="Ali Koroglu - Full-Stack & Mobile Developer" description={tr ? "Sekmelerde ve arama sonuçlarında görünür." : "Displayed in browser tabs and search results."} />
            <Field name="defaultLanguage" label={tr ? "Varsayılan dil" : "Default language"} value={settings?.defaultLanguage ?? "en"} required placeholder="en" description={tr ? "Sayfa dil kodu." : "Document language code."} />
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="siteDescription" className="text-white/65">{tr ? "Site açıklaması" : "Site description"}</Label>
              <Textarea id="siteDescription" name="siteDescription" defaultValue={settings?.siteDescription ?? ""} required placeholder={tr ? "Arama sonuçları ve sosyal paylaşımlar için kısa açıklama." : "Short SEO description for search and social previews."} className="min-h-24 border-white/10 bg-black/30 text-white placeholder:text-white/28" />
              <FieldDescription>{tr ? "Arama sonuçları ve bağlantı önizlemeleri için kullanılır." : "Used in search results and link previews."}</FieldDescription>
            </div>
            <Field name="footerCopyrightText" label={tr ? "Alt bilgi telif metni" : "Footer copyright"} value={settings?.footerCopyrightText ?? ""} placeholder="© 2026 Ali Koroglu" description={tr ? "Sayfanın altında görünür." : "Displayed at the bottom of the page."} />
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="mb-5 text-lg font-medium">{tr ? "Görünürlük" : "Visibility"}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Toggle name="maintenanceMode" label={tr ? "Bakım modu" : "Maintenance mode"} checked={settings?.maintenanceMode ?? false} description={tr ? "Açıldığında ziyaretçiler yalnızca bakım sayfasını görür." : "Visitors will only see the maintenance page."} />
            <Toggle name="showAvailabilityBadge" label={tr ? "İş fırsatlarına açıklık rozeti" : "Availability badge"} checked={settings?.showAvailabilityBadge ?? true} description={tr ? "Profildeki çalışma durumunu gösterir." : "Show the work status from the profile."} />
            <Toggle name="showDownloadCvButton" label={tr ? "CV indirme düğmesi" : "CV download button"} checked={settings?.showDownloadCvButton ?? true} description={tr ? "CV bağlantısı varsa gösterir." : "Shown when a CV link exists."} />
            <Toggle name="showGithubButton" label={tr ? "GitHub düğmesi" : "GitHub button"} checked={settings?.showGithubButton ?? true} description={tr ? "GitHub bağlantısı varsa gösterir." : "Shown when a GitHub link exists."} />
            <Toggle name="showEmailButton" label={tr ? "E-posta düğmesi" : "Email button"} checked={settings?.showEmailButton ?? true} description={tr ? "Profil adresi varsa gösterir." : "Shown when the profile has an email address."} />
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="mb-5 text-lg font-medium">{tr ? "Bakım sayfası" : "Maintenance page"}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="maintenanceTitle" label={tr ? "Bakım başlığı" : "Maintenance title"} value={settings?.maintenanceTitle ?? ""} placeholder={tr ? "Portfolyo güncelleniyor." : "Portfolio updates in progress."} description={tr ? "Bakım sırasında gösterilen başlık." : "Heading shown during maintenance."} />
            <Field name="maintenanceExpectedBackAt" label={tr ? "Tahmini dönüş" : "Expected return"} value={settings?.maintenanceExpectedBackAt ?? ""} placeholder={tr ? "Yakında döneceğiz" : "Back soon"} description={tr ? "Ziyaretçilere gösterilecek süre veya tarih." : "Time or date shown to visitors."} />
            <MediaUrlInput
              assets={pickerAssets}
              name="maintenanceImageUrl"
              label={tr ? "Bakım görseli" : "Maintenance image"}
              defaultValue={settings?.maintenanceImageUrl ?? ""}
              accept="IMAGE"
              placeholder="/uploads/images/maintenance.webp"
              description={tr ? "Boş bırakırsanız varsayılan görsel gösterilir." : "Leave blank to keep the default visual."}
            />
            <MediaUrlInput
              assets={pickerAssets}
              name="ogImageUrl"
              label={tr ? "Paylaşım görseli" : "Social preview image"}
              defaultValue={settings?.ogImageUrl ?? ""}
              accept="IMAGE"
              placeholder="/uploads/images/og-image.webp"
              description={tr ? "Sosyal medya paylaşımlarında görünür." : "Shown when sharing on social media."}
            />
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="maintenanceDescription" className="text-white/65">{tr ? "Bakım açıklaması" : "Maintenance Description"}</Label>
              <Textarea id="maintenanceDescription" name="maintenanceDescription" defaultValue={settings?.maintenanceDescription ?? ""} placeholder={tr ? "Güncellemeler sırasında portfolyoya geçici olarak erişilemiyor." : "The portfolio is temporarily unavailable while updates are being applied."} className="min-h-24 border-white/10 bg-black/30 text-white placeholder:text-white/28" />
              <FieldDescription>{tr ? "Bakım başlığının altındaki kısa metin." : "Short supporting text shown below the maintenance title."}</FieldDescription>
            </div>
          </div>
          <FieldDescription className="mt-4">{tr ? "Medya bölümünden görsel yükleyip bağlantıyı kopyalayın veya listeden seçin." : "Use /admin/media to upload and copy image URLs, or choose uploaded images from the picker."}</FieldDescription>
        </SectionCard>

        <SectionCard>
          <h2 className="mb-5 text-lg font-medium">{tr ? "İletişim" : "Contact"}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Toggle name="contactFormEnabled" label={tr ? "İletişim formu" : "Contact form"} checked={settings?.contactFormEnabled ?? true} description={tr ? "Form ve asistan üzerinden iletişim talebi almayı açar." : "Accept contact requests from the form and assistant."} />
            <Field name="contactRecipientEmail" label={tr ? "İletişim adresi" : "Contact address"} value={settings?.contactRecipientEmail ?? ""} placeholder="you@example.com" description={tr ? "Bildirimler sunucuda belirlenen OWNER_EMAIL_TO adresine gider. Bu alan gönderim adresini değiştirmez." : "Notifications go to OWNER_EMAIL_TO on the server. This field does not change the delivery address."} />
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="mb-5 text-lg font-medium">{tr ? "Ziyaretçi ölçümleri" : "Analytics"}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Toggle name="analyticsEnabled" label={tr ? "Analizi etkinleştir" : "Enable analytics"} checked={settings?.analyticsEnabled ?? false} description={tr ? "Ziyaret, proje görüntüleme, yanıtsız konu ve sohbet dönüşümlerini ölçer. Sohbet metni kaydedilmez." : "Measure visits, project views, missed topics and chat conversions without recording transcripts."} />
            <Field name="analyticsProvider" label={tr ? "Analiz servisi" : "Analytics provider"} value={settings?.analyticsProvider ?? ""} placeholder="google" description={tr ? "Desteklenen servisler Google Analytics, Plausible ve Umami" : "Supported: Google Analytics, Plausible, Umami"} />
            <Field name="analyticsId" label={tr ? "Analiz kimliği" : "Analytics ID"} value={settings?.analyticsId ?? ""} placeholder="G-XXXXXXXXXX" description={tr ? "Servisinizin sağladığı kimlik veya site anahtarı." : "ID or site key supplied by the provider."} />
          </div>
        </SectionCard>

        <div className="sticky bottom-0 z-10 flex justify-end border-t border-white/10 bg-[#0b0e12] py-4">
          <SubmitButton pendingLabel={tr ? "Kaydediliyor…" : "Saving…"}>{tr ? "Ayarları kaydet" : "Save settings"}</SubmitButton>
        </div>
      </form>
    </AdminShell>
  );
}

function Field({
  name,
  label,
  value,
  required = false,
  placeholder,
  description,
}: {
  name: string;
  label: string;
  value: string;
  required?: boolean;
  placeholder?: string;
  description?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name} className="text-white/65">{label}</Label>
      <Input id={name} name={name} defaultValue={value} required={required} placeholder={placeholder} className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
    </div>
  );
}

function Toggle({ name, label, checked, description }: { name: string; label: string; checked: boolean; description?: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-black/20 p-3">
      <label className="flex items-center gap-3 text-sm text-white/65">
        <input type="checkbox" name={name} defaultChecked={checked} className="h-4 w-4 accent-white" />
        {label}
      </label>
      {description ? <FieldDescription className="mt-1 pl-7">{description}</FieldDescription> : null}
    </div>
  );
}

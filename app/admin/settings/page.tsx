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
    <AdminShell title="Site ayarları" description="Görünürlük, bakım modu, iletişim ve ziyaretçi ölçümleri.">
      <AdminFeedback message={success} />
      <AdminFeedback message={error} type="error" />
      <form action={updateSettings} className="grid gap-5">
        <SectionCard>
          <h2 className="mb-5 text-lg font-medium">Genel</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="siteTitle" label="Site başlığı" value={settings?.siteTitle ?? "Ali Koroglu - Full-Stack & Mobile Developer"} required placeholder="Ali Koroglu - Full-Stack & Mobile Developer" description="Sekmelerde ve arama sonuçlarında görünür." />
            <Field name="defaultLanguage" label="Varsayılan dil" value={settings?.defaultLanguage ?? "en"} required placeholder="en" description="Sayfa dil kodu." />
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="siteDescription" className="text-white/65">Site açıklaması</Label>
              <Textarea id="siteDescription" name="siteDescription" defaultValue={settings?.siteDescription ?? ""} required placeholder="Short SEO description for search and social previews." className="min-h-24 border-white/10 bg-black/30 text-white placeholder:text-white/28" />
              <FieldDescription>Arama sonuçları ve bağlantı önizlemeleri için kullanılır.</FieldDescription>
            </div>
            <Field name="footerCopyrightText" label="Alt bilgi telif metni" value={settings?.footerCopyrightText ?? ""} placeholder="© 2026 Ali Koroglu" description="Sayfanın altında görünür." />
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="mb-5 text-lg font-medium">Görünürlük</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Toggle name="maintenanceMode" label="Bakım modu" checked={settings?.maintenanceMode ?? false} description="Açıldığında ziyaretçiler yalnızca bakım sayfasını görür." />
            <Toggle name="showAvailabilityBadge" label="İş fırsatlarına açıklık rozeti" checked={settings?.showAvailabilityBadge ?? true} description="Profildeki çalışma durumunu gösterir." />
            <Toggle name="showDownloadCvButton" label="CV indirme düğmesi" checked={settings?.showDownloadCvButton ?? true} description="CV bağlantısı varsa gösterir." />
            <Toggle name="showGithubButton" label="GitHub düğmesi" checked={settings?.showGithubButton ?? true} description="GitHub bağlantısı varsa gösterir." />
            <Toggle name="showEmailButton" label="E-posta düğmesi" checked={settings?.showEmailButton ?? true} description="Profil adresi varsa gösterir." />
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="mb-5 text-lg font-medium">Bakım sayfası</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="maintenanceTitle" label="Bakım başlığı" value={settings?.maintenanceTitle ?? ""} placeholder="Portfolio updates in progress." description="Bakım sırasında gösterilen başlık." />
            <Field name="maintenanceExpectedBackAt" label="Tahmini dönüş" value={settings?.maintenanceExpectedBackAt ?? ""} placeholder="Back soon" description="Ziyaretçilere gösterilecek süre veya tarih." />
            <MediaUrlInput
              assets={pickerAssets}
              name="maintenanceImageUrl"
              label="Bakım görseli"
              defaultValue={settings?.maintenanceImageUrl ?? ""}
              accept="IMAGE"
              placeholder="/uploads/images/maintenance.webp"
              description="Boş bırakırsanız varsayılan görsel gösterilir."
            />
            <MediaUrlInput
              assets={pickerAssets}
              name="ogImageUrl"
              label="Paylaşım görseli"
              defaultValue={settings?.ogImageUrl ?? ""}
              accept="IMAGE"
              placeholder="/uploads/images/og-image.webp"
              description="Sosyal medya paylaşımlarında görünür."
            />
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="maintenanceDescription" className="text-white/65">Maintenance Description</Label>
              <Textarea id="maintenanceDescription" name="maintenanceDescription" defaultValue={settings?.maintenanceDescription ?? ""} placeholder="The portfolio is temporarily unavailable while updates are being applied." className="min-h-24 border-white/10 bg-black/30 text-white placeholder:text-white/28" />
              <FieldDescription>Short supporting text shown below the maintenance title.</FieldDescription>
            </div>
          </div>
          <FieldDescription className="mt-4">Use /admin/media to upload and copy image URLs, or choose uploaded images from the picker.</FieldDescription>
        </SectionCard>

        <SectionCard>
          <h2 className="mb-5 text-lg font-medium">İletişim</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Toggle name="contactFormEnabled" label="İletişim formu" checked={settings?.contactFormEnabled ?? true} description="Form ve asistan üzerinden iletişim talebi almayı açar." />
            <Field name="contactRecipientEmail" label="İletişim adresi" value={settings?.contactRecipientEmail ?? ""} placeholder="you@example.com" description="Bildirimler sunucuda belirlenen OWNER_EMAIL_TO adresine gider. Bu alan gönderim adresini değiştirmez." />
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="mb-5 text-lg font-medium">Ziyaretçi ölçümleri</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Toggle name="analyticsEnabled" label="Analizi etkinleştir" checked={settings?.analyticsEnabled ?? false} description="Ziyaretçi ölçümünü etkinleştirir." />
            <Field name="analyticsProvider" label="Analiz servisi" value={settings?.analyticsProvider ?? ""} placeholder="google" description="Supported: Google Analytics, Plausible, Umami" />
            <Field name="analyticsId" label="Analiz kimliği" value={settings?.analyticsId ?? ""} placeholder="G-XXXXXXXXXX" description="Servisinizin sağladığı kimlik veya site anahtarı." />
          </div>
        </SectionCard>

        <div className="sticky bottom-0 z-10 flex justify-end border-t border-white/10 bg-[#0b0e12] py-4">
          <SubmitButton pendingLabel="Kaydediliyor…">Ayarları kaydet</SubmitButton>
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

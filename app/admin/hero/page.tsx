import {adminTr} from "@/app/admin/locale";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { updateHero } from "../actions";
import { AdminShell } from "../admin-shell";
import { AdminFeedback, SubmitButton } from "../form-controls";
import { FieldDescription, SectionCard } from "../admin-ui";
import { MediaUrlInput, type MediaPickerAsset } from "../media/media-picker";

type AdminHeroPageProps = {
  searchParams: Promise<{ success?: string; error?: string }>;
};

export default async function AdminHeroPage({ searchParams }: AdminHeroPageProps) {
 const tr=await adminTr();

  await requireAdmin("content.write");
  const { success, error } = await searchParams;
  const [hero, mediaAssets] = await Promise.all([
    prisma.portfolioHero.findFirst({ where: { isActive: true }, orderBy: { updatedAt: "desc" } }),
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
  const words = Array.isArray(hero?.animatedWords) ? hero.animatedWords.filter((item) => typeof item === "string").join(", ") : "build, ship, detect, scale";

  return (
    <AdminShell title={tr ? "Açılış bölümü" : "Hero"} description={tr ? "Başlığı, hareketli sözcükleri ve düğme bağlantılarını yönetin." : "Manage public hero headline, animated words and call-to-action links."}>
      <AdminFeedback message={success} />
      <AdminFeedback message={error} type="error" />
      <SectionCard>
        <form action={updateHero} className="grid gap-5">
          <div className="grid gap-5 md:grid-cols-2">
            {[
              { name: "headlinePrefix", label: (tr ? "Başlık başlangıcı" : "Headline Prefix"), value: hero?.headlinePrefix ?? "Ali Koroglu", placeholder: "Ali Koroglu", description: (tr ? "Hareketli başlıktan önceki sabit metin." : "The fixed opening text before the animated hero phrase.") },
              { name: "headlineTemplate", label: (tr ? "Başlık şablonu" : "Headline Template"), value: hero?.headlineTemplate ?? "systems that", placeholder: (tr ? "sistemler" : "systems that"), description: (tr ? "Değişen kelimeden önceki metin." : "Text that appears directly before the rotating animated word.") },
              { name: "animatedWords", label: (tr ? "Hareketli kelimeler" : "Animated Words"), value: words, placeholder: "build, ship, detect, scale", description: (tr ? "Kelimeleri virgülle ayırın." : "Comma separated values. Example: build, ship, detect, scale") },
              { name: "currentBuilding", label: (tr ? "Üzerinde çalışılan proje" : "Current Building"), value: hero?.currentBuilding ?? "TruvaLens", placeholder: "TruvaLens", description: (tr ? "Güncel proje veya ürün adı." : "Short project or product name shown as the current focus.") },
              { name: "primaryCtaLabel", label: (tr ? "Ana düğme metni" : "Primary CTA Label"), value: hero?.primaryCtaLabel ?? "Email me", placeholder: (tr ? "E-posta gönder" : "Email me"), description: (tr ? "Açılış bölümünün ana düğmesi." : "Button text for the main hero action.") },
              { name: "primaryCtaHref", label: (tr ? "Ana düğme bağlantısı" : "Primary CTA Link"), value: hero?.primaryCtaHref ?? "", placeholder: "mailto:you@example.com", description: (tr ? "Profildeki e-posta adresini kullanmak için boş bırakın." : "Optional link override. Leave empty to use profile email fallback where supported.") },
              { name: "secondaryCtaLabel", label: (tr ? "İkinci düğme metni" : "Secondary CTA Label"), value: hero?.secondaryCtaLabel ?? "View GitHub", placeholder: (tr ? "GitHub’ı gör" : "View GitHub"), description: (tr ? "Açılış bölümünün ikinci düğmesi." : "Button text for the secondary hero action.") },
              { name: "secondaryCtaHref", label: (tr ? "İkinci düğme bağlantısı" : "Secondary CTA Link"), value: hero?.secondaryCtaHref ?? "", placeholder: "https://github.com/username", description: (tr ? "Profildeki GitHub bağlantısını kullanmak için boş bırakın." : "Optional link override. Leave empty to use profile GitHub fallback where supported.") },
            ].map(({ name, label, value, placeholder, description }) => (
              <div key={name} className="space-y-2">
                <Label htmlFor={name} className="text-white/65">{label}</Label>
                <Input id={name} name={name} defaultValue={value} placeholder={placeholder} className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
                <FieldDescription>{description}</FieldDescription>
              </div>
            ))}
            <MediaUrlInput
              assets={pickerAssets}
              name="backgroundImageUrl"
              label={tr ? "Arka plan görseli" : "Background Image"}
              defaultValue={hero?.backgroundImageUrl ?? ""}
              accept="IMAGE"
              placeholder="/uploads/images/hero-background.webp"
              description={tr ? "İsteğe bağlı görsel. Dosya yolu veya HTTPS adresi kullanabilirsiniz." : "Optional hero background image. Public asset paths and HTTPS URLs are supported."}
            />
            <MediaUrlInput
              assets={pickerAssets}
              name="visualImageUrl"
              label={tr ? "Yan görsel" : "Visual Image"}
              defaultValue={hero?.visualImageUrl ?? ""}
              accept="IMAGE"
              placeholder="/uploads/images/hero-visual.webp"
              description={tr ? "Varsayılan hareketli görseli kullanmak için boş bırakın." : "Optional hero-side visual. Leave empty to use the default animated visual."}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description" className="text-white/65">{tr ? "Açıklama" : "Description"}</Label>
            <Textarea id="description" name="description" defaultValue={hero?.description ?? ""} placeholder={tr ? "Açılış bölümüne kısa bir metin yazın." : "Brief supporting copy for the hero section."} className="min-h-28 border-white/10 bg-black/30 text-white placeholder:text-white/28" />
            <FieldDescription>{tr ? "Başlığın altında görünen kısa paragraf." : "Short public paragraph under the hero headline."}</FieldDescription>
          </div>
          <FieldDescription>{tr ? "Görselleri Medya bölümünden yükleyip bağlantıyı kopyalayın veya listeden seçin." : "Upload hero images in /admin/media, copy the URL, or choose an uploaded image from the picker."}</FieldDescription>
          <SubmitButton pendingLabel={tr ? "Açılış bölümü kaydediliyor…" : "Saving hero..."} className="justify-self-end">{tr ? "Açılış bölümünü kaydet" : "Save Hero"}</SubmitButton>
        </form>
      </SectionCard>
    </AdminShell>
  );
}

import {adminTr} from "@/app/admin/locale";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { updateProfile } from "../actions";
import { AdminShell } from "../admin-shell";
import { AdminFeedback, SubmitButton } from "../form-controls";
import { FieldDescription, SectionCard } from "../admin-ui";
import { MediaUrlInput, type MediaPickerAsset } from "../media/media-picker";

type AdminProfilePageProps = {
  searchParams: Promise<{ success?: string; error?: string }>;
};

export default async function AdminProfilePage({ searchParams }: AdminProfilePageProps) {
 const tr=await adminTr();

  await requireAdmin("content.write");
  const { success, error } = await searchParams;
  const [profile, mediaAssets] = await Promise.all([
    prisma.portfolioProfile.findFirst({ orderBy: { updatedAt: "desc" } }),
    prisma.adminMediaAsset.findMany({ orderBy: { createdAt: "desc" } }),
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
    <AdminShell title={tr ? "Profil" : "Profile"} description={tr ? "Profil bilgilerini, bağlantıları ve özeti düzenleyin." : "Manage the public portfolio identity, links and summary."}>
      <AdminFeedback message={success} />
      <AdminFeedback message={error} type="error" />
      <SectionCard>
        <form action={updateProfile} className="grid gap-5">
          <div className="grid gap-5 md:grid-cols-2">
            {[
              { name: "name", label: (tr ? "Ad soyad" : "Full Name"), value: profile?.name ?? "Ali Koroglu", placeholder: "Ali Koroglu", description: (tr ? "Başlık, açılış ve sayfa bilgilerinde görünen ad." : "Primary owner name shown in the header, hero and metadata.") },
              { name: "role", label: (tr ? "Başlık" : "Title"), value: profile?.role ?? "Full-Stack & Mobile Developer", placeholder: (tr ? "Tam kapsamlı ve mobil geliştirici" : "Full-Stack & Mobile Developer"), description: (tr ? "Adınızın yanında görünen kısa unvan." : "Short professional title shown near your name.") },
              { name: "subtitle", label: (tr ? "Alt başlık" : "Subtitle"), value: profile?.subtitle ?? "", placeholder: (tr ? "Güvenlik odaklı ürün mühendisi" : "Security-minded product engineer"), description: (tr ? "Profil ve alt bölüm için ek satır." : "Optional supporting line for profile and footer surfaces.") },
              { name: "location", label: (tr ? "Konum" : "Location"), value: profile?.location ?? "", placeholder: (tr ? "İstanbul, Türkiye" : "Istanbul, Turkiye"), description: (tr ? "İsteğe bağlı konum." : "Optional public location text.") },
              { name: "email", label: (tr ? "E-posta" : "Email"), value: profile?.email ?? "", placeholder: "you@example.com", description: (tr ? "İletişim bağlantılarında ve e-posta düğmelerinde kullanılır." : "Used by contact links and email buttons across the portfolio.") },
              { name: "phone", label: (tr ? "Telefon" : "Phone"), value: profile?.phone ?? "", placeholder: "+90 ...", description: (tr ? "İsteğe bağlı telefon numarası." : "Optional public phone number if you want to show one.") },
              { name: "githubUrl", label: "GitHub", value: profile?.githubUrl ?? "", placeholder: "https://github.com/username", description: (tr ? "Başlık, alt bölüm ve GitHub düğmeleri için kullanılır." : "Used by header, footer and GitHub CTA fallbacks.") },
              { name: "linkedinUrl", label: "LinkedIn", value: profile?.linkedinUrl ?? "", placeholder: "https://www.linkedin.com/in/username", description: (tr ? "Alt bölümde ve sosyal bağlantılarda kullanılır." : "Used by footer and social link areas.") },
              { name: "websiteUrl", label: (tr ? "Web sitesi adresi" : "Website URL"), value: profile?.websiteUrl ?? "", placeholder: "https://example.com", description: (tr ? "Kişisel site veya şirket sitesi." : "Optional personal or company website link.") },
              { name: "availability", label: (tr ? "Çalışma durumu" : "Availability"), value: profile?.availability ?? "", placeholder: (tr ? "Seçili projelere açığım" : "Available for selected projects"), description: (tr ? "Rozette gösterilen kısa durum." : "Short status text for availability badges.") },
              { name: "stackLine", label: (tr ? "Teknoloji özeti" : "Stack Line"), value: profile?.stackLine ?? "", placeholder: "Next.js, React Native, Prisma", description: (tr ? "Profilden görünen teknolojiler." : "Compact technology summary used in profile areas.") },
            ].map(({ name, label, value, placeholder, description }) => (
              <div key={name} className="space-y-2">
                <Label htmlFor={name} className="text-white/65">{label}</Label>
                <Input id={name} name={name} defaultValue={value} placeholder={placeholder} className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
                <FieldDescription>{description}</FieldDescription>
              </div>
            ))}
            <MediaUrlInput
              assets={pickerAssets}
              name="cvUrl"
              label={tr ? "CV adresi" : "CV URL"}
              defaultValue={profile?.cvUrl ?? ""}
              accept="DOCUMENT"
              placeholder="/uploads/documents/cv.pdf"
              description={tr ? "CV için medya kitaplığından dosya seçin veya PDF bağlantısını yapıştırın." : "Public URL for your downloadable CV. Use the media library or paste a PDF URL."}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summary" className="text-white/65">{tr ? "Özet" : "Summary"}</Label>
            <Textarea id="summary" name="summary" defaultValue={profile?.summary ?? ""} required placeholder={tr ? "Portfolyo için kısa profesyonel özet." : "A concise professional summary for the public portfolio."} className="min-h-32 border-white/10 bg-black/30 text-white placeholder:text-white/28" />
            <FieldDescription>{tr ? "Profil ve sayfa bilgilerinde kullanılan kısa biyografi." : "Short biography used in profile-driven sections and metadata fallbacks."}</FieldDescription>
          </div>
          <FieldDescription>{tr ? "Medya bölümünden dosya yükleyip bağlantısını ilgili alana yapıştırın." : "Upload CV or media files in /admin/media, then paste the copied URL into CV URL or image fields."}</FieldDescription>
          <SubmitButton pendingLabel={tr ? "Profil kaydediliyor…" : "Saving profile..."} className="justify-self-end">{tr ? "Profili kaydet" : "Save Profile"}</SubmitButton>
        </form>
      </SectionCard>
    </AdminShell>
  );
}

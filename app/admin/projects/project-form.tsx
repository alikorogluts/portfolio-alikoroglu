import {adminTr} from "@/app/admin/locale";
import type { PortfolioProject } from "@prisma/client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { FieldDescription } from "../admin-ui";
import { SubmitButton } from "../form-controls";
import { MediaUrlInput, type MediaPickerAsset } from "../media/media-picker";

type ProjectFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  project?: PortfolioProject;
  submitLabel: string;
  mediaAssets?: MediaPickerAsset[];
};

export async function ProjectForm({ action, project, submitLabel, mediaAssets = [] }: ProjectFormProps) {
 const tr=await adminTr();

  return (
    <form action={action} className="grid gap-5 rounded-lg border border-white/10 bg-white/[0.035] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.24)] backdrop-blur-xl md:p-6">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="title" className="text-white/65">
            {tr ? "Başlık" : "Title"}
          </Label>
          <Input id="title" name="title" defaultValue={project?.title} required placeholder="TruvaLens" className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
          <FieldDescription>{tr ? "Kartlarda ve ayrıntılarda gösterilen ad." : "Public project name shown on cards and detail areas."}</FieldDescription>
        </div>
        <div className="space-y-2">
          <Label htmlFor="slug" className="text-white/65">
            {tr ? "Kısa adres" : "Slug"}
          </Label>
          <Input id="slug" name="slug" defaultValue={project?.slug ?? ""} placeholder="truvalens" className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
          <FieldDescription>{tr ? "Küçük harf, rakam ve kısa çizgi kullanın." : "URL-safe identifier. Use lowercase letters, numbers and hyphens."}</FieldDescription>
        </div>
        <div className="space-y-2">
          <Label htmlFor="label" className="text-white/65">
            {tr ? "Etiket" : "Label"}
          </Label>
          <Input id="label" name="label" defaultValue={project?.label ?? ""} placeholder={tr ? "Güvenlik platformu" : "Security Platform"} className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
          <FieldDescription>{tr ? "Başlığın yanında görünen kısa kategori." : "Short category label shown above or near the project title."}</FieldDescription>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description" className="text-white/65">
          {tr ? "Açıklama" : "Description"}
        </Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={project?.description}
          required
          placeholder={tr ? "Ürünü, sorunu ve sonucu kısaca açıklayın." : "Briefly describe the product, problem and outcome."}
          className="min-h-32 border-white/10 bg-black/30 text-white placeholder:text-white/28"
        />
        <FieldDescription>{tr ? "Kartlarda ve öne çıkan proje alanında kullanılan özet." : "Main project summary used by public cards and fallback spotlight content."}</FieldDescription>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="stack" className="text-white/65">
            {tr ? "Teknolojiler" : "Technologies"}
          </Label>
          <Input id="stack" name="stack" defaultValue={project?.stack ?? ""} placeholder="Next.js, Prisma, PostgreSQL" className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
          <FieldDescription>{tr ? "Teknolojileri virgülle ayırın." : "Comma separated stack labels shown with the project."}</FieldDescription>
        </div>
        <div className="space-y-2">
          <Label htmlFor="metric" className="text-white/65">
            {tr ? "Metrik" : "Metric"}
          </Label>
          <Input id="metric" name="metric" defaultValue={project?.metric ?? ""} placeholder={tr ? "%99,9 erişilebilirlik" : "99.9% uptime"} className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
          <FieldDescription>{tr ? "İsteğe bağlı sonuç veya gösterge." : "Optional proof point or result shown on project surfaces."}</FieldDescription>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sortOrder" className="text-white/65">
            {tr ? "Sıralama" : "Sort Order"}
          </Label>
          <Input
            id="sortOrder"
            name="sortOrder"
            type="number"
            defaultValue={project?.sortOrder ?? 0}
            className="border-white/10 bg-black/30 text-white placeholder:text-white/28"
          />
          <FieldDescription>{tr ? "Küçük sayılar önce gelir." : "Lower numbers appear first."}</FieldDescription>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="githubUrl" className="text-white/65">
            {tr ? "GitHub bağlantısı" : "GitHub Link"}
          </Label>
          <Input id="githubUrl" name="githubUrl" defaultValue={project?.githubUrl ?? ""} placeholder="https://github.com/username/repo" className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
          <FieldDescription>{tr ? "Herkese açık kaynak için HTTPS adresi kullanın." : "Optional public source link. Use HTTPS URLs."}</FieldDescription>
        </div>
        <div className="space-y-2">
          <Label htmlFor="demoUrl" className="text-white/65">
            {tr ? "Demo bağlantısı" : "Demo Link"}
          </Label>
          <Input id="demoUrl" name="demoUrl" defaultValue={project?.demoUrl ?? ""} placeholder="https://example.com" className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
          <FieldDescription>{tr ? "Canlı demo veya proje incelemesi için HTTPS adresi kullanın." : "Optional live demo or case study link. Use HTTPS URLs."}</FieldDescription>
        </div>
        <MediaUrlInput
          assets={mediaAssets}
          name="coverImageUrl"
          label={tr ? "Kapak görseli" : "Cover Image"}
          defaultValue={project?.coverImageUrl ?? ""}
          accept="IMAGE"
          placeholder="/uploads/images/project-cover.webp"
          description={tr ? "Proje kartında gösterilir. Özel görsel yoksa burada seçilen görsel kullanılır." : "Image shown in the project card and used as the visual fallback."}
        />
      </div>

      <div className="rounded-lg border border-white/10 bg-black/20 p-4">
        <h2 className="mb-4 text-sm font-medium text-white">{tr ? "Öne çıkan proje ayarları" : "Featured Spotlight Overrides"}</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="spotlightTitle" className="text-white/65">
              {tr ? "Öne çıkan başlık" : "Spotlight Title"}
            </Label>
            <Input id="spotlightTitle" name="spotlightTitle" defaultValue={project?.spotlightTitle ?? ""} placeholder={tr ? "Üretime hazır güvenlik süreçleri" : "Production-ready security workflows"} className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
            <FieldDescription>{tr ? "Yalnızca öne çıkan proje bölümündeki başlık." : "Optional title used only in the featured spotlight section."}</FieldDescription>
          </div>
          <div className="space-y-2">
            <Label htmlFor="spotlightSubtitle" className="text-white/65">
              {tr ? "Öne çıkan alt başlık" : "Spotlight Subtitle"}
            </Label>
            <Input id="spotlightSubtitle" name="spotlightSubtitle" defaultValue={project?.spotlightSubtitle ?? ""} placeholder={tr ? "Öne çıkan çalışma" : "Featured build"} className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
            <FieldDescription>{tr ? "İsteğe bağlı kısa alt başlık." : "Optional small subtitle for the spotlight treatment."}</FieldDescription>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="spotlightDescription" className="text-white/65">
              {tr ? "Öne çıkan açıklama" : "Spotlight Description"}
            </Label>
            <Textarea
              id="spotlightDescription"
              name="spotlightDescription"
              defaultValue={project?.spotlightDescription ?? ""}
              placeholder={tr ? "Proje açıklamasını kullanmak için boş bırakın." : "Longer spotlight copy. Leave empty to use the project description."}
              className="min-h-24 border-white/10 bg-black/30 text-white placeholder:text-white/28"
            />
            <FieldDescription>{tr ? "Öne çıkan proje bölümüne özel açıklama." : "Optional custom description for the featured project section."}</FieldDescription>
          </div>
          <MediaUrlInput
            assets={mediaAssets}
            name="spotlightImageUrl"
            label={tr ? "Öne çıkan görsel" : "Spotlight Image"}
            defaultValue={project?.spotlightImageUrl ?? ""}
            accept="IMAGE"
            placeholder="/uploads/images/project-spotlight.webp"
            description={tr ? "Boş bırakırsanız kapak görseli kullanılır." : "Optional image used in the featured visual area before falling back to the cover image."}
          />
          <div className="space-y-2">
            <Label htmlFor="spotlightMetricValue" className="text-white/65">
              {tr ? "Öne çıkan metrik değeri" : "Spotlight Metric Value"}
            </Label>
            <Input id="spotlightMetricValue" name="spotlightMetricValue" defaultValue={project?.spotlightMetricValue ?? ""} placeholder="40%" className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
            <FieldDescription>{tr ? "Sayısal değer veya metin." : "Optional numeric or text value for the spotlight metric."}</FieldDescription>
          </div>
          <div className="space-y-2">
            <Label htmlFor="spotlightMetricLabel" className="text-white/65">
              {tr ? "Öne çıkan metrik etiketi" : "Spotlight Metric Label"}
            </Label>
            <Input id="spotlightMetricLabel" name="spotlightMetricLabel" defaultValue={project?.spotlightMetricLabel ?? ""} placeholder={tr ? "daha hızlı inceleme" : "faster triage"} className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
            <FieldDescription>{tr ? "Metrik değerinin yanında görünen kısa etiket." : "Short label paired with the spotlight metric value."}</FieldDescription>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <div>
          <label className="flex items-center gap-3 text-sm text-white/65">
            <input
              type="checkbox"
              name="isFeatured"
              defaultChecked={project?.isFeatured ?? false}
              className="h-4 w-4 accent-white"
            />
            {tr ? "Öne çıkar" : "Featured spotlight"}
          </label>
          <FieldDescription className="mt-1">{tr ? "Öne çıkan projeler özel bölümde görünür." : "Featured projects are used in the spotlight section."}</FieldDescription>
        </div>
        <div>
          <label className="flex items-center gap-3 text-sm text-white/65">
            <input
              type="checkbox"
              name="isPublished"
              defaultChecked={project?.isPublished ?? true}
              className="h-4 w-4 accent-white"
            />
            {tr ? "Yayında" : "Published"}
          </label>
          <FieldDescription className="mt-1">{tr ? "Yayımlanan projeler portfolyoda görünür." : "Published projects are visible on the public portfolio."}</FieldDescription>
        </div>
      </div>

      <FieldDescription>{tr ? "Proje görsellerini Medya bölümünden yükleyin, ardından listeden seçin veya adresi yapıştırın." : "Upload project visuals in /admin/media, then choose them from the picker or paste the public URL."}</FieldDescription>

      <div className="flex justify-end">
        <SubmitButton pendingLabel={tr ? "Proje kaydediliyor…" : "Saving project..."}>
          {submitLabel}
        </SubmitButton>
      </div>
    </form>
  );
}

import {adminTr} from "@/app/admin/locale";
import {can} from "@/lib/admin-access";
import { Trash2 } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { deleteHighlight, saveHighlight } from "../actions";
import { AdminShell } from "../admin-shell";
import { AdminFeedback, ConfirmSubmitButton, SubmitButton } from "../form-controls";
import { FieldDescription, SectionCard, StatusBadge } from "../admin-ui";

type HighlightsPageProps = {
  searchParams: Promise<{ success?: string; error?: string }>;
};

export default async function HighlightsPage({ searchParams }: HighlightsPageProps) {
 const tr=await adminTr();

  const user=await requireAdmin("content.write");
  const { success, error } = await searchParams;
  const items = await prisma.portfolioHighlight.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });

  return (
    <AdminShell title={tr ? "Öne çıkanlar" : "Highlights"} description={tr ? "Metrikleri, ödülleri ve öne çıkan içerikleri yönetin." : "Manage public metrics, awards and featured highlight content."}>
      <AdminFeedback message={success} />
      <AdminFeedback message={error} type="error" />
      <div className="grid gap-5">
        <HighlightForm submitLabel={tr ? "İçerik ekle" : "Create Highlight"} />
        {items.map((item) => (
          <SectionCard key={item.id}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-medium">{item.label}</h2>
                <p className="text-sm text-white/45">{item.value}</p>
              </div>
              <StatusBadge tone={item.isPublished ? "success" : "warning"}>{item.isPublished ? (tr ? "Yayında" : "Published") : (tr ? "Taslak" : "Draft")}</StatusBadge>
            </div>
            <HighlightForm item={item} submitLabel={tr ? "Kaydet" : "Save"} />
            {can(user.role,"content.delete")&&<form action={deleteHighlight} className="mt-3">
              <input type="hidden" name="id" value={item.id} />
              <ConfirmSubmitButton size="sm" confirmLabel={tr ? "İçeriği sil" : "Delete highlight"}>
                <Trash2 className="mr-2 h-4 w-4" /> {tr ? "Sil" : "Delete"}
              </ConfirmSubmitButton>
            </form>}
          </SectionCard>
        ))}
      </div>
    </AdminShell>
  );
}

async function HighlightForm({ item, submitLabel }: { item?: Awaited<ReturnType<typeof prisma.portfolioHighlight.findMany>>[number]; submitLabel: string }) {
 const tr=await adminTr();

  const metric = typeof item?.metric === "object" && item.metric && !Array.isArray(item.metric) ? item.metric as { value?: string; label?: string } : null;

  return (
    <form action={saveHighlight} className="grid gap-4 rounded-lg border border-white/10 bg-white/[0.025] p-4">
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <div className="grid gap-4 md:grid-cols-4">
        <Field name="value" label={tr ? "Değer" : "Value"} value={item?.value ?? ""} required placeholder="12+" description={tr ? "Gösterilecek ana sayı veya metin." : "Primary number or text shown in the highlight."} />
        <Field name="label" label={tr ? "Etiket" : "Label"} value={item?.label ?? ""} required placeholder={tr ? "Teslim edilen projeler" : "Projects shipped"} description={tr ? "Değerin yanında görünen kısa etiket." : "Short label paired with the highlight value."} />
        <Field name="sublabel" label={tr ? "Alt etiket" : "Sublabel"} value={item?.sublabel ?? ""} placeholder={tr ? "Web ve mobilde" : "Across web and mobile"} description={tr ? "Etiketin altındaki isteğe bağlı satır." : "Optional secondary line below the label."} />
        <Field name="sortOrder" label={tr ? "Sıralama" : "Sort Order"} value={String(item?.sortOrder ?? 0)} type="number" description={tr ? "Küçük sayılar önce gelir." : "Lower numbers appear first."} />
        <Field name="title" label={tr ? "Ödül başlığı" : "Award Title"} value={item?.title ?? ""} placeholder={tr ? "Yarışma birincisi" : "Hackathon Winner"} description={tr ? "Ödülün isteğe bağlı başlığı." : "Optional title when this highlight represents an award."} />
        <Field name="role" label={tr ? "Ödüldeki görev" : "Award Role"} value={item?.role ?? ""} placeholder={tr ? "Baş geliştirici" : "Lead Developer"} description={tr ? "Ödülle ilgili görev veya açıklama." : "Optional role or context for the award."} />
        <Field name="metricValue" label={tr ? "Metrik değeri" : "Metric Value"} value={metric?.value ?? ""} placeholder="98%" description={tr ? "Ayrıntılı görünümler için isteğe bağlı metrik." : "Optional nested metric value used by richer highlight layouts."} />
        <Field name="metricLabel" label={tr ? "Metrik etiketi" : "Metric Label"} value={metric?.label ?? ""} placeholder="accuracy" description={tr ? "Değerle birlikte gösterilen etiket." : "Optional nested metric label paired with the metric value."} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`quote-${item?.id ?? "new"}`} className="text-white/65">{tr ? "Alıntı veya içerik" : "Quote / Content"}</Label>
        <Textarea id={`quote-${item?.id ?? "new"}`} name="quote" defaultValue={item?.quote ?? ""} placeholder={tr ? "İsteğe bağlı alıntı veya metin." : "Optional supporting quote or narrative content."} className="min-h-24 border-white/10 bg-black/30 text-white placeholder:text-white/28" />
        <FieldDescription>{tr ? "Alıntı ya da uzun içerik görünümlerinde kullanılır." : "Optional text used by quote-style or long-form highlight layouts."}</FieldDescription>
      </div>
      <div>
        <label className="flex items-center gap-3 text-sm text-white/65">
          <input type="checkbox" name="isPublished" defaultChecked={item?.isPublished ?? true} className="h-4 w-4 accent-white" />
          {tr ? "Yayında" : "Published"}
        </label>
        <FieldDescription className="mt-1">{tr ? "Yayımlanan içerikler portfolyoda görünür." : "Published highlights are visible on the public portfolio."}</FieldDescription>
      </div>
      <SubmitButton pendingLabel={tr ? "İçerik kaydediliyor…" : "Saving highlight..."} className="justify-self-end">{submitLabel}</SubmitButton>
    </form>
  );
}

function Field({
  name,
  label,
  value,
  type = "text",
  required = false,
  placeholder,
  description,
}: {
  name: string;
  label: string;
  value: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  description?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={`${name}-${value}`} className="text-white/65">{label}</Label>
      <Input id={`${name}-${value}`} name={name} type={type} defaultValue={value} required={required} placeholder={placeholder} className="border-white/10 bg-black/30 text-white placeholder:text-white/28" />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
    </div>
  );
}

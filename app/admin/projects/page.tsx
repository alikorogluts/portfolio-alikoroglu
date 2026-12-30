import {adminTr} from "@/app/admin/locale";
import { can } from "@/lib/admin-access";
import Link from "next/link";
import {
  ExternalLink,
  FolderKanban,
  Github,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { deleteProject } from "../actions";
import { AdminShell } from "../admin-shell";
import { EmptyState, SectionCard, StatusBadge } from "../admin-ui";
import { AdminFeedback, ConfirmSubmitButton } from "../form-controls";

type AdminProjectsPageProps = {
  searchParams: Promise<{
    success?: string;
    error?: string;
    q?: string;
    status?: string;
  }>;
};

export default async function AdminProjectsPage({
  searchParams,
}: AdminProjectsPageProps) {
 const tr=await adminTr();

  const user = await requireAdmin("projects.read");
  const { success, error, q = "", status = "" } = await searchParams;
  const search = String(q).trim().slice(0, 120);
  const projects = await prisma.portfolioProject.findMany({
    where: {
      ...(status === "live" || status === "draft"
        ? { isPublished: status === "live" }
        : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { stack: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return (
    <AdminShell
      title={tr ? "Projeler" : "Projects"}
      description={
        can(user.role, "content.write")
          ? (tr ? "Projeleri düzenleyin ve yayına alın. Asistan yayımlanan proje kartlarını kullanır." : "Edit and publish projects. The assistant uses published project cards.")
          : (tr ? "Taslakları ve yayımlanan projeleri salt okunur olarak inceleyebilirsiniz." : "Review drafts and published projects in read-only mode.")
      }
    >
      <AdminFeedback message={success} />
      <AdminFeedback message={error} type="error" />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-4 text-sm">
          <span className="text-white/45">{projects.length} {tr?"proje":"projects"}</span>
          {can(user.role, "github.import") && (
            <Link
              href="/admin/projects/github"
              prefetch={false}
              className="text-emerald-200"
            >
              {tr ? "GitHub’dan aktar" : "Import from GitHub"}
            </Link>
          )}
        </div>
        {can(user.role, "content.write") && (
          <Button asChild className="bg-white text-black hover:bg-white/85">
            <Link href="/admin/projects/new">
              <Plus className="mr-2 h-4 w-4" />
              {tr ? "Yeni proje" : "New project"}
            </Link>
          </Button>
        )}
      </div>

      <form className="mb-5 flex flex-wrap gap-3 text-sm">
        <input
          aria-label={tr ? "Proje ara" : "Search projects"}
          name="q"
          maxLength={120}
          className="min-w-0 flex-1 basis-52 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5"
          defaultValue={search}
          placeholder={tr ? "Proje adı veya teknoloji ara" : "Search by project name or technology"}
        />
        <select
          aria-label={tr ? "Yayın durumu" : "Publication status"}
          name="status"
          defaultValue={status}
          className="rounded-lg border border-white/15 bg-[#171b22] px-3 py-2"
        >
          <option value="">{tr ? "Tümü" : "All"}</option>
          <option value="live">{tr ? "Yayında" : "Published"}</option>
          <option value="draft">{tr ? "Taslak" : "Draft"}</option>
        </select>
        <button className="rounded-lg bg-white/10 px-4 py-2">{tr ? "Filtrele" : "Filter"}</button>
        {(search || status) && (
          <Link className="p-2 text-teal-200" href="/admin/projects">
            {tr ? "Temizle" : "Clear"}
          </Link>
        )}
      </form>
      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={tr ? "Proje bulunamadı" : "No projects found"}
          description={tr ? "Filtreyi değiştirin veya yeni proje ekleyin." : "Change the filter or add a project."}
          action={
            can(user.role, "content.write") && (
              <Button asChild className="bg-white text-black hover:bg-white/85">
                <Link href="/admin/projects/new">
                  <Plus className="mr-2 h-4 w-4" />
                  {tr ? "Proje ekle" : "Add project"}
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-lg border border-white/10 bg-white/[0.025] lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] text-white/45">
                <tr>
                  <th className="px-4 py-3 font-medium">{tr ? "Başlık" : "Title"}</th>
                  <th className="px-4 py-3 font-medium">{tr ? "Teknolojiler" : "Technologies"}</th>
                  <th className="px-4 py-3 font-medium">{tr ? "Sıra" : "Order"}</th>
                  <th className="px-4 py-3 font-medium">{tr ? "Durum" : "Status"}</th>
                  <th className="px-4 py-3 font-medium">{tr ? "Bağlantılar" : "Links"}</th>
                  {can(user.role, "content.write") && (
                    <th className="px-4 py-3 text-right font-medium">
                      {tr ? "İşlemler" : "Actions"}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {projects.map((project) => (
                  <tr
                    key={project.id}
                    className="bg-white/[0.015] transition hover:bg-white/[0.04]"
                  >
                    <td className="px-4 py-4">
                      <p className="font-medium text-white">{project.title}</p>
                      <p className="mt-1 line-clamp-2 max-w-xl text-white/45">
                        {project.description}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-white/55">
                      {project.stack ?? "-"}
                    </td>
                    <td className="px-4 py-4 text-white/55">
                      {project.sortOrder}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge
                        tone={project.isPublished ? "success" : "warning"}
                      >
                        {project.isPublished ? (tr ? "Yayında" : "Published") : (tr ? "Taslak" : "Draft")}
                      </StatusBadge>
                      {project.isFeatured ? (
                        <StatusBadge tone="neutral">{tr ? "Öne çıkan" : "Featured"}</StatusBadge>
                      ) : null}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2 text-white/60">
                        {project.githubUrl ? (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Github"
                          >
                            <Github className="h-4 w-4" />
                          </a>
                        ) : null}
                        {project.demoUrl ? (
                          <a
                            href={project.demoUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Demo"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        ) : null}
                      </div>
                    </td>
                    {can(user.role, "content.write") && (
                      <td className="px-4 py-4">
                        <div className="flex justify-end gap-2">
                          {can(user.role, "content.write") && (
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="border-white/10 bg-white/[0.03] text-white hover:bg-white/10 hover:text-white"
                            >
                              <Link href={`/admin/projects/${project.id}/edit`}>
                                <Pencil className="mr-2 h-4 w-4" />
                                {tr ? "Düzenle" : "Edit"}
                              </Link>
                            </Button>
                          )}
                          {can(user.role, "content.delete") && (
                            <form action={deleteProject}>
                              <input
                                type="hidden"
                                name="projectId"
                                value={project.id}
                              />
                              <ConfirmSubmitButton
                                size="sm"
                                confirmLabel={tr ? "Projeyi sil" : "Delete project"}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                {tr ? "Sil" : "Delete"}
                              </ConfirmSubmitButton>
                            </form>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 lg:hidden">
            {projects.map((project) => (
              <SectionCard key={project.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-medium">{project.title}</h2>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-white/50">
                      {project.description}
                    </p>
                  </div>
                  <StatusBadge
                    tone={project.isPublished ? "success" : "warning"}
                  >
                    {project.isPublished ? (tr ? "Yayında" : "Published") : (tr ? "Taslak" : "Draft")}
                  </StatusBadge>
                </div>
                <p className="mt-4 text-sm text-white/45">
                  {project.stack ?? (tr ? "Teknoloji belirtilmemiş" : "Technology not specified")}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {can(user.role, "content.write") && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="border-white/10 bg-white/[0.03] text-white hover:bg-white/10 hover:text-white"
                    >
                      <Link href={`/admin/projects/${project.id}/edit`}>
                        <Pencil className="mr-2 h-4 w-4" />
                        {tr ? "Düzenle" : "Edit"}
                      </Link>
                    </Button>
                  )}
                  {can(user.role, "content.delete") && (
                    <form action={deleteProject}>
                      <input
                        type="hidden"
                        name="projectId"
                        value={project.id}
                      />
                      <ConfirmSubmitButton
                        size="sm"
                        confirmLabel={tr ? "Projeyi sil" : "Delete project"}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        {tr ? "Sil" : "Delete"}
                      </ConfirmSubmitButton>
                    </form>
                  )}
                </div>
              </SectionCard>
            ))}
          </div>
        </>
      )}
    </AdminShell>
  );
}

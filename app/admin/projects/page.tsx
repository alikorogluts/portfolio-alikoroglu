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
      title="Projeler"
      description={
        can(user.role, "content.write")
          ? "Projeleri düzenleyin ve yayına alın. Asistan yayımlanan proje kartlarını kullanır."
          : "Taslakları ve yayımlanan projeleri salt okunur olarak inceleyebilirsiniz."
      }
    >
      <AdminFeedback message={success} />
      <AdminFeedback message={error} type="error" />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-4 text-sm">
          <span className="text-white/45">{projects.length} proje</span>
          {can(user.role, "github.import") && (
            <Link
              href="/admin/projects/github"
              prefetch={false}
              className="text-emerald-200"
            >
              GitHub’dan aktar
            </Link>
          )}
        </div>
        {can(user.role, "content.write") && (
          <Button asChild className="bg-white text-black hover:bg-white/85">
            <Link href="/admin/projects/new">
              <Plus className="mr-2 h-4 w-4" />
              Yeni proje
            </Link>
          </Button>
        )}
      </div>

      <form className="mb-5 flex flex-wrap gap-3 text-sm">
        <input
          aria-label="Proje ara"
          name="q"
          maxLength={120}
          className="min-w-0 flex-1 basis-52 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5"
          defaultValue={search}
          placeholder="Proje adı veya teknoloji ara"
        />
        <select
          aria-label="Yayın durumu"
          name="status"
          defaultValue={status}
          className="rounded-lg border border-white/15 bg-[#171b22] px-3 py-2"
        >
          <option value="">Tümü</option>
          <option value="live">Yayında</option>
          <option value="draft">Taslak</option>
        </select>
        <button className="rounded-lg bg-white/10 px-4 py-2">Filtrele</button>
        {(search || status) && (
          <Link className="p-2 text-teal-200" href="/admin/projects">
            Temizle
          </Link>
        )}
      </form>
      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Proje bulunamadı"
          description="Filtreyi değiştirin veya yeni proje ekleyin."
          action={
            can(user.role, "content.write") && (
              <Button asChild className="bg-white text-black hover:bg-white/85">
                <Link href="/admin/projects/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Proje ekle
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
                  <th className="px-4 py-3 font-medium">Başlık</th>
                  <th className="px-4 py-3 font-medium">Teknolojiler</th>
                  <th className="px-4 py-3 font-medium">Sıra</th>
                  <th className="px-4 py-3 font-medium">Durum</th>
                  <th className="px-4 py-3 font-medium">Bağlantılar</th>
                  {can(user.role, "content.write") && (
                    <th className="px-4 py-3 text-right font-medium">
                      İşlemler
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
                        {project.isPublished ? "Yayında" : "Taslak"}
                      </StatusBadge>
                      {project.isFeatured ? (
                        <StatusBadge tone="neutral">Featured</StatusBadge>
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
                                Düzenle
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
                                confirmLabel="Delete project"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Sil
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
                    {project.isPublished ? "Yayında" : "Taslak"}
                  </StatusBadge>
                </div>
                <p className="mt-4 text-sm text-white/45">
                  {project.stack ?? "Teknoloji belirtilmemiş"}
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
                        Düzenle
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
                        confirmLabel="Delete project"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Sil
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

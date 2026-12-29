import { requireAdmin } from "@/lib/auth";

import { AdminHeader, AdminSidebar } from "./admin-nav";

type AdminShellProps = {
  children: React.ReactNode;
  title: string;
  description?: string;
};

export async function AdminShell({ children, title, description }: AdminShellProps) {
  const user = await requireAdmin("account.self");

  return (
    <main lang="tr" className="min-h-screen bg-[#0b0e12] text-white [color-scheme:dark]">
      <AdminSidebar email={user.email} role={user.role} />
      <AdminHeader email={user.email} role={user.role} />

      <section className="relative px-4 py-7 sm:px-8 lg:ml-64 lg:peer-data-[small=true]:ml-20 [&_summary]:cursor-pointer [overflow-wrap:anywhere]">
        <div className="mx-auto w-full max-w-[1280px]">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
            {description ? <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">{description}</p> : null}
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}

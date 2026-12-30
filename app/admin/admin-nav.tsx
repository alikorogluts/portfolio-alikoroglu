"use client";
import { LanguageSwitch, useAdminTr } from "@/app/admin/language";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  Activity,
  BriefcaseBusiness,
  FolderKanban,
  Home,
  ImageIcon,
  KeyRound,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
  ArrowUpRight,
  Bot,
  SlidersHorizontal,
  PanelTop,
} from "lucide-react";
import { useState, useRef } from "react";
import { LogoutButton } from "./logout-button";
import { canOpen, roleNames } from "@/lib/admin-access";
import type { AdminRole } from "@prisma/client";
import { cn } from "@/lib/utils";

type Props = { email: string; role: AdminRole };
function Links({
  role,
  collapsed,
  close,
}: {
  role: AdminRole;
  collapsed?: boolean;
  close?: () => void;
}) {
  const tr = useAdminTr();

  const groups = [
    [
      tr ? "Çalışma alanı" : "Workspace",
      [
        ["", tr ? "Genel bakış" : "Overview", Home],
        ["messages", tr ? "Mesajlar" : "Messages", Mail],
        ["assistant", tr ? "Asistan ve talepler" : "Assistant & leads", Bot],
        [
          "assistant/settings",
          tr ? "Asistan ayarları" : "Assistant settings",
          SlidersHorizontal,
        ],
      ],
    ],
    [
      tr ? "Portfolyo" : "Portfolio",
      [
        ["projects", tr ? "Projeler" : "Projects", FolderKanban],
        ["profile", tr ? "Profil" : "Profile", UserRound],
        ["hero", tr ? "Açılış bölümü" : "Hero", PanelTop],
        ["experience", tr ? "Deneyim" : "Experience", BriefcaseBusiness],
        ["skills", tr ? "Yetenekler" : "Skills", KeyRound],
        ["highlights", tr ? "Öne çıkanlar" : "Highlights", Sparkles],
        ["media", tr ? "Medya" : "Media", ImageIcon],
      ],
    ],
    [
      tr ? "Yönetim" : "Administration",
      [
        ["team", tr ? "Ekip ve yetkiler" : "Team & permissions", Users],
        ["settings", tr ? "Site ayarları" : "Site settings", Settings],
        ["security", tr ? "Güvenlik" : "Security", ShieldCheck],
        ["audit-logs", tr ? "İşlem geçmişi" : "Activity log", Activity],
      ],
    ],
  ] as const;
  const path = usePathname();
  return (
    <nav aria-label={tr ? "Yönetim" : "Administration"}>
      {groups.map(([label, items]) => (
        <div key={label} className="mb-5">
          {!collapsed && (
            <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-[.12em] text-slate-500">
              {label}
            </p>
          )}
          {items.map(([id, name, Icon]) => {
            if (!canOpen(role, id)) return null;
            const href = "/admin" + (id ? "/" + id : "");
            const active =
              path === href ||
              (id === "projects" && path.startsWith(href + "/"));
            return (
              <Link
                key={id}
                href={href}
                prefetch={false}
                onClick={close}
                title={name}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "mb-0.5 flex h-9 items-center gap-3 rounded-lg px-3 text-sm text-slate-300 hover:bg-white/5",
                  active && "bg-teal-300/10 font-medium text-teal-200",
                  collapsed && "justify-center px-0",
                )}
              >
                <Icon size={17} />
                <span className={collapsed ? "sr-only" : ""}>{name}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
export function AdminSidebar({ email, role }: Props) {
  const tr = useAdminTr();

  const [small, toggle] = useState(false);
  const Icon = small ? PanelLeftOpen : PanelLeftClose;
  return (
    <aside
      data-small={small}
      className={cn(
        "peer fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-white/10 bg-[#101318] px-3 lg:flex",
        small ? "w-20" : "w-64",
      )}
    >
      <div className="flex h-16 shrink-0 items-center justify-between px-2">
        {!small && (
          <Link href="/admin" className="flex items-center gap-3 font-medium">
            <span className="rounded-lg bg-teal-200 px-2 py-1.5 text-sm font-bold text-slate-950">
              AK
            </span>
            Ali Köroğlu
          </Link>
        )}
        <button
          className="rounded-md p-2 text-slate-400 hover:bg-white/10"
          onClick={() => toggle(!small)}
          aria-label={
            small
              ? tr
                ? "Menüyü genişlet"
                : "Expand sidebar"
              : tr
                ? "Menüyü daralt"
                : "Collapse sidebar"
          }
        >
          <Icon size={18} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pt-4">
        <Links role={role} collapsed={small} />
      </div>
      <div className="border-t border-white/10 py-3">
        {!small && (
          <p className="mb-3 truncate px-2 text-xs text-slate-400">
            {tr ? roleNames[role] : role} · {email}
          </p>
        )}
        <LogoutButton iconOnly={small} className="sm:w-full" />
      </div>
    </aside>
  );
}
export function AdminHeader({ role, email }: Props) {
  const tr = useAdminTr();

  const drawer = useRef<HTMLDialogElement>(null);
  return (
    <header className="border-b border-white/10 lg:ml-64 lg:peer-data-[small=true]:ml-20">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-8">
        <div className="flex items-center gap-3 text-sm text-slate-400">
          <button
            className="p-2 lg:hidden"
            onClick={() => drawer.current?.showModal()}
            aria-label={tr ? "Menüyü aç" : "Open menu"}
          >
            <Menu size={20} />
          </button>
          {tr ? "Portfolyo yönetimi" : "Portfolio management"}
        </div>
        <LanguageSwitch />
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2 text-sm text-teal-200"
        >
          {tr ? "Siteyi aç" : "View site"} <ArrowUpRight size={16} />
        </Link>
      </div>
      <dialog
        ref={drawer}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 overflow-y-auto bg-[#101318] p-4 text-white backdrop:bg-black/70"
      >
        <div className="mb-5 flex items-center justify-between">
          Ali Köroğlu
          <button
            aria-label={tr ? "Menüyü kapat" : "Close menu"}
            className="p-2"
            onClick={() => drawer.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <Links role={role} close={() => drawer.current?.close()} />
        <p className="mb-3 truncate text-sm text-slate-400">
          {tr ? roleNames[role] : role} · {email}
        </p>
        <LogoutButton />
      </dialog>
    </header>
  );
}

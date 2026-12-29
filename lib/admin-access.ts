import type { AdminRole } from "@prisma/client";

export const roleNames = {
  OWNER: "Sahip",
  ADMIN: "Yönetici",
  EDITOR: "Editör",
  VIEWER: "Görüntüleyici",
} satisfies Record<AdminRole, string>;

const read = ["projects.read", "account.self"] as const;
const write = [...read, "content.write", "media.upload"] as const;
const manage = [
  ...write,
  "content.delete",
  "inbox.manage",
  "site.manage",
  "audit.read",
  "github.import",
] as const;
const grants = {
  VIEWER: read,
  EDITOR: write,
  ADMIN: manage,
  OWNER: [...manage, "assistant.configure", "team.manage"],
} as const satisfies Record<AdminRole, readonly string[]>;
export type Permission = (typeof grants)[AdminRole][number];

export function can(role: string, permission: Permission) {
  if (!Object.hasOwn(grants, role)) return false;
  const allowed: readonly string[] = grants[role as AdminRole];
  return allowed.includes(permission);
}

export const sections = {
  "": "projects.read",
  projects: "projects.read",
  "projects/new": "content.write",
  "projects/github": "github.import",
  profile: "content.write",
  hero: "content.write",
  experience: "content.write",
  skills: "content.write",
  highlights: "content.write",
  media: "media.upload",
  messages: "inbox.manage",
  assistant: "inbox.manage",
  "assistant/settings": "assistant.configure",
  settings: "site.manage",
  "audit-logs": "audit.read",
  security: "account.self",
  team: "team.manage",
} satisfies Record<string, Permission>;
export function canOpen(role: string, section: string) {
  return (
    Object.hasOwn(sections, section) &&
    can(role, sections[section as keyof typeof sections])
  );
}

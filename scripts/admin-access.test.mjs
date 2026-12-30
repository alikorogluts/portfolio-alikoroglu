// Exercise the real authorization boundary with synthetic sessions and in-memory data.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import { SignJWT } from "jose";
const load = createRequire(import.meta.url);
function stub(name, exports) {
  const id = load.resolve(name);
  load.cache[id] = { id, filename: id, loaded: true, exports };
}
let session, token, member, events;
const version = "2026-01-01T00:00:00.000Z";
const db = {
  adminSession: {
    findUnique: async () => session,
    updateMany: async (data) => events.push(["revoke", data.where.userId]),
  },
  adminUser: {
    findUnique: async () => member,
    updateMany: async (args) => {
      events.push(["update", args.data]);
      return { count: 1 };
    },
    create: async ({ data }) => {
      assert.ok(data.passwordHash && !data.password);
      events.push(["create", data.role]);
      return { id: "new" };
    },
  },
  portfolioProject: {
    create: async ({ data }) => {
      events.push(["project", data.title]);
      return { id: "demo", ...data };
    },
  },
  adminAuditLog: {
    create: async ({ data }) => events.push(["audit", data.action]),
  },
  $transaction: async (fn) => fn(db),
};
stub("../lib/prisma.ts", { prisma: db, readWithRetry: (fn) => fn() });
stub("next/headers", {
  cookies: async () => ({ get: () => ({ value: token }) }),
  headers: async () => new Headers(),
});
stub("next/cache", { revalidatePath: () => {} });
stub("next/navigation", {
  redirect: (path) => {
    throw new Error(path);
  },
});
const { can, canOpen, sections } = load("../lib/admin-access.ts");
const { getCurrentUser } = load("../lib/auth.ts");
const cms = load("../app/admin/actions.ts");
const team = load("../app/admin/team/actions.ts");
const upload = load("../app/api/admin/media/upload/route.ts").POST;
const github = load("../app/admin/projects/github/actions.ts");
const { deleteMedia } = load("../app/admin/media/actions.ts");
const { deleteAssistantLead } = load("../app/admin/assistant/actions.ts");
const denied = /access=denied/;
function form(values) {
  const f = new FormData();
  for (const [key, val] of Object.entries(values)) f.set(key, val);
  return f;
}
beforeEach(async () => {
  const secret = randomBytes(32).toString("hex");
  process.env.AUTH_SECRET = secret;
  session = {
    userId: "actor",
    user: { id: "actor", isActive: true, role: "VIEWER" },
    expiresAt: new Date(Date.now() + 60000),
  };
  // A stale claim must not override the current database role.
  token = await new SignJWT({ userId: "actor", role: "OWNER" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1m")
    .sign(new TextEncoder().encode(secret));
  member = { role: "EDITOR", isActive: true, updatedAt: new Date(version) };
  events = [];
});

test("the navigation matrix matches the four roles and denies unknown sections", () => {
  const viewer = ["", "projects", "security"];
  const editor = [
    ...viewer,
    "projects/new",
    "profile",
    "hero",
    "experience",
    "skills",
    "highlights",
    "media",
  ];
  const admin = [
    ...editor,
    "messages",
    "assistant",
    "settings",
    "audit-logs",
    "projects/github",
  ];
  for (const [role, expected] of Object.entries({
    VIEWER: viewer,
    EDITOR: editor,
    ADMIN: admin,
    OWNER: [...admin, "assistant/settings", "team"],
  })) {
    assert.deepEqual(
      Object.keys(sections)
        .filter((k) => canOpen(role, k))
        .sort(),
      expected.sort(),
    );
    assert.equal(canOpen(role, "unlisted"), false);
  }
  assert.equal(can("unknown", "content.write"), false);
  assert.equal(can("constructor", "team.manage"), false);
});
test("inactive, expired, revoked and missing sessions fail closed", async () => {
  assert.equal((await getCurrentUser()).role, "VIEWER");
  const original = session;
  for (const row of [
    { ...original, user: { ...original.user, isActive: false } },
    { ...original, expiresAt: new Date(0) },
    { ...original, revokedAt: new Date() },
    null,
  ]) {
    session = row;
    assert.equal(await getCurrentUser(), null);
  }
});
test("viewers cannot call a CMS mutation, even with stale owner claims", async () => {
  for (const [name, action] of Object.entries(cms)) {
    await assert.rejects(action(new FormData()), denied, name);
  }
  assert.deepEqual(events, []);
});
test("editors can publish a project but cannot delete, manage the inbox or change settings", async () => {
  session.user.role = "EDITOR";
  await assert.rejects(
    cms.createProject(
      form({
        title: "Example",
        description: "Project description",
        isPublished: "on",
      }),
    ),
    /success=/,
  );
  assert.deepEqual(events, [
    ["project", "Example"],
    ["audit", "PROJECT_CREATED"],
  ]);
  for (const action of [
    cms.deleteProject,
    cms.deleteExperience,
    cms.deleteSkill,
    cms.deleteHighlight,
    cms.updateSettings,
    cms.markMessageRead,
    cms.restoreMessage,
    deleteAssistantLead,
    deleteMedia,
    github.saveImport,
    github.undoImport,
  ]) {
    await assert.rejects(action(new FormData()), denied);
  }
});
test("uploads check permissions before parsing any files", async () => {
  let parsed = false;
  const request = {
    formData: async () => {
      parsed = true;
      return new FormData();
    },
  };
  assert.equal((await upload(request)).status, 403);
  assert.equal(parsed, false);
  session.user.role = "EDITOR";
  assert.equal((await upload(request)).status, 400);
  assert.equal(parsed, true);
  token = undefined;
  assert.equal((await upload(request)).status, 401);
});
test("administrators manage content but cannot provision accounts or assign roles", async () => {
  session.user.role = "ADMIN";
  assert.ok(can("ADMIN", "content.delete"));
  assert.equal(can("ADMIN", "assistant.configure"), false);
  for (const action of [team.addMember, team.updateMember])
    await assert.rejects(action(new FormData()), denied);
  assert.deepEqual(events, []);
});
const change = { id: "other", role: "ADMIN", status: "inactive", version };
test("only non-owner accounts can be changed and stale forms cannot overwrite a change", async () => {
  session.user.role = "OWNER";
  for (const data of [{ id: "actor" }, { role: "OWNER" }, { role: "unknown" }])
    await assert.rejects(
      team.updateMember(form({ ...change, ...data })),
      /state=invalid/,
    );
  await assert.rejects(
    team.updateMember(form({ ...change, version: new Date(0).toISOString() })),
    /state=conflict/,
  );
  member.role = "OWNER";
  await assert.rejects(team.updateMember(form(change)), /state=conflict/);
  assert.deepEqual(events, []);
});
test("membership changes revoke only the affected sessions and record the audit event", async () => {
  session.user.role = "OWNER";
  await assert.rejects(
    team.updateMember(form({ ...change, role: "EDITOR", status: "active" })),
    /state=unchanged/,
  );
  assert.deepEqual(events, []);
  await assert.rejects(team.updateMember(form(change)), /state=saved/);
  assert.deepEqual(events, [
    ["update", { role: "ADMIN", isActive: false }],
    ["revoke", "other"],
    ["audit", "UPDATE"],
  ]);
});
test("owner provisioning rejects ownership grants and stores a hash for new members", async () => {
  session.user.role = "OWNER";
  const data = {
    name: "Example User",
    email: "test@example.org",
    password: randomBytes(20).toString("hex"),
  };
  await assert.rejects(
    team.addMember(form({ ...data, role: "OWNER" })),
    /state=invalid/,
  );
  await assert.rejects(
    team.addMember(form({ ...data, role: "VIEWER" })),
    /state=added/,
  );
  assert.deepEqual(events, [
    ["create", "VIEWER"],
    ["audit", "CREATE"],
  ]);
});

test("lead stages require inbox access and reject stale forms",async()=>{
 const {setStage}=load("../app/admin/assistant/actions.ts");
 const id="ab324aac-60d2-4f49-be93-a78101870001";
 const submit=(stage,version="")=>setStage(form({stage,version,id}));
 await assert.rejects(submit("won"),denied);
 session.user.role="EDITOR";
 await assert.rejects(submit("won"),denied);
 session.user.role="ADMIN";
 db.$queryRaw=async()=>[{id}];
 db.adminAuditLog.findFirst=async()=>({id:"v2",afterJson:"contacted"});
 await assert.rejects(submit("won","v1"),/conflict/);
 await submit("invalid","v2");
 assert.deepEqual(events,[]);
 await submit("won","v2");
 assert.deepEqual(events,[["audit","UPDATE"]]);
});

test("visitor and non-owner requests cannot enable test diagnostics",async()=>{
 process.env.ASSISTANT_ENABLED="true";
 const post=load("../app/api/assistant/route.ts").POST;
 const send=()=>post(new Request("https://example.com/api/assistant",{method:"POST",headers:{"x-assistant-preview":"fresh"},body:JSON.stringify({question:"Who is Ali?",sessionId:"1234567890abcdef"})}));
 session.user.role="ADMIN";
 assert.equal((await send()).status,403);
 session=null;
 assert.equal((await send()).status,403);
});

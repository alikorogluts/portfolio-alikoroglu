// Explicit client contract. Provider telemetry remains server-side.
const fields = new Set([
  "answer",
  "language",
  "section",
  "project",
  "alternatives",
  "evidence",
  "summary",
  "brief",
  "asksName",
  "introduced",
  "private",
  "privateReplyIndex",
  "note",
  "greeting",
]);
export function publicReply(data: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(data).filter(([key]) => fields.has(key)),
  );
}

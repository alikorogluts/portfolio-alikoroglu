export function historySeries(
  today: string,
  rows: { key: string; count: number }[],
) {
  const counts = new Map(rows.map(({ key, count }) => [key, count]));
  const extras = new Map<
    string,
    { projects: Record<string, number>; missed: Record<string, number> }
  >();
  for (const { key, count } of rows) {
    const match = /^stats:(\d{4}-\d{2}-\d{2}):(project|miss):(.+)$/.exec(key);
    if (!match) continue;
    const [, day, kind, name] = match;
    const entry = extras.get(day) ?? {
      projects: Object.create(null),
      missed: Object.create(null),
    };
    (kind === "project" ? entry.projects : entry.missed)[name] = count;
    extras.set(day, entry);
  }
  return Array.from({ length: 90 }, (_, index) => {
    const day = new Date(
      Date.parse(today + "T00:00:00Z") - (89 - index) * 86400000,
    )
      .toISOString()
      .slice(0, 10);
    const metric = (key: string) => counts.get("stats:" + day + ":" + key) ?? 0;
    const extra = extras.get(day);
    const projects: Record<string, number> = { ...extra?.projects },
      missed: Record<string, number> = { ...extra?.missed };
    return {
      day,
      projects,
      missed,
      visits: metric("visits"),
      views: Object.values(projects).reduce((a, b) => a + b, 0),
      unanswered: Object.values(missed).reduce((a, b) => a + b, 0),
      request: counts.get("request:global-day:" + day) ?? 0,
      gemini: counts.get("gemini:day:" + day) ?? 0,
      tokens: metric("tokens"),
      cache: metric("cache"),
      failed: metric("failed"),
    };
  });
}
export type UsageDay = ReturnType<typeof historySeries>[number];

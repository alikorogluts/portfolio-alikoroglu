export function historySeries(
  today: string,
  rows: { key: string; count: number }[],
) {
  const counts = new Map(rows.map(({ key, count }) => [key, count]));
  return Array.from({ length: 90 }, (_, index) => {
    const day = new Date(
      Date.parse(today + "T00:00:00Z") - (89 - index) * 86400000,
    )
      .toISOString()
      .slice(0, 10);
    const metric = (key: string) => counts.get("stats:" + day + ":" + key) ?? 0;
    return {
      day,
      request: counts.get("request:global-day:" + day) ?? 0,
      gemini: counts.get("gemini:day:" + day) ?? 0,
      tokens: metric("tokens"),
      cache: metric("cache"),
      failed: metric("failed"),
    };
  });
}
export type UsageDay = ReturnType<typeof historySeries>[number];

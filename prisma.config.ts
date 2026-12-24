import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Schema operations use a direct connection or the Supabase session pooler.
    // The runtime adapter in lib/prisma.ts still uses DATABASE_URL.
    url: process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL,
  },
});

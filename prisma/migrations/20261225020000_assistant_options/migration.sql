CREATE TABLE "AssistantOptions" (
  "id" INTEGER PRIMARY KEY CHECK ("id" = 1),
  "revision" INTEGER NOT NULL DEFAULT 0,
  "daily" INTEGER NOT NULL CHECK ("daily" BETWEEN 1 AND 100),
  "rpm" INTEGER NOT NULL CHECK ("rpm" BETWEEN 1 AND 10),
  "visitor" INTEGER NOT NULL CHECK ("visitor" BETWEEN 1 AND 40),
  "rules" TEXT NOT NULL,
  "replies" TEXT
);
CREATE TABLE "AssistantCache" (
  "key" TEXT PRIMARY KEY, "answer" TEXT NOT NULL, "expires" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "AssistantCache_expires_idx" ON "AssistantCache" ("expires");
CREATE TABLE "PortfolioVisit" (
  "key" TEXT PRIMARY KEY, "seenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "PortfolioVisit_seenAt_idx" ON "PortfolioVisit" ("seenAt");

CREATE TABLE "AssistantRateBucket" (
  "key" TEXT NOT NULL PRIMARY KEY,
  "count" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "AssistantRateBucket_updatedAt_idx" ON "AssistantRateBucket"("updatedAt");

CREATE TABLE "AssistantLead" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "sessionKey" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "note" TEXT NOT NULL,
  "topics" TEXT[] NOT NULL,
  "tone" TEXT NOT NULL,
  "turnCount" INTEGER NOT NULL,
  "consentedAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AssistantLead_createdAt_idx" ON "AssistantLead"("createdAt");

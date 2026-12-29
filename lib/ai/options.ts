import "server-only";
import { decodePolicy } from "./routing";
export { restricted } from "./routing";
import { prisma } from "@/lib/prisma";
import { dailyLimit } from "./assistant-control";
import { decryptTwoFactorSecret } from "@/lib/two-factor";

type Options = {
  revision: number;
  daily: number;
  rpm: number;
  visitor: number;
  rules: string;
  replies: string | null;
};
export async function options() {
  const [row] = await prisma.$queryRaw<
    Options[]
  >`SELECT * FROM "AssistantOptions" WHERE id=1`;
  const cap = dailyLimit();
  const policy = decodePolicy(row?.rules ?? "");
  return row
    ? { ...row, policy, rules: policy.blocked, daily: Math.min(row.daily, cap) }
    : {
        policy,
        revision: 0,
        daily: cap,
        rpm: 3,
        visitor: 6,
        rules: "",
        replies: null,
      };
}
export function readReplies(value: string | null) {
  if (value === null) return undefined;
  const text = decryptTwoFactorSecret(value);
  if (!text.startsWith("assistant:")) throw new Error("Invalid message format");
  return text.slice(10);
}
export async function lookup(key: string) {
  const [row] = await prisma.$queryRaw<
    { answer: string }[]
  >`SELECT answer FROM "AssistantCache" WHERE key=${key} AND expires>NOW()`;
  return row?.answer;
}
export async function remember(key: string, answer: string, minutes = 60) {
  await prisma.$executeRaw`INSERT INTO "AssistantCache" VALUES (${key},${answer},NOW()+make_interval(mins => ${minutes}::int))
    ON CONFLICT (key) DO UPDATE SET answer=EXCLUDED.answer,expires=EXCLUDED.expires`;
}

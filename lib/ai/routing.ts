import { z } from "zod";
import { plain } from "./conversation";
import {
  isBlockedQuestion,
  isPrivateInput,
  isSafeOutput,
} from "./assistant-policy";
import { blockedMedia } from "./approved-questions";

export const actions = {
  gemini: "Gemini’ye yönlendir",
  reply: "Hazır yanıt ver",
  offer: "İş teklifi başlat",
  block: "Konuyu engelle",
} as const;
const rule = z
  .object({
    trigger: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .refine((s) => !!normalize(s)),
    match: z.enum(["exact", "phrase"]),
    action: z.enum(["gemini", "reply", "offer", "block"]),
    value: z.string().trim().max(500),
  })
  .superRefine((r, ctx) => {
    if (
      (r.action === "gemini" || r.action === "reply") &&
      (!r.value ||
        !isSafeOutput(r.value) ||
        isBlockedQuestion(r.value) ||
        isPrivateInput(r.value) ||
        (r.action === "gemini" &&
          (r.value.length > 180 || blockedMedia.test(r.value))))
    )
      ctx.addIssue({
        code: "custom",
        message:
          "Geçerli bir genel soru veya yanıt yazın. Gizli bilgi, kod ve bağlantı kullanmayın.",
      });
  });
export type Rule = z.infer<typeof rule>;
const copy = z
  .string()
  .trim()
  .max(350)
  .refine((s) => !s || isSafeOutput(s));
export const policySchema = z
  .object({
    blocked: z.string().trim().max(2000),
    routes: z.array(rule).max(50),
    cacheMinutes: z.number().int().min(0).max(1440),
    mode: z.enum(["auto", "site"]),
    media: z.boolean(),
    bubble: z.boolean().default(true),
    introTr: copy.default(""),
    introEn: copy.default(""),
    greetingTr: copy,
    greetingEn: copy,
    redirectTr: copy,
    redirectEn: copy,
    style: z.enum(["normal", "brief", "technical"]),
    sales: z.boolean(),
  })
  .refine(
    (p) =>
      new Set(p.routes.map((r) => r.match + ":" + normalize(r.trigger)))
        .size === p.routes.length,
    "Aynı eşleşme iki kez girilemez.",
  );
export type Policy = z.infer<typeof policySchema>;
export const defaults: Policy = {
  blocked: "",
  routes: [],
  cacheMinutes: 60,
  mode: "auto",
  media: true,
  bubble: true,
  introTr: "",
  introEn: "",
  greetingTr: "",
  greetingEn: "",
  redirectTr: "",
  redirectEn: "",
  style: "normal",
  sales: true,
};
const prefix = "assistant-policy-v1\n";
export function decodePolicy(raw: string): Policy {
  return raw.startsWith(prefix)
    ? policySchema.parse(JSON.parse(raw.slice(prefix.length)))
    : { ...defaults, blocked: raw };
}
export const encodePolicy = (policy: Policy) =>
  prefix + JSON.stringify(policySchema.parse(policy));
export function normalize(s: string) {
  return plain(s)
    .replace(/[^\p{L}\p{N}+#]+/gu, " ")
    .trim();
}
export function restricted(rules: string, ...values: string[]) {
  const terms = rules.split(/\r?\n/).map(plain).filter(Boolean);
  return values.some((v) => terms.some((t) => plain(v).includes(t)));
}
export function routeQuestion(policy: Policy, input: string) {
  if (isPrivateInput(input) || isBlockedQuestion(input))
    return { action: "protected" as const };
  if (restricted(policy.blocked, input)) return { action: "block" as const };
  const q = normalize(input);
  const match =
    policy.routes.find(
      (r) => r.match === "exact" && q === normalize(r.trigger),
    ) ||
    policy.routes.find(
      (r) =>
        r.match === "phrase" &&
        (" " + q + " ").includes(" " + normalize(r.trigger) + " "),
    );
  if (match) {
    if (restricted(policy.blocked, match.value))
      return { action: "block" as const };
    return match;
  }
  if (policy.media && blockedMedia.test(input))
    return { action: "media" as const };
  return { action: "auto" as const };
}

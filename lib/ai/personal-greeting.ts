import "server-only";
import { createHash, randomInt, createHmac } from "node:crypto";
import { introduction, plain } from "./conversation";

// A name is a greeting cue only. Never unlock private replies or grant access.
export function personalGreeting(question: string, last: unknown, session: string, token: unknown) {
  const digest = process.env.ASSISTANT_GREETING_HASH?.trim();
  if (!digest || !/^[a-f0-9]{64}$/.test(digest)) return;
  const secret = process.env.ASSISTANT_SIGNING_SECRET || process.env.AUTH_SECRET;
  if (!secret) return;
  const sign = (value: string) =>
    createHmac("sha256", secret)
      .update("welcome:" + session + ":" + digest + ":" + value)
      .digest("hex");
  const name = introduction(question);
  const matches = [name, name.replace(/['’]?(?:im|um)$/, "")].some(
    (v) => createHash("sha256").update(v).digest("hex") === digest,
  );
  if (matches && (!token || (typeof token === "string" && token.startsWith("more:")))) {
    const first = name.split(" ")[0];
    const payload = first + "." + (Date.now() + 180000);
    return {
      answer: "Emin olmak için soruyorum 😊 Ali bu hayatta en çok kimi sever?",
      private: true,
      greeting: payload + "." + sign(payload),
    };
  }
  if (typeof token !== "string") return;
  const more = token.startsWith("more:");
  if (
    more &&
    !/^(?:(?:ali['’]?nin |bana )?baska(?: bir)? (?:mesaj|not)\w*(?: daha)? var ?mi(?: bana)?|bir (?:tane )?daha(?: (?:goster|oku|var ?mi))?|diger (?:not|mesaj)\w*|baska(?: var ?mi)?|another (?:message|note)|one more)$/.test(
      plain(question),
    )
  )
    return;
  const [first, expires, signature] = (more ? token.slice(5) : token).split(".");
  const miss = { answer: "Bu kez bilemedin. İstersen yeniden tanışabiliriz.", private: true };
  if (
    !first ||
    Number(expires) < Date.now() ||
    sign((more ? "more:" : "") + first + "." + expires) !== signature
  )
    return miss;
  const answer = plain(question)
    .replace(/[^a-z ]/g, "")
    .trim();
  if (
    !more &&
    !matches &&
    ![
      first,
      first + "yi",
      first + "i",
      "ben",
      "beni",
      "benim",
      "bensem",
      "tabii ki beni",
      "beni sever",
    ].includes(answer)
  )
    return miss;
  try {
    const values: unknown = JSON.parse(process.env.ASSISTANT_GREETING_REPLIES_JSON || "[]");
    if (
      !Array.isArray(values) ||
      values.length > 20 ||
      !values.every((v) => typeof v === "string" && v.trim() && v.length <= 500)
    )
      return miss;
    const replies = [...new Set<string>(values)];
    if (replies.length < 2) return miss;
    const choices = replies.map((_, i) => i).filter((i) => i !== last);
    const index = choices[randomInt(choices.length)];
    const display = first.charAt(0).toLocaleUpperCase("tr") + first.slice(1);
    const note = aliNote(replies[index], index);
    const payload = "more:" + first + "." + expires;
    const greeting = payload + "." + sign(payload);
    if (more) return { ...note, greeting, answer: "Ali’nin sana bir notu daha var. 🤍" };
    return { ...note, greeting, note: "Ben en çok " + display + "’yi seviyorum. 🤍\n" + note.note };
  } catch {
    return miss;
  }
}

export function aliNote(message: string, privateReplyIndex: number) {
  // Older configurations wrapped the author's words in an assistant greeting.
  const note = message.match(/“([^”]+)”/u)?.[1] || message.trim();
  return { answer: "Ali’nin sana bir notu var.", note, private: true, privateReplyIndex };
}

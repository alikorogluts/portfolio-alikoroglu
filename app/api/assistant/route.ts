import { publicReply } from "@/lib/ai/public-reply";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/admin-access";
import { missedTopic, checkAnswer } from "@/lib/ai/insights";
import {
  countMetric,
  analyticsAllowed,
  trackConversation,
} from "@/lib/ai/usage";
import { projectGuide } from "@/lib/ai/project-guide";
import { aliNote, personalGreeting } from "@/lib/ai/personal-greeting";
import { guide } from "@/lib/ai/site-guide";
import { sectionFor, visitorName, welcome, plain } from "@/lib/ai/conversation";
import { notifyOwner } from "@/lib/notify-owner";
import { NextResponse, type NextRequest } from "next/server";
import { createHash } from "node:crypto";
import {
  options,
  restricted,
  lookup,
  remember,
  readReplies,
} from "@/lib/ai/options";
import { verifyEvidence } from "@/lib/ai/assistant-control";
import { publicQuestion } from "@/lib/ai/public-question";
import { routeQuestion } from "@/lib/ai/routing";
import { approvedQuestion } from "@/lib/ai/approved-questions";
import { getAssistantContext } from "@/lib/ai/assistant-context";
import { formatAssistantRuntimeContext } from "@/lib/ai/assistant-context-format";
import {
  generateGeminiAnswer,
  GeminiRequestError,
} from "@/lib/ai/gemini-provider";
import {
  assistantEnabled,
  createEvidence,
  privateReply,
  RateLimitError,
  readLimitedBody,
  reserveQuota,
  sessionIdentity,
} from "@/lib/ai/assistant-control";
import {
  assessQuestion,
  isBlockedQuestion,
  isPrivateInput,
  isSafeOutput,
  MAX_CONTEXT_LENGTH,
  MAX_QUESTION_LENGTH,
  sanitizeContext,
  questionLanguage,
} from "@/lib/ai/assistant-policy";
import { consult, summarize, opportunity } from "@/lib/ai/project-brief";
import { getPortfolioProjects, getSiteSettings } from "@/lib/portfolio-data";

export const runtime = "nodejs";

function jsonError(message: string, status: number) {
  return NextResponse.json({ message }, { status });
}
async function postToLocalModel(
  question: string,
  language: string,
  runtimeContext: string,
) {
  const url = (
    process.env.LOCAL_LLM_SERVICE_URL || "http://127.0.0.1:8000"
  ).replace(/\/+$/, "");
  const response = await fetch(url + "/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, language, runtimeContext }),
    signal: AbortSignal.timeout(120_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Local model unavailable");
  return (await response.json()) as { answer?: unknown; latencyMs?: number };
}
export async function POST(request: NextRequest) {
  if (!assistantEnabled()) return jsonError("Not found", 404);
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin)
    return jsonError("Invalid origin", 403);
  const rawBody = await readLimitedBody(request, 10000);
  if (!rawBody || rawBody.length > 10000)
    return jsonError("Geçersiz istek.", 400);
  let body: {
    project?: unknown;
    question?: unknown;
    sessionId?: unknown;
    known?: unknown;
    asked?: unknown;
    history?: unknown;
    brief?: unknown;
    greeting?: unknown;
    language?: unknown;
    previousPrivateIndex?: unknown;
  };
  try {
    body = JSON.parse(rawBody);
  } catch {
    return jsonError("Geçersiz istek.", 400);
  }
  if (!body || typeof body !== "object")
    return jsonError("Geçersiz istek.", 400);
  const question =
    typeof body.question === "string" ? body.question.trim() : "";
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  if (
    !question ||
    question.length > MAX_QUESTION_LENGTH ||
    !/^[a-zA-Z0-9-]{16,64}$/.test(sessionId)
  )
    return jsonError("Geçersiz soru veya oturum.", 400);
  try {
    const preview = request.headers.get("x-assistant-preview");
    if (preview) {
      const user = await getCurrentUser();
      if (!user || !can(user.role, "assistant.configure"))
        return jsonError("Forbidden", 403);
      if (isPrivateInput(question))
        return jsonError("Private messages are disabled in preview.", 400);
    }
    const settings = await getSiteSettings();
    if (settings.maintenanceMode)
      return jsonError("Asistan şu anda bakımda.", 503);
    await reserveQuota(request.headers, "request");
    let missed: string | undefined;
    async function respond(data: Record<string, unknown>, init?: ResponseInit) {
      if (preview)
        return NextResponse.json(
          {
            ...publicReply(data),
            diagnostic:
              data.source ??
              (data.alternatives
                ? "redirect"
                : "brief" in data
                  ? "sales"
                  : data.section
                    ? "navigation"
                    : "greeting"),
          },
          { headers: { "Cache-Control": "private, no-store" } },
        );
      if (
        !data.private &&
        settings.analyticsEnabled &&
        analyticsAllowed(request.headers)
      ) {
        const cause =
          data.source === "filtered"
            ? "filtered"
            : data.source === "fallback"
              ? "error"
              : data.source === "limit"
                ? "limit"
                : "unknown";
        await trackConversation(
          sessionIdentity(request.headers, sessionId),
          missed ? missed + ":" + cause : undefined,
        );
      }
      if (data.source === "custom") await countMetric("custom");
      if (!data.private && !data.source) {
        await countMetric(
          data.alternatives
            ? "redirect"
            : "brief" in data
              ? "sales"
              : data.section
                ? "navigation"
                : "greeting",
        );
      }
      return NextResponse.json(publicReply(data), init);
    }
    const config = await options();
    // Private messages bypass model, retrieval, lead evidence and all conversation storage.
    if (isPrivateInput(question)) {
      await reserveQuota(request.headers, "private");
      const response = privateReply(
        question,
        body.previousPrivateIndex,
        readReplies(config.replies),
      );
      return response
        ? respond(aliNote(response.answer, response.privateReplyIndex), {
            headers: { "Cache-Control": "private, no-store" },
          })
        : jsonError("Bu isteğe cevap veremiyorum.", 400);
    }
    const session = sessionIdentity(request.headers, sessionId);
    const surprise =
      !preview &&
      personalGreeting(
        question,
        body.previousPrivateIndex,
        session,
        body.greeting,
      );
    if (surprise) {
      await reserveQuota(request.headers, "private");
      return respond(surprise, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }
    const previousLanguage =
      body.language ??
      (body.brief && typeof body.brief === "object" && "language" in body.brief
        ? body.brief.language
        : undefined);
    const language = questionLanguage(
      question,
      previousLanguage === "en" || previousLanguage === "tr"
        ? previousLanguage
        : undefined,
    );
    const en = language === "en";
    const { policy } = config;
    const route = routeQuestion(policy, question);
    const custom = route.action === "gemini" ? route.value : undefined;
    const redirectText =
      (en ? policy.redirectEn : policy.redirectTr) ||
      (en
        ? "I can help you explore Ali’s work or discuss a proposal. Would you like to see projects, review his skills or contact him?"
        : "Ali’nin hangi çalışmasıyla ilgileniyorsunuz? Projeleri birlikte inceleyebilir, deneyimini konuşabilir veya iş teklifinizi iletebiliriz.");
    const alternatives = () =>
      respond({ answer: redirectText, alternatives: true, language });
    const refuse = en
      ? "I can only discuss public portfolio information."
      : "Yalnızca herkese açık portfolyo bilgilerini paylaşabilirim.";
    if (route.action === "media" || route.action === "block")
      return alternatives();
    if (route.action === "reply")
      return respond({
        answer: route.value,
        language,
        evidence: createEvidence(session, assessQuestion(question)),
        source: "custom",
      });
    const automatic = route.action === "auto";

    if (restricted(config.rules, question))
      return respond({ answer: refuse, alternatives: true });
    const hello = automatic && welcome(question, !en, body.known === true);
    if (hello) {
      const greeting = en ? policy.greetingEn : policy.greetingTr;
      return respond(
        greeting && "asksName" in hello
          ? { ...hello, answer: greeting, asksName: false }
          : hello,
      );
    }
    const section = sectionFor(question);
    const firstName =
      automatic &&
      !/\b(?:staj\w*|biliyor|nedir|hangi|typescript|python|react|truvalens|docker|tecrube\w*|detay\w*|varmi|mezun|zir\w*|halkbank|teknofest)\b/.test(
        plain(question),
      ) &&
      !question.includes("?") &&
      !body.brief &&
      !section &&
      !opportunity(question) &&
      !/istiyorum|yaptır|yaptir|ortaklı|i need|i want/i.test(question) &&
      visitorName(question, body.asked === true);
    if (firstName && !isBlockedQuestion(firstName))
      return respond(
        {
          answer: en
            ? "Lovely to meet you, " +
              firstName +
              "! Are you exploring Ali’s work or thinking about a project together?"
            : "Tanıştığımıza memnun oldum, " +
              firstName +
              "! Ali’nin çalışmalarını mı merak ediyorsunuz, yoksa aklınızda birlikte çalışabileceğiniz bir proje mi var?",
          introduced: true,
          private: true,
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );

    if (isBlockedQuestion(question)) {
      if (
        settings.contactFormEnabled &&
        (opportunity(question) || body.brief)
      ) {
        const evidence = createEvidence(session, {
          topic: "Hiring / collaboration",
          tone: "Neutral",
          details: [],
        });
        return respond({
          answer: en
            ? "Please use Contact Ali below for your offer. Keep personal details out of the chat."
            : "Teklifinizi aşağıdaki iletişim formuyla Ali’ye iletebilirsiniz. Kişisel bilgilerinizi sohbet yerine formda paylaşın.",
          evidence,
        });
      }
      return alternatives();
    }
    const history = Array.isArray(body.history)
      ? body.history.slice(-4).flatMap((token) => {
          const claim =
            typeof token === "string" ? verifyEvidence(session, token) : null;
          return claim?.canonical ? [claim.canonical] : [];
        })
      : [];
    const offer = route.action === "offer";
    const proposal =
      (offer ||
        (automatic &&
          (policy.sales || !!body.brief) &&
          !approvedQuestion(question))) &&
      settings.contactFormEnabled
        ? await consult(
            offer
              ? en
                ? "I want to hire Ali"
                : "İş teklifi vermek istiyorum"
              : question,
            body.brief,
            getPortfolioProjects,
            language,
          )
        : undefined;
    if (proposal) {
      const summary = proposal.brief ? summarize(proposal.brief) : "";
      if (restricted(config.rules, proposal.answer, summary))
        return respond({ answer: refuse, alternatives: true });
      const evidence = createEvidence(session, {
        ...assessQuestion(question),
        topic: "Hiring / collaboration",
      });
      return respond({
        ...proposal,
        summary,
        evidence,
        language: proposal.brief?.language ?? language,
      });
    }
    const projects = await getPortfolioProjects();
    const projectReply = projectGuide(question, body.project, projects, !en);
    const intent = publicQuestion(
      question,
      projects,
      body.project,
      history.at(-1),
    );
    const project = custom ? undefined : intent?.project;
    const approved =
      custom ||
      (intent && (project || /portfolyo|portfolio/i.test(question))
        ? intent.question
        : approvedQuestion(question) || intent?.question);
    const navigation =
      /^(?:projeler|projeleri|projects|skills|experience|profil|profile|iletisim|contact|projeleri gor|yetenekler|deneyim)$/.test(
        plain(question),
      );
    if (
      !custom &&
      projectReply &&
      (!approved || /\b(github|demo|repo|link|denemek)\b/.test(plain(question)))
    ) {
      if (
        !isSafeOutput(projectReply.answer) ||
        restricted(config.rules, projectReply.answer)
      )
        return alternatives();
      return respond({
        ...projectReply,
        section: "projects",
        evidence: createEvidence(session, assessQuestion("project"), approved),
      });
    }
    if (restricted(config.rules, question, approved || ""))
      return respond({ answer: refuse, alternatives: true });
    const assessment = assessQuestion(question);
    const evidence = createEvidence(session, assessment, approved);
    const destination = project
      ? "projects"
      : section ||
        (/staj deneyimi/.test(approved || "")
          ? "experience"
          : sectionFor(approved || question)) ||
        "profile";
    if (!custom && section && (!approved || navigation)) {
      const answer = await guide(section, !en);
      if (!isSafeOutput(answer) || restricted(config.rules, answer))
        return respond({ answer: refuse, alternatives: true });
      return respond({ answer, section, evidence });
    }
    if (!approved) {
      if (automatic) missed = missedTopic(question);
      return alternatives();
    }
    const provider = process.env.ASSISTANT_PROVIDER?.trim() || "gemini";
    if (
      provider !== "gemini" &&
      !(provider === "local" && process.env.NODE_ENV === "development")
    )
      return jsonError("Asistan yapılandırılmamış.", 503);
    if (
      policy.mode === "site" ||
      (provider === "gemini" && !process.env.GEMINI_API_KEY?.trim())
    ) {
      const target = destination || "projects";
      await countMetric(policy.mode === "site" ? "navigation" : "unconfigured");
      const answer = projectReply?.answer || (await guide(target, !en));
      if (!isSafeOutput(answer) || restricted(config.rules, answer))
        return respond({ answer: refuse, alternatives: true });
      return respond({
        answer,
        section: target,
        project,
        language,
        evidence,
        source: "guide",
      });
    }
    const context = sanitizeContext(await getAssistantContext(approved));
    context.language = language;
    const runtimeContext = formatAssistantRuntimeContext(context).slice(
      0,
      MAX_CONTEXT_LENGTH,
    );
    const key = createHash("sha256")
      .update(
        JSON.stringify([
          "intent-v4",
          provider,
          process.env.GEMINI_MODEL,
          approved,
          context.language,
          runtimeContext,
          config.revision,
        ]),
      )
      .digest("hex");
    const cached =
      preview !== "fresh" && policy.cacheMinutes > 0 && (await lookup(key));
    if (cached && isSafeOutput(cached) && !restricted(config.rules, cached)) {
      await countMetric("cache");
      return respond({
        answer: cached,
        section: destination,
        project,
        language,
        evidence,
        source: "cache",
      });
    }
    let result: { answer?: unknown; latencyMs?: number; tokens?: number };

    if (provider === "local")
      result = await postToLocalModel(approved, language, runtimeContext);
    else {
      try {
        await reserveQuota(request.headers, "gemini", config);
        result = await generateGeminiAnswer(
          approved,
          language,
          runtimeContext,
          policy.style,
        );
        await countMetric("success");
        if (result.tokens) await countMetric("tokens", result.tokens);
      } catch (error) {
        if (
          !(
            error instanceof RateLimitError ||
            error instanceof GeminiRequestError
          )
        )
          throw error;
        if (error instanceof GeminiRequestError) {
          await countMetric("failed");
          if (error.status === 429) await countMetric("provider-limit");
        } else await countMetric(error.scope);
        const limit = error instanceof RateLimitError || error.status === 429;
        const reason =
          error instanceof RateLimitError
            ? error.scope
            : error.status === 429
              ? "provider"
              : "error";
        if (reason === "day" || reason === "provider" || reason === "error")
          await notifyOwner(
            limit ? "quota" : "assistant",
            undefined,
            reason === "day"
              ? "Sitenin günlük Gemini istek sınırına ulaşıldı."
              : reason === "provider"
                ? "Google Gemini isteği kota veya hız sınırı nedeniyle reddetti (HTTP 429)."
                : error.message,
          );
        const target = destination || "projects";
        missed = missedTopic(question);
        const fallback = projectReply?.answer || (await guide(target, !en));
        if (!isSafeOutput(fallback) || restricted(config.rules, fallback))
          return alternatives();
        return respond({
          answer: fallback,
          reason,
          source: limit ? "limit" : "fallback",
          section: target,
          project,
          language,
          evidence,
        });
      }
    }
    const answer =
      typeof result.answer === "string" ? result.answer.trim() : "";
    const deniesPublishedProject=project && projectReply && /(?:proje.{0,32}(?:bulunmuyor|mevcut degil|yer almiyor|yoktur)|no (?:such )?project|(?:could not|cannot|couldn.t|can.t) find.{0,40}project)/i.test(plain(answer));
    if (deniesPublishedProject || !isSafeOutput(answer) || restricted(config.rules, answer)) {
      missed = missedTopic(question);
      await countMetric("filtered");
      const fallback = projectReply?.answer || (await guide(destination, !en));
      if (!isSafeOutput(fallback) || restricted(config.rules, fallback))
        return alternatives();
      return respond({
        source: "filtered",
        answer: fallback,
        evidence,
        section: destination,
        project,
        language,
      });
    }
    if (
      provider === "gemini" &&
      (preview ||
        (settings.analyticsEnabled && analyticsAllowed(request.headers)))
    ) {
      const matched = checkAnswer(question, answer);
      if (matched !== undefined)
        await countMetric(matched ? "probe-hit" : "probe-miss");
    }
    if (!preview && policy.cacheMinutes > 0)
      await remember(key, answer, policy.cacheMinutes).catch(() => undefined);
    return respond({
      answer,
      section: destination,
      project,
      language,
      evidence,
      source: provider,
    });
  } catch (error) {
    if (error instanceof RateLimitError)
      return jsonError(
        "Şu anki asistan kullanım sınırına ulaşıldı. Daha sonra tekrar dene veya iletişim formunu kullan.",
        429,
      );
    await notifyOwner(
      error instanceof GeminiRequestError && error.status === 429
        ? "quota"
        : "assistant",
    );
    if (error instanceof GeminiRequestError)
      return jsonError(error.message, error.status);
    // Fail closed if the quota database is unavailable. No key, prompt or raw error is returned.
    return jsonError(
      "Asistan şu anda kullanılamıyor. İletişim formunu kullanabilirsin.",
      503,
    );
  }
}

import {adminTr} from "@/app/admin/locale";
import { Archive, Check, Inbox, MailOpen, Trash2 } from "lucide-react";

import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { restoreMessage, archiveMessage, deleteMessage, markMessageRead, markMessageUnread } from "../actions";
import { AdminShell } from "../admin-shell";
import { EmptyState, FieldDescription, SectionCard, StatusBadge } from "../admin-ui";
import { AdminFeedback, ConfirmSubmitButton, SubmitButton } from "../form-controls";
import { MessagesFilter } from "./messages-filter";

type MessagesPageProps = {
  searchParams: Promise<{ q?: string; status?: string; success?: string; error?: string }>;
};

function formatDate(date: Date,tr:boolean) {
  return new Intl.DateTimeFormat(tr?"tr-TR":"en-US", {
    dateStyle: "short",
    timeStyle: "short", timeZone:"Europe/Istanbul",
  }).format(date);
}

export default async function AdminMessagesPage({ searchParams }: MessagesPageProps) {
 const tr=await adminTr();

  await requireAdmin("inbox.manage");
  const { q = "", status = "all", success, error } = await searchParams;
  const query = q.trim();
  const messages = await prisma.contactMessage.findMany({
    where: {
      ...(status === "read" ? { isRead: true, archivedAt: null } : {}),
      ...(status === "unread" ? { isRead: false, archivedAt: null } : {}),
      ...(status === "archived" ? { archivedAt: { not: null } } : {}),
      ...(status === "all" || !status ? { archivedAt: null } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
              { subject: { contains: query, mode: "insensitive" } },
              { message: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AdminShell title={tr ? "Gelen kutusu" : "Inbox"} description={tr ? "İletişim formundan gelen mesajları inceleyin ve yanıtlayın." : "Review and reply to messages submitted through the contact form."}>
      <AdminFeedback message={success} />
      <AdminFeedback message={error} type="error" />
      <SectionCard className="mb-5">
        <MessagesFilter query={query} status={status} />
        <FieldDescription className="mt-3">
          {tr ? "Arşivlenen mesajları Arşiv filtresinden geri alabilirsiniz." : "Restore archived messages using the Archived filter."}
        </FieldDescription>
      </SectionCard>

      <div className="grid gap-4">
        {messages.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={tr ? "Mesaj bulunamadı" : "No messages found"}
            description={tr ? "Bu filtreyle eşleşen mesaj yok." : "No messages match this filter."}
          />
        ) : null}

        {messages.map((message) => (
          <SectionCard key={message.id}>
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 id={"msg-"+message.id} className="scroll-mt-6 target:text-teal-200 text-lg font-medium text-white">{message.subject}</h2>
                  <StatusBadge tone={message.archivedAt ? "neutral" : message.isRead ? "neutral" : "warning"}>
                    {message.archivedAt ? (tr ? "Arşiv" : "Archived") : message.isRead ? (tr ? "Okundu" : "Read") : (tr ? "Yeni" : "New")}
                  </StatusBadge>
                </div>
                <p className="mt-2 text-sm text-white/50">
                  {message.name} · {message.email} · {formatDate(message.createdAt,tr)}
                </p>
                <div className="mt-4 rounded-md border border-white/10 bg-black/20 p-4">
                  <p className="max-w-4xl whitespace-pre-wrap text-sm leading-7 text-white/66">{message.message}</p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <a className="rounded-lg px-3 py-2 text-sm text-teal-200" href={"mailto:"+encodeURIComponent(message.email).replace("%40","@")+"?subject="+encodeURIComponent("Re: "+message.subject)}>{tr ? "Yanıtla" : "Reply"}</a>
                {message.archivedAt&&<form action={restoreMessage}><input type="hidden" name="messageId" value={message.id}/><SubmitButton size="sm">{tr ? "Geri al" : "Restore"}</SubmitButton></form>}
                {!message.isRead ? (
                  <form action={markMessageRead}>
                    <input type="hidden" name="messageId" value={message.id} />
                    <SubmitButton size="sm" pendingLabel={tr ? "İşleniyor…" : "Working…"} className="border border-white/10 bg-white/[0.03] text-white hover:bg-white/10 hover:text-white">
                      <Check className="mr-2 h-4 w-4" />
                      {tr ? "Okundu" : "Read"}
                    </SubmitButton>
                  </form>
                ) : null}
                {message.isRead ? (
                  <form action={markMessageUnread}>
                    <input type="hidden" name="messageId" value={message.id} />
                    <SubmitButton size="sm" pendingLabel={tr ? "İşleniyor…" : "Working…"} className="border border-white/10 bg-white/[0.03] text-white hover:bg-white/10 hover:text-white">
                      <MailOpen className="mr-2 h-4 w-4" />
                      {tr ? "Okunmadı" : "Unread"}
                    </SubmitButton>
                  </form>
                ) : null}
                {!message.archivedAt ? (
                  <form action={archiveMessage}>
                    <input type="hidden" name="messageId" value={message.id} />
                    <ConfirmSubmitButton size="sm" title={tr ? "Mesaj arşivlensin mi?" : "Archive this message?"} description={tr ? "Arşivden geri alabilirsiniz." : "You can restore it from the archive."} confirmLabel={tr ? "Arşivle" : "Archive"} className="border-white/10 bg-white/[0.03] text-white hover:bg-white/10 hover:text-white">
                      <Archive className="mr-2 h-4 w-4" />
                      {tr ? "Arşivle" : "Archive"}
                    </ConfirmSubmitButton>
                  </form>
                ) : null}
                <form action={deleteMessage}>
                  <input type="hidden" name="messageId" value={message.id} />
                  <ConfirmSubmitButton size="sm" confirmLabel={tr ? "Sil" : "Delete"}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    {tr ? "Sil" : "Delete"}
                  </ConfirmSubmitButton>
                </form>
              </div>
            </div>
          </SectionCard>
        ))}
      </div>
    </AdminShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/ui";
import { Conversation } from "@/features/soporte/conversation";
import { statusLabels } from "@/features/soporte/labels";
import { ReplyForm } from "@/features/soporte/ticket-forms";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tu aviso" };

export default async function OwnTicketPage({ params }: PageProps<"/ayuda/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const user = await requireUser(`/ayuda/${id}`);
  const supabase = await createClient();
  // Soporte puede leer más de lo que toca aquí: se filtra también en la consulta.
  const { data: ticket, error } = await supabase
    .from("support_tickets")
    .select("*, support_messages(id, body, from_support, internal, created_at)")
    .eq("id", id)
    .eq("reporter_id", user.id)
    .eq("support_messages.internal", false)
    .order("created_at", { referencedTable: "support_messages" })
    .maybeSingle();
  if (error) throw error;
  if (!ticket) notFound();

  return (
    <div className="max-w-2xl">
      <Link href="/ayuda" className="mb-6 inline-block underline underline-offset-4">Todos tus avisos</Link>
      <PageHeader title={ticket.subject}>
        <p>
          {statusLabels[ticket.status]}.{" "}
          {ticket.status === "resolved"
            ? "Si sigue sin funcionar, escribe aquí y se volverá a abrir."
            : "Vuelve a esta página para ver la respuesta."}
        </p>
      </PageHeader>
      <div className="space-y-10">
        <Conversation reporter="Tú" ticket={ticket} messages={ticket.support_messages} />
        <ReplyForm ticket={ticket.id} />
      </div>
    </div>
  );
}

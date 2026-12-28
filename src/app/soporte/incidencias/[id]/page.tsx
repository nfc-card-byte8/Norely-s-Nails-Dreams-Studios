import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { SubmitButton } from "@/components/submit-button";
import { PageHeader } from "@/components/ui";
import { Conversation } from "@/features/soporte/conversation";
import { Select } from "@/features/soporte/fields";
import { categoryLabels, priorityLabels, statusLabels } from "@/features/soporte/labels";
import { updateTicket } from "@/features/soporte/ticket-actions";
import { ReplyForm } from "@/features/soporte/ticket-forms";
import { requireSupport } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Incidencia" };

export default async function TicketPage({ params }: PageProps<"/soporte/incidencias/[id]">) {
  await requireSupport();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data: ticket, error } = await supabase
    .from("support_tickets")
    .select("*, support_messages(id, body, from_support, internal, created_at)")
    .eq("id", id)
    .order("created_at", { referencedTable: "support_messages" })
    .maybeSingle();
  if (error) throw error;
  if (!ticket) notFound();

  return (
    <>
      <Link href="/soporte/incidencias" className="mb-6 inline-block underline underline-offset-4">Todas las incidencias</Link>
      <PageHeader title={`${ticket.number}. ${ticket.subject}`} />
      <div className="grid gap-12 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-10">
          <Conversation
            reporter={ticket.contact_name || ticket.contact_email || "Cuenta eliminada"}
            ticket={ticket}
            messages={ticket.support_messages}
          />
          <ReplyForm ticket={ticket.id} support />
        </div>
        <aside className="space-y-8">
          <form key={`${ticket.status}-${ticket.priority}`} action={updateTicket} className="space-y-4">
            <input type="hidden" name="ticket" value={ticket.id} />
            <Select label="Estado" name="status" options={statusLabels} defaultValue={ticket.status} />
            <Select label="Prioridad" name="priority" options={priorityLabels} defaultValue={ticket.priority} />
            <SubmitButton variant="linea" pending="Guardando…">Guardar cambios</SubmitButton>
          </form>
          <dl className="space-y-3">
            <div>
              <dt className="text-sm text-tinta-suave">Tema</dt>
              <dd>{categoryLabels[ticket.category]}</dd>
            </div>
            {ticket.contact_email && (
              <div>
                <dt className="text-sm text-tinta-suave">Correo</dt>
                <dd className="break-words">{ticket.contact_email}</dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </>
  );
}

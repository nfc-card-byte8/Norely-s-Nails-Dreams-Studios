import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { formatMoment, statusLabels } from "@/features/soporte/labels";
import { NewTicketForm } from "@/features/soporte/ticket-forms";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ayuda" };

export default async function HelpPage({ searchParams }: PageProps<"/ayuda">) {
  const { codigo } = await searchParams;
  const code = typeof codigo === "string" && /^[\w@-]{1,64}$/.test(codigo) ? codigo : undefined;
  const user = await requireUser(code ? `/ayuda?codigo=${code}` : "/ayuda");
  const supabase = await createClient();
  const { data: tickets, error } = await supabase
    .from("support_tickets")
    .select("id, subject, status, created_at")
    .eq("reporter_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;

  return (
    <>
      <PageHeader title="¿Algo no funciona?">
        <p>Cuéntaselo a soporte técnico. La respuesta aparecerá en esta misma página.</p>
      </PageHeader>
      <div className="grid gap-14 lg:grid-cols-2">
        <NewTicketForm code={code} />
        {tickets.length > 0 && (
          <section>
            <h2 className="text-titular-s">Tus avisos</h2>
            <ul className="mt-4 divide-y divide-hueso-hondo border-y border-hueso-hondo">
              {tickets.map((ticket) => (
                <li key={ticket.id} className="flex items-baseline justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <Link href={`/ayuda/${ticket.id}`} className="break-words font-semibold underline-offset-4 hover:underline">
                      {ticket.subject}
                    </Link>
                    <p className="text-sm text-tinta-suave">{formatMoment(ticket.created_at)}</p>
                  </div>
                  <span className="text-sm">{statusLabels[ticket.status]}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

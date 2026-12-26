import type { Metadata } from "next";
import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState, PageHeader } from "@/components/ui";
import { formatMoment } from "@/features/soporte/labels";
import { setErrorResolved } from "@/features/soporte/ticket-actions";
import { requireSupport } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Errores" };

export default async function ErrorsPage({ searchParams }: PageProps<"/soporte/errores">) {
  await requireSupport();
  const resolved = (await searchParams).estado === "resueltos";
  const supabase = await createClient();
  const query = supabase.from("app_errors").select("*").order("last_seen_at", { ascending: false }).limit(100);
  const { data: errors, error } = await (resolved ? query.not("resolved_at", "is", null) : query.is("resolved_at", null));
  if (error) throw error;

  return (
    <>
      <PageHeader title={resolved ? "Errores resueltos" : "Errores"}>
        <p>
          La app los anota sola, sin datos personales, y los borra a los 90 días. Si uno resuelto vuelve a ocurrir,
          reaparece aquí.
        </p>
        <Link href={resolved ? "/soporte/errores" : "/soporte/errores?estado=resueltos"} className="mt-3 inline-block underline underline-offset-4">
          {resolved ? "Ver los pendientes" : "Ver los resueltos"}
        </Link>
      </PageHeader>
      {errors.length === 0 ? (
        <EmptyState title={resolved ? "Ninguno resuelto todavía" : "Sin errores pendientes"}>
          Aquí se ven los 100 más recientes.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-hueso-hondo border-y border-hueso-hondo">
          {errors.map((item) => (
            <li key={item.fingerprint} className="flex flex-wrap items-start justify-between gap-4 py-5">
              <div className="min-w-0 flex-1 basis-80">
                <p className="break-words font-mono text-sm">{item.message}</p>
                <p className="mt-2 break-words text-sm text-tinta-suave">
                  {item.occurrences === 1 ? "1 vez" : `${item.occurrences} veces`} en {item.route || "la app"}. Última:{" "}
                  {formatMoment(item.last_seen_at)}.{item.digest && ` Código ${item.digest}.`}
                </p>
              </div>
              <form action={setErrorResolved}>
                <input type="hidden" name="fingerprint" value={item.fingerprint} />
                <input type="hidden" name="resolved" value={String(!resolved)} />
                <SubmitButton variant="linea" pending="Guardando…">
                  {resolved ? "Volver a pendientes" : "Marcar como resuelto"}
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

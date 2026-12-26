import type { Metadata } from "next";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mis cursos" };

export default async function StudentPage() {
  const user = await requireRole(["client", "admin"], "/alumna");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("access_grants")
    .select("id, starts_at, expires_at, courses(title), levels(title), modules(title)")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .order("created_at");
  if (error) throw error;

  const now = new Date();
  const active = data.filter(
    (g) => new Date(g.starts_at) <= now && (!g.expires_at || new Date(g.expires_at) > now),
  );
  const firstName = user.fullName.split(" ")[0];

  return (
    <>
      <PageHeader title={firstName ? `Hola, ${firstName}` : "Mis cursos"} />
      {active.length === 0 ? (
        <EmptyState
          title="Todavía no tienes clases abiertas"
          action={<ButtonLink href="/cursos">Ver cursos</ButtonLink>}
        >
          Cuando pagues un curso, un nivel o un módulo, sus clases aparecerán aquí.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-hueso-hondo border-y border-hueso-hondo">
          {active.map((grant) => (
            <li key={grant.id} className="py-5">
              <h2 className="text-titular-s">
                {grant.courses?.title ?? grant.levels?.title ?? grant.modules?.title ?? "Contenido en revisión"}
              </h2>
              {grant.expires_at && (
                <p className="text-tinta-suave">
                  Al día hasta el{" "}
                  {new Date(grant.expires_at).toLocaleDateString("es-ES", { dateStyle: "long", timeZone: "Europe/Madrid" })}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Administración" };

export default async function AdminPage() {
  await requireRole(["admin"], "/admin");
  const supabase = await createClient();
  const count = { count: "exact", head: true } as const;
  const results = await Promise.all([
    supabase.from("practice_submissions").select("*", count).eq("status", "submitted"),
    supabase.from("orders").select("*", count).eq("status", "paid"),
    supabase.from("profiles").select("*", count).eq("role", "client"),
    supabase.from("courses").select("*", count).eq("published", true),
  ]);
  const labels = ["Prácticas por valorar", "Pedidos por preparar", "Clientes registrados", "Cursos publicados"];
  return (
    <>
      <PageHeader title="Administración" />
      <dl className="max-w-xl divide-y divide-hueso-hondo border-y border-hueso-hondo">
        {results.map(({ count: total, error }, i) => {
          if (error) throw error;
          return (
            <div key={labels[i]} className="flex items-baseline justify-between py-4">
              <dt>{labels[i]}</dt>
              <dd className="font-titular text-titular-s">{total}</dd>
            </div>
          );
        })}
      </dl>
    </>
  );
}

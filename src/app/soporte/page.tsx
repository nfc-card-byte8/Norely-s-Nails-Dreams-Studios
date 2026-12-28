import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { formatMoment } from "@/features/soporte/labels";
import { checkServices, checkSettings, type Check } from "@/features/soporte/status";
import { UnlockForm } from "@/features/soporte/unlock-form";
import { isSupportUnlocked, requireRole } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Soporte técnico" };

function CheckList({ title, checks }: { title: string; checks: Check[] }) {
  return (
    <section>
      <h2 className="text-titular-s">{title}</h2>
      <ul className="mt-4 divide-y divide-hueso-hondo border-y border-hueso-hondo">
        {checks.map(({ name, ok, detail }) => (
          <li key={name} className="flex items-baseline justify-between gap-4 py-3">
            <span className="flex items-baseline gap-3">
              <span aria-hidden className={`size-2.5 rounded-full ${ok ? "bg-oro" : "border-2 border-lacre"}`} />
              {name}
            </span>
            <span className={`text-right text-sm ${ok ? "text-tinta-suave" : "font-semibold text-lacre"}`}>{detail}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function SupportPage() {
  await requireRole(["support", "admin"], "/soporte");
  if (!(await isSupportUnlocked())) {
    return (
      <>
        <PageHeader title="Soporte técnico">
          <p>Escribe la clave para abrir esta sección. Se cierra sola a las 8 horas.</p>
        </PageHeader>
        <UnlockForm />
      </>
    );
  }

  const supabase = await createClient();
  const count = { count: "exact", head: true } as const;
  const [services, open, urgent, errors, lastEvent] = await Promise.all([
    checkServices(),
    supabase.from("support_tickets").select("*", count).neq("status", "resolved"),
    supabase.from("support_tickets").select("*", count).neq("status", "resolved").eq("priority", "high"),
    supabase.from("app_errors").select("*", count).is("resolved_at", null),
    // Sin permisos para nadie en la tabla: la clave ya está comprobada arriba.
    createAdminClient().from("stripe_events").select("received_at").order("received_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const settings = checkSettings();
  const failing = services.filter(({ ok }) => !ok).length;
  const figure = ({ count: total, error }: { count: number | null; error: unknown }) => (error ? "Sin datos" : total);
  const figures = [
    { label: "Incidencias sin resolver", href: "/soporte/incidencias", value: figure(open) },
    { label: "De prioridad alta", href: "/soporte/incidencias?prioridad=high", value: figure(urgent) },
    { label: "Errores sin resolver", href: "/soporte/errores", value: figure(errors) },
  ];

  return (
    <>
      <PageHeader title="Estado de la app">
        <p>
          {failing === 0
            ? "Todos los servicios responden."
            : failing === 1
              ? "Hay un servicio con problemas."
              : `Hay ${failing} servicios con problemas.`}
        </p>
      </PageHeader>
      <div className="grid gap-12 lg:grid-cols-2">
        <CheckList title="Servicios" checks={services} />
        <section>
          <h2 className="text-titular-s">Pendiente</h2>
          <ul className="mt-4 divide-y divide-hueso-hondo border-y border-hueso-hondo">
            {figures.map(({ label, href, value }) => (
              <li key={label}>
                <Link href={href} className="flex items-baseline justify-between gap-4 py-3 underline-offset-4 hover:underline">
                  <span>{label}</span>
                  <span className="font-semibold">{value}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <CheckList title="Configuración" checks={settings} />
        <section>
          <h2 className="text-titular-s">Actividad</h2>
          <dl className="mt-4 divide-y divide-hueso-hondo border-y border-hueso-hondo">
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt>Último aviso de Stripe</dt>
              <dd className="text-right text-sm text-tinta-suave">
                {lastEvent.error ? "Sin datos" : lastEvent.data ? formatMoment(lastEvent.data.received_at) : "Ninguno todavía"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt>Versión publicada</dt>
              <dd className="text-right text-sm text-tinta-suave">
                {process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "Local"}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
}

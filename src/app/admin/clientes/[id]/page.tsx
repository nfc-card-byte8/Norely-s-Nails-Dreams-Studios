import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Nail } from "@/components/nail";
import { PageHeader } from "@/components/ui";
import { CandidateList, CertificateList } from "@/features/admin/certificados/lists";
import { deleteClient, grantAccess, revokeAccess, saveClient, saveRole } from "@/features/admin/clientes/actions";
import { PAYMENTS, ROLES, SUBSCRIPTIONS } from "@/features/admin/clientes/labels";
import { STATUS } from "@/features/admin/entregas/labels";
import { ActionForm, ConfirmButton, SelectField, TextField } from "@/features/admin/form";
import { formatDate } from "@/features/admin/parse";
import { adminClient, must, uuidOr404 } from "@/features/admin/server";
import { Badge, LINK, ROWS, Section, Trail } from "@/features/admin/ui";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Ficha de cliente" };

type Grant = { starts_at: string; expires_at: string | null; revoked_at: string | null };

function grantState({ starts_at, expires_at, revoked_at }: Grant, now: string) {
  if (revoked_at) return { active: false, text: `Retirado el ${formatDate(revoked_at)}` };
  if (expires_at && new Date(expires_at) <= new Date(now)) return { active: false, text: `Venció el ${formatDate(expires_at)}` };
  return { active: true, text: `Desde el ${formatDate(starts_at)}, ${expires_at ? `hasta el ${formatDate(expires_at)}` : "sin fecha de fin"}` };
}

export default async function ClientPage({ params }: PageProps<"/admin/clientes/[id]">) {
  const { db, user } = await adminClient();
  const id = uuidOr404((await params).id);
  const client = must(await db.from("profiles").select("*").eq("id", id).maybeSingle());
  if (!client) notFound();

  const [grants, courses, progress, submissions, certificates, candidates, payments, subscriptions] = await Promise.all([
    db.from("access_grants").select("*, courses(title), levels(title, courses(title)), modules(title, levels(title, courses(title)))")
      .eq("user_id", id).order("created_at", { ascending: false }).then(must),
    db.from("courses").select("id, title, levels(id, title, published, modules(id, title, published, lessons(id, published)))")
      .order("position").order("position", { referencedTable: "levels" }).order("position", { referencedTable: "levels.modules" }).then(must),
    db.from("lesson_progress").select("lesson_id").eq("user_id", id).then(must),
    db.from("practice_submissions").select("id, status, score, created_at, practices(title)").eq("user_id", id)
      .order("created_at", { ascending: false }).then(must),
    db.from("certificates").select("*").eq("user_id", id).order("issued_at", { ascending: false }).then(must),
    db.rpc("certificate_candidates", { p_user: id }).then(must),
    db.from("payments").select("id, description, amount_cents, currency, status, created_at").eq("user_id", id)
      .order("created_at", { ascending: false }).then(must),
    db.from("subscriptions").select("id, description, amount_cents, currency, status, cancel_at, current_period_end").eq("user_id", id)
      .neq("status", "pending").order("created_at", { ascending: false }).then(must),
  ]);

  const now = new Date().toISOString();
  const done = new Set(progress.map((p) => p.lesson_id));
  const levels = courses.flatMap((c) => c.levels.map((l) => {
    const lessons = l.modules.filter((m) => m.published).flatMap((m) => m.lessons).filter((x) => x.published);
    return { id: l.id, title: `${c.title}: ${l.title}`, total: lessons.length, done: lessons.filter((x) => done.has(x.id)).length };
  })).filter((l) => l.done > 0);
  const name = client.full_name || client.email;

  return (
    <>
      <Trail items={[{ href: "/admin/clientes", label: "Clientes" }]} />
      <PageHeader title={name}><p>{ROLES[client.role]} desde el {formatDate(client.created_at)}</p></PageHeader>
      <div className="max-w-xl">
        <ActionForm action={saveClient.bind(null, id)} submit="Guardar datos">
          <TextField label="Nombre y apellidos" name="full_name" autoComplete="off" defaultValue={client.full_name} hint="Así aparecerá en sus certificados." />
          <TextField label="Correo" name="email" type="email" autoComplete="off" defaultValue={client.email} hint="Es el que usa para entrar." />
          <TextField label="Teléfono (opcional)" name="phone" type="tel" autoComplete="off" defaultValue={client.phone} />
        </ActionForm>
      </div>

      <Section title="Acceso a cursos" intro="Los pagos con tarjeta abren el acceso solos. Aquí puedes darlo a mano, por ejemplo si ha pagado en efectivo.">
        {grants.length === 0 ? <p>No tiene acceso a ningún curso.</p> : (
          <ul className={ROWS}>
            {grants.map((g) => {
              const label = g.courses ? `${g.courses.title} (curso completo)`
                : g.levels ? `${g.levels.courses.title}: ${g.levels.title}`
                : g.modules ? `${g.modules.levels.courses.title}: ${g.modules.levels.title}, ${g.modules.title}` : "";
              const state = grantState(g, now);
              return (
                <li key={g.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <div className="min-w-52 flex-1">
                    <p className="font-semibold">{label}</p>
                    <p className="text-sm text-tinta-suave">{state.text}. {g.subscription_id ? "Cuota mensual" : g.payment_id ? "Pagado en la web" : "Dado a mano"}.</p>
                  </div>
                  {state.active ? (
                    <>
                      <Badge tone="oro">Vigente</Badge>
                      <ConfirmButton action={revokeAccess.bind(null, g.id)} trigger="Retirar" triggerLabel={`Retirar acceso a ${label}`} title="¿Retirar el acceso?" confirm="Retirar acceso">
                        <p>{name} dejará de ver {label} en cuanto lo retires.</p>
                        {g.subscription_id && <p>Cancela también su cuota en Stripe. Si no, le seguirá cobrando y el próximo pago volverá a abrir el acceso.</p>}
                        {g.payment_id && <p>No devuelve el dinero. Las devoluciones se hacen desde Stripe y retiran el acceso solas.</p>}
                      </ConfirmButton>
                    </>
                  ) : <Badge>Sin efecto</Badge>}
                </li>
              );
            })}
          </ul>
        )}
        <ActionForm action={grantAccess.bind(null, id)} submit="Dar acceso" variant="linea" className="mt-8 max-w-xl space-y-5">
          <SelectField label="Dar acceso a" name="target">
            <option value="">Elige curso, nivel o módulo</option>
            {courses.map((c) => (
              <optgroup key={c.id} label={c.title}>
                <option value={`course:${c.id}`}>{c.title} (curso completo)</option>
                {c.levels.flatMap((l) => [
                  <option key={l.id} value={`level:${l.id}`}>{l.title} (nivel)</option>,
                  ...l.modules.map((m) => <option key={m.id} value={`module:${m.id}`}>{l.title}, {m.title} (módulo)</option>),
                ])}
              </optgroup>
            ))}
          </SelectField>
          <TextField label="Hasta (opcional)" name="until" type="date" hint="Ese día todavía podrá entrar. Vacío, no caduca." />
        </ActionForm>
      </Section>

      {levels.length > 0 && (
        <Section title="Avance">
          <ul className="flex flex-wrap gap-x-10 gap-y-6">
            {levels.map((l) => (
              <li key={l.id} className="flex items-center gap-4">
                <Nail value={(l.done / l.total) * 100} className="h-20" />
                <div>
                  <p className="font-semibold">{l.title}</p>
                  <p className="text-tinta-suave">{l.done} de {l.total} clases</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {submissions.length > 0 && (
        <Section title="Prácticas entregadas">
          <ul className={ROWS}>
            {submissions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 py-3">
                <div className="min-w-52 flex-1">
                  <Link href={`/admin/entregas/${s.id}`} className={LINK}>{s.practices.title}</Link>
                  <p className="text-sm text-tinta-suave">{formatDate(s.created_at)}{s.score !== null && `. Nota: ${s.score} de 100`}</p>
                </div>
                <Badge tone={STATUS[s.status].tone}>{STATUS[s.status].label}</Badge>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {candidates.length + certificates.length > 0 && (
        <Section title="Certificados">
          <CandidateList candidates={candidates} />
          <CertificateList certificates={certificates} />
        </Section>
      )}

      {subscriptions.length > 0 && (
        <Section title="Cuotas mensuales" intro="Las bajas y las devoluciones se hacen desde Stripe.">
          <ul className={ROWS}>
            {subscriptions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 py-3">
                <div className="min-w-52 flex-1">
                  <p className="font-semibold">{s.description}</p>
                  {s.status !== "cancelled" && (s.cancel_at ?? s.current_period_end) && (
                    <p className="text-sm text-tinta-suave">
                      {s.cancel_at ? `Dada de baja, termina el ${formatDate(s.cancel_at)}` : `Próximo cobro: ${formatDate(s.current_period_end!)}`}
                    </p>
                  )}
                </div>
                <span>{formatPrice(s.amount_cents, s.currency)} al mes</span>
                <Badge tone={s.status === "active" ? "oro" : s.status === "past_due" ? "lacre" : "suave"}>{SUBSCRIPTIONS[s.status]}</Badge>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {payments.length > 0 && (
        <Section title="Pagos">
          <ul className={ROWS}>
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 py-3">
                <div className="min-w-52 flex-1">
                  <p className="font-semibold">{p.description}</p>
                  <p className="text-sm text-tinta-suave">{formatDate(p.created_at)}</p>
                </div>
                <span>{formatPrice(p.amount_cents, p.currency)}</span>
                <Badge tone={p.status === "paid" ? "oro" : "suave"}>{PAYMENTS[p.status]}</Badge>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {id !== user.id && (
        <Section title="Tipo de cuenta">
          <ActionForm action={saveRole.bind(null, id)} submit="Guardar tipo de cuenta" variant="linea" className="max-w-xl space-y-5">
            <SelectField label="Esta cuenta es de" name="role" defaultValue={client.role} hint="Administración puede ver y cambiar todo, incluidas las cuentas.">
              {Object.entries(ROLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </SelectField>
          </ActionForm>
          {client.role !== "admin" && (
            <div className="mt-10 border-t border-hueso-hondo pt-5">
              <ConfirmButton action={deleteClient.bind(null, id)} trigger="Eliminar cuenta" title={`¿Eliminar la cuenta de ${name}?`} confirm="Eliminar cuenta" pending="Eliminando…">
                <p>No se puede deshacer. Se borran sus datos, su acceso, su avance y sus prácticas.</p>
                <p>Se conservan los pagos, los pedidos y los certificados emitidos. No cancela cobros en Stripe.</p>
              </ConfirmButton>
            </div>
          )}
        </Section>
      )}
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ButtonLink, PageHeader } from "@/components/ui";
import { CoursePayment } from "@/features/pagos/course-payment";
import { getTarget, hasAccess } from "@/features/pagos/target-data";
import { targetKinds } from "@/features/pagos/targets";
import { safeNext } from "@/lib/auth/redirect";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Pagar" };

const input = z.object({ kind: z.enum(targetKinds), id: z.uuid() });

/** Abre la ventana de pago desde un enlace: /pagar/level/<id>?volver=/alumna */
export default async function PayPage({ params, searchParams }: PageProps<"/pagar/[kind]/[id]">) {
  const parsed = input.safeParse(await params);
  if (!parsed.success) notFound();
  const { kind, id } = parsed.data;
  const returnTo = safeNext((await searchParams).volver) ?? "/alumna";

  const user = await requireUser(`/pagar/${kind}/${id}?volver=${encodeURIComponent(returnTo)}`);
  const target = await getTarget(kind, id);
  if (!target) notFound();
  const paid = await hasAccess(user.id, target);

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <PageHeader title={target.title}>{paid && "Ya lo tienes pagado."}</PageHeader>
      {paid ? (
        <ButtonLink href={returnTo}>Ir a las clases</ButtonLink>
      ) : (
        <CoursePayment
          options={[{ kind, id, title: target.title, priceCents: target.priceCents, currency: target.currency }]}
          returnTo={returnTo}
        />
      )}
    </div>
  );
}

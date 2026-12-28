import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { saveContent } from "@/features/admin/contenido/actions";
import { AddForm, DeleteSection, hiddenBy, ItemList, PriceFields, PublishedField } from "@/features/admin/contenido/parts";
import { ActionForm, TextArea, TextField } from "@/features/admin/form";
import { adminClient, must, uuidOr404 } from "@/features/admin/server";
import { Section, Trail } from "@/features/admin/ui";
import { formatPrices } from "@/lib/format";

export const metadata: Metadata = { title: "Editar nivel" };

export default async function LevelPage({ params }: PageProps<"/admin/cursos/nivel/[id]">) {
  const { db } = await adminClient();
  const id = uuidOr404((await params).id);
  const level = must(await db.from("levels").select(`*, courses(id, title, published),
      modules(id, title, published, price_cents, monthly_price_cents, currency), practices(id, title, published)`)
    .eq("id", id)
    .order("position", { referencedTable: "modules" }).order("created_at", { referencedTable: "modules" })
    .order("position", { referencedTable: "practices" }).order("created_at", { referencedTable: "practices" })
    .maybeSingle());
  if (!level) notFound();
  const course = level.courses;
  return (
    <>
      <Trail items={[{ href: "/admin/cursos", label: "Cursos" }, { href: `/admin/cursos/${course.id}`, label: course.title }]} />
      <PageHeader title={level.title} />
      <div className="max-w-2xl">
        <ActionForm action={saveContent.bind(null, "level", id)} submit="Guardar cambios">
          <TextField label="Título" name="title" defaultValue={level.title} />
          <TextArea label="Resumen" name="summary" rows={2} defaultValue={level.summary} />
          <PriceFields once={level.price_cents} monthly={level.monthly_price_cents} />
          <PublishedField kind="level" id={id} value={level.published} hiddenBy={hiddenBy(course)} />
        </ActionForm>
      </div>
      <Section title="Módulos">
        <ItemList kind="module" items={level.modules.map((m) => ({ ...m, detail: formatPrices(m.price_cents, m.monthly_price_cents, m.currency) }))} />
        <AddForm kind="module" parentId={id} label="Añadir módulo" />
      </Section>
      <Section title="Prácticas" intro="La alumna las entrega cuando completa todas las clases del nivel. El certificado necesita todas las prácticas publicadas aprobadas.">
        <ItemList kind="practice" items={level.practices} />
        <AddForm kind="practice" parentId={id} label="Añadir práctica" />
      </Section>
      <DeleteSection kind="level" id={id} title={level.title} parentPath={`/admin/cursos/${course.id}`} />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { saveContent } from "@/features/admin/contenido/actions";
import { AddForm, DeleteSection, ImageEditor, ItemList, PriceFields, PublishedField } from "@/features/admin/contenido/parts";
import { ActionForm, TextArea, TextField } from "@/features/admin/form";
import { adminClient, must, uuidOr404 } from "@/features/admin/server";
import { Section, Trail } from "@/features/admin/ui";
import { formatPrices } from "@/lib/format";

export const metadata: Metadata = { title: "Editar curso" };

export default async function CoursePage({ params }: PageProps<"/admin/cursos/[id]">) {
  const { db } = await adminClient();
  const id = uuidOr404((await params).id);
  const course = must(await db.from("courses").select("*, levels(id, title, published, price_cents, monthly_price_cents, currency, position, created_at)")
    .eq("id", id).order("position", { referencedTable: "levels" }).order("created_at", { referencedTable: "levels" }).maybeSingle());
  if (!course) notFound();
  return (
    <>
      <Trail items={[{ href: "/admin/cursos", label: "Cursos" }]} />
      <PageHeader title={course.title}><p>Dirección en la web: /cursos/{course.slug}</p></PageHeader>
      <div className="max-w-2xl">
        <ActionForm action={saveContent.bind(null, "course", id)} submit="Guardar cambios">
          <TextField label="Título" name="title" defaultValue={course.title} />
          <TextArea label="Resumen" name="summary" rows={2} defaultValue={course.summary} hint="Una o dos frases para la lista de cursos." />
          <TextArea label="Descripción" name="description" rows={7} defaultValue={course.description} />
          <PriceFields once={course.price_cents} monthly={course.monthly_price_cents} />
          <PublishedField kind="course" id={id} value={course.published} />
        </ActionForm>
      </div>
      <Section title="Niveles">
        <ItemList kind="level" items={course.levels.map((l) => ({ ...l, detail: formatPrices(l.price_cents, l.monthly_price_cents, l.currency) }))} />
        <AddForm kind="level" parentId={id} label="Añadir nivel" />
      </Section>
      <Section title="Portada">
        <div className="max-w-2xl"><ImageEditor target="cover" id={id} path={course.cover_path} title={course.title} /></div>
      </Section>
      <DeleteSection kind="course" id={id} title={course.title} parentPath="/admin/cursos" />
    </>
  );
}

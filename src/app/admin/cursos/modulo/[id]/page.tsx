import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { saveContent } from "@/features/admin/contenido/actions";
import { AddForm, DeleteSection, hiddenBy, ItemList, PriceFields, PublishedField } from "@/features/admin/contenido/parts";
import { ActionForm, TextArea, TextField } from "@/features/admin/form";
import { adminClient, must, uuidOr404 } from "@/features/admin/server";
import { Section, Trail } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Editar módulo" };

export default async function ModulePage({ params }: PageProps<"/admin/cursos/modulo/[id]">) {
  const { db } = await adminClient();
  const id = uuidOr404((await params).id);
  const mod = must(await db.from("modules").select(`*, levels(id, title, published, courses(id, title, published)),
      lessons(id, title, published, lesson_videos(count), lesson_guides(count))`)
    .eq("id", id).order("position", { referencedTable: "lessons" }).order("created_at", { referencedTable: "lessons" })
    .maybeSingle());
  if (!mod) notFound();
  const level = mod.levels;
  const course = level.courses;
  return (
    <>
      <Trail items={[
        { href: "/admin/cursos", label: "Cursos" },
        { href: `/admin/cursos/${course.id}`, label: course.title },
        { href: `/admin/cursos/nivel/${level.id}`, label: level.title },
      ]} />
      <PageHeader title={mod.title} />
      <div className="max-w-2xl">
        <ActionForm action={saveContent.bind(null, "module", id)} submit="Guardar cambios">
          <TextField label="Título" name="title" defaultValue={mod.title} />
          <TextArea label="Resumen" name="summary" rows={2} defaultValue={mod.summary} />
          <PriceFields once={mod.price_cents} monthly={mod.monthly_price_cents} />
          <PublishedField kind="module" id={id} value={mod.published} hiddenBy={hiddenBy(course, level)} />
        </ActionForm>
      </div>
      <Section title="Clases">
        <ItemList kind="lesson" items={mod.lessons.map((l) => ({ ...l, detail: `Vídeos: ${l.lesson_videos[0].count}. Guías: ${l.lesson_guides[0].count}.` }))} />
        <AddForm kind="lesson" parentId={id} label="Añadir clase" />
      </Section>
      <DeleteSection kind="module" id={id} title={mod.title} parentPath={`/admin/cursos/nivel/${level.id}`} />
    </>
  );
}

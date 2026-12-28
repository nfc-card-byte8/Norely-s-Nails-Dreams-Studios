import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { saveContent } from "@/features/admin/contenido/actions";
import { DeleteSection, hiddenBy, PublishedField } from "@/features/admin/contenido/parts";
import { ActionForm, TextArea, TextField } from "@/features/admin/form";
import { adminClient, must, uuidOr404 } from "@/features/admin/server";
import { Trail } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Editar práctica" };

export default async function PracticePage({ params }: PageProps<"/admin/cursos/practica/[id]">) {
  const { db } = await adminClient();
  const id = uuidOr404((await params).id);
  const practice = must(await db.from("practices").select("*, levels(id, title, published, courses(id, title, published))").eq("id", id).maybeSingle());
  if (!practice) notFound();
  const level = practice.levels;
  const course = level.courses;
  return (
    <>
      <Trail items={[
        { href: "/admin/cursos", label: "Cursos" },
        { href: `/admin/cursos/${course.id}`, label: course.title },
        { href: `/admin/cursos/nivel/${level.id}`, label: level.title },
      ]} />
      <PageHeader title={practice.title} />
      <div className="max-w-2xl">
        <ActionForm action={saveContent.bind(null, "practice", id)} submit="Guardar cambios">
          <TextField label="Título" name="title" defaultValue={practice.title} />
          <TextArea label="Instrucciones" name="instructions" rows={8} defaultValue={practice.instructions} hint="Qué tiene que hacer y qué fotos o vídeos tiene que enviar." />
          <PublishedField kind="practice" id={id} value={practice.published} hiddenBy={hiddenBy(course, level)} />
        </ActionForm>
      </div>
      <DeleteSection kind="practice" id={id} title={practice.title} parentPath={`/admin/cursos/nivel/${level.id}`} />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { addVideoLink, saveContent } from "@/features/admin/contenido/actions";
import { DeleteItem, DeleteSection, hiddenBy, ItemList, PublishedField } from "@/features/admin/contenido/parts";
import { UploadForm } from "@/features/admin/contenido/upload-form";
import { ActionForm, TextArea, TextField } from "@/features/admin/form";
import { adminClient, must, uuidOr404 } from "@/features/admin/server";
import { signedUrls } from "@/features/admin/signed-urls";
import { LINK, Section, Trail } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Editar clase" };

export default async function LessonPage({ params }: PageProps<"/admin/cursos/clase/[id]">) {
  const { db } = await adminClient();
  const id = uuidOr404((await params).id);
  const lesson = must(await db.from("lessons").select(`*, lesson_contents(body),
      modules(id, title, published, levels(id, title, published, courses(id, title, published))),
      lesson_videos(id, title, source, storage_path, external_url), lesson_guides(id, title, storage_path)`)
    .eq("id", id)
    .order("position", { referencedTable: "lesson_videos" }).order("created_at", { referencedTable: "lesson_videos" })
    .order("position", { referencedTable: "lesson_guides" }).order("created_at", { referencedTable: "lesson_guides" })
    .maybeSingle());
  if (!lesson) notFound();
  const [videos, guides] = await Promise.all([
    signedUrls(db, "lesson-videos", lesson.lesson_videos.map((v) => v.storage_path)),
    signedUrls(db, "lesson-guides", lesson.lesson_guides.map((g) => g.storage_path)),
  ]);
  const mod = lesson.modules;
  const level = mod.levels;
  const course = level.courses;

  const row = (kind: "video" | "guide", item: { id: string; title: string }, href: string | undefined) => (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pl-1 sm:pl-[6.5rem]">
      {href ? <a href={href} target="_blank" rel="noreferrer" className={LINK}>Abrir</a> : <span className="text-lacre">Falta el archivo</span>}
      <details>
        <summary className={`${LINK} min-h-11 cursor-pointer content-center`}>Cambiar título</summary>
        <ActionForm action={saveContent.bind(null, kind, item.id)} submit="Guardar título" variant="linea" className="my-3 space-y-3">
          <TextField label="Título" name="title" defaultValue={item.title} />
        </ActionForm>
      </details>
      <DeleteItem kind={kind} item={item} />
    </div>
  );

  return (
    <>
      <Trail items={[
        { href: "/admin/cursos", label: "Cursos" },
        { href: `/admin/cursos/${course.id}`, label: course.title },
        { href: `/admin/cursos/nivel/${level.id}`, label: level.title },
        { href: `/admin/cursos/modulo/${mod.id}`, label: mod.title },
      ]} />
      <PageHeader title={lesson.title} />
      <div className="max-w-2xl">
        <ActionForm action={saveContent.bind(null, "lesson", id)} submit="Guardar cambios">
          <TextField label="Título" name="title" defaultValue={lesson.title} />
          <TextArea label="Resumen" name="summary" rows={2} defaultValue={lesson.summary} hint="Se ve en el temario público, también sin haber pagado." />
          <TextArea label="Contenido de la clase" name="body" rows={10} defaultValue={lesson.lesson_contents?.body} hint="Solo lo ven las alumnas con acceso." />
          <PublishedField kind="lesson" id={id} value={lesson.published} hiddenBy={hiddenBy(course, level, mod)} />
        </ActionForm>
      </div>
      <Section title="Vídeos">
        <ItemList
          kind="video"
          linked={false}
          items={lesson.lesson_videos.map((v) => ({ id: v.id, title: v.title, detail: v.source === "external" ? v.external_url : "Archivo subido" }))}
        >
          {(item) => {
            const video = lesson.lesson_videos.find((v) => v.id === item.id)!;
            return row("video", item, video.external_url ?? videos.get(video.storage_path ?? ""));
          }}
        </ItemList>
        <div className="mt-8 grid gap-10 md:grid-cols-2">
          <UploadForm target="video" parentId={id} label="Subir un vídeo" submit="Subir vídeo" withTitle />
          <ActionForm action={addVideoLink.bind(null, id)} submit="Añadir enlace" variant="linea">
            <TextField label="Enlace a un vídeo" name="external_url" type="url" hint="De YouTube o Vimeo, mejor como «no listado»." />
            <TextField label="Título" name="title" />
          </ActionForm>
        </div>
      </Section>
      <Section title="Guías en PDF">
        <ItemList kind="guide" linked={false} items={lesson.lesson_guides.map((g) => ({ id: g.id, title: g.title }))}>
          {(item) => row("guide", item, guides.get(lesson.lesson_guides.find((g) => g.id === item.id)!.storage_path))}
        </ItemList>
        <div className="mt-8 max-w-xl">
          <UploadForm target="guide" parentId={id} label="Subir una guía" submit="Subir guía" withTitle />
        </div>
      </Section>
      <DeleteSection kind="lesson" id={id} title={lesson.title} parentPath={`/admin/cursos/modulo/${mod.id}`} />
    </>
  );
}

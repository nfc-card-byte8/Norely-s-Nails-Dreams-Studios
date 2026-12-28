"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { formValues, type FormState } from "../form-state";
import { checkbox, longText, price, summary, title } from "../parse";
import { adminClient, failed, isUuid } from "../server";
import { KINDS, type ContentKind } from "./kinds";
import { checkFile, isUploadTarget, ownsPath, UPLOADS, type UploadTarget } from "./uploads";

type Db = Awaited<ReturnType<typeof adminClient>>["db"];

const SAVED = "Cambios guardados.";
const GONE = { code: "P0002", message: "" };

function refresh() {
  // El contenido también se ve en la web pública y en el área de alumnas.
  revalidatePath("/", "layout");
}

/** Borra archivos que ya no usa nadie. Si falla solo queda espacio ocupado, así que no interrumpe. */
async function removeFiles(db: Db, files: { bucket: string; path: string }[]) {
  for (const bucket of new Set(files.map((f) => f.bucket))) {
    const paths = files.filter((f) => f.bucket === bucket).map((f) => f.path);
    for (let i = 0; i < paths.length; i += 500) {
      const { error } = await db.storage.from(bucket).remove(paths.slice(i, i + 500));
      if (error) console.error("Archivos sin borrar:", bucket, error);
    }
  }
}

export async function createContent(kind: ContentKind, parentId: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminClient();
  const values = formValues(form);
  const parsed = z.object({ title }).safeParse(values);
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };
  const { data, error } = await db.rpc("create_content", {
    p_kind: kind,
    p_title: parsed.data.title,
    ...(parentId && { p_parent: parentId }),
  });
  if (error) return failed(error, values);
  refresh();
  redirect(`${KINDS[kind].path}/${data}`);
}

const published = checkbox;
const SCHEMAS = {
  course: z.object({ title, summary, description: longText, price_cents: price, monthly_price_cents: price, published }),
  level: z.object({ title, summary, price_cents: price, monthly_price_cents: price, published }),
  module: z.object({ title, summary, price_cents: price, monthly_price_cents: price, published }),
  lesson: z.object({ title, summary, body: longText, published }),
  video: z.object({ title }),
  guide: z.object({ title }),
  practice: z.object({ title, instructions: longText, published }),
  product: z.object({
    name: title,
    description: longText,
    price_cents: price,
    stock: z.string().regex(/^\d{1,6}$/, "Escribe cuántas unidades hay, por ejemplo 12.").transform(Number),
    previous_stock: z.string().transform(Number),
    published,
  }),
};

export async function saveContent(kind: ContentKind, id: string, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminClient();
  const values = formValues(form);
  const parsed = z.discriminatedUnion("kind", [
    SCHEMAS.course.extend({ kind: z.literal("course") }),
    SCHEMAS.level.extend({ kind: z.literal("level") }),
    SCHEMAS.module.extend({ kind: z.literal("module") }),
    SCHEMAS.lesson.extend({ kind: z.literal("lesson") }),
    SCHEMAS.video.extend({ kind: z.literal("video") }),
    SCHEMAS.guide.extend({ kind: z.literal("guide") }),
    SCHEMAS.practice.extend({ kind: z.literal("practice") }),
    SCHEMAS.product.extend({ kind: z.literal("product") }),
  ]).safeParse({ ...values, kind });
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };

  const { data, error } = await update(db, id, parsed.data);
  if (error) return failed(error, values);
  if (data.length === 0) return failed(GONE, values);
  refresh();
  return { done: SAVED };
}

type Changes = { [K in keyof typeof SCHEMAS]: z.output<(typeof SCHEMAS)[K]> & { kind: K } }[keyof typeof SCHEMAS];

function columns<T extends { kind: ContentKind }>(changes: T): Omit<T, "kind"> {
  const row: Partial<T> = { ...changes };
  delete row.kind;
  return row as Omit<T, "kind">;
}

async function update(db: Db, id: string, changes: Changes) {
  switch (changes.kind) {
    case "course":
      return db.from("courses").update(columns(changes)).eq("id", id).select("id");
    case "level":
      return db.from("levels").update(columns(changes)).eq("id", id).select("id");
    case "module":
      return db.from("modules").update(columns(changes)).eq("id", id).select("id");
    case "lesson": {
      const { body, ...row } = columns(changes);
      const content = await db.from("lesson_contents").upsert({ lesson_id: id, body });
      if (content.error) return content;
      return db.from("lessons").update(row).eq("id", id).select("id");
    }
    case "video":
      return db.from("lesson_videos").update({ title: changes.title }).eq("id", id).select("id");
    case "guide":
      return db.from("lesson_guides").update({ title: changes.title }).eq("id", id).select("id");
    case "practice":
      return db.from("practices").update(columns(changes)).eq("id", id).select("id");
    case "product": {
      const { stock, previous_stock, ...row } = columns(changes);
      // Las compras descuentan unidades mientras se edita: solo se escriben si se han cambiado a mano.
      return db.from("products").update({ ...row, ...(stock !== previous_stock && { stock }) }).eq("id", id).select("id");
    }
  }
}

export async function moveContent(kind: ContentKind, id: string, step: -1 | 1) {
  const { db } = await adminClient();
  const { error } = await db.rpc("move_content", { p_kind: kind, p_id: id, p_step: step });
  if (error) throw error;
  refresh();
}

/** `parentPath` es la página a la que volver; null si ya se está en ella (vídeos y guías). */
export async function deleteContent(kind: ContentKind, id: string, parentPath: string | null): Promise<FormState> {
  const { db } = await adminClient();
  const { data, error } = await db.rpc("delete_content", { p_kind: kind, p_id: id });
  if (error) return failed(error);
  await removeFiles(db, data as { bucket: string; path: string }[]);
  refresh();
  if (parentPath?.startsWith("/admin/")) redirect(parentPath);
  return {};
}

/** Da permiso para subir un archivo directamente al depósito, sin pasar por este servidor. */
export async function prepareUpload(target: UploadTarget, parentId: string, name: string, bytes: number) {
  const { db } = await adminClient();
  if (!isUploadTarget(target) || !isUuid(parentId)) return { error: "No se ha podido preparar la subida." };
  const file = checkFile(target, String(name), Number(bytes));
  if (file.error !== undefined) return { error: file.error };
  const { bucket, folder } = UPLOADS[target];
  const path = `${folder}${parentId}/${crypto.randomUUID()}.${file.ext}`;
  const { data, error } = await db.storage.from(bucket).createSignedUploadUrl(path);
  if (error) {
    console.error("Subida:", error);
    return { error: "No se ha podido preparar la subida. Prueba otra vez en unos minutos." };
  }
  return { path, url: data.signedUrl, type: file.type };
}

/** Une un archivo ya subido a su clase, curso o artículo. */
export async function attachUpload(target: UploadTarget, parentId: string, path: string, name: string): Promise<FormState> {
  const { db } = await adminClient();
  if (!isUploadTarget(target) || !isUuid(parentId) || !ownsPath(target, parentId, String(path))) {
    return { error: "Ese archivo no corresponde a este elemento." };
  }
  const { bucket } = UPLOADS[target];
  const label = String(name).trim().slice(0, 160) || "Sin título";
  const { error, replaced } = await attach(db, target, parentId, path, label);
  if (error) {
    await removeFiles(db, [{ bucket, path }]);
    return failed(error);
  }
  if (replaced) await removeFiles(db, [{ bucket, path: replaced }]);
  refresh();
  return { done: "Archivo guardado." };
}

async function attach(db: Db, target: UploadTarget, parentId: string, path: string, label: string) {
  switch (target) {
    case "video":
      return addToLesson(db, "lesson_videos", (position) =>
        db.from("lesson_videos").insert({ lesson_id: parentId, title: label, storage_path: path, position }), parentId);
    case "guide":
      return addToLesson(db, "lesson_guides", (position) =>
        db.from("lesson_guides").insert({ lesson_id: parentId, title: label, storage_path: path, position }), parentId);
    case "cover": {
      const before = await db.from("courses").select("cover_path").eq("id", parentId).single();
      if (before.error) return { error: before.error };
      const { error } = await db.from("courses").update({ cover_path: path }).eq("id", parentId);
      return { error, replaced: before.data.cover_path };
    }
    case "photo": {
      const before = await db.from("products").select("image_path").eq("id", parentId).single();
      if (before.error) return { error: before.error };
      const { error } = await db.from("products").update({ image_path: path }).eq("id", parentId);
      return { error, replaced: before.data.image_path };
    }
  }
}

/** Inserta al final de la lista de la clase. */
async function addToLesson(
  db: Db,
  table: "lesson_videos" | "lesson_guides",
  insert: (position: number) => PromiseLike<{ error: { code?: string; message: string } | null }>,
  lessonId: string,
) {
  const last = await db.from(table).select("position").eq("lesson_id", lessonId).order("position", { ascending: false }).limit(1);
  if (last.error) return { error: last.error, replaced: null };
  const { error } = await insert((last.data[0]?.position ?? -1) + 1);
  return { error, replaced: null };
}

export async function addVideoLink(lessonId: string, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminClient();
  const values = formValues(form);
  const parsed = z
    .object({ title, external_url: z.url({ protocol: /^https$/, error: "Pega el enlace completo, que empiece por https://." }) })
    .safeParse(values);
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };
  const { error } = await addToLesson(db, "lesson_videos", (position) =>
    db.from("lesson_videos").insert({ lesson_id: lessonId, source: "external", position, ...parsed.data }), lessonId);
  if (error) return failed(error, values);
  refresh();
  return { done: "Vídeo añadido." };
}

/** Quita la portada de un curso o la foto de un artículo. */
export async function removeImage(target: "cover" | "photo", id: string): Promise<FormState> {
  const { db } = await adminClient();
  const before = target === "cover"
    ? await db.from("courses").select("path:cover_path").eq("id", id).single()
    : await db.from("products").select("path:image_path").eq("id", id).single();
  if (before.error) return failed(before.error);
  const { error } = target === "cover"
    ? await db.from("courses").update({ cover_path: null }).eq("id", id)
    : await db.from("products").update({ image_path: null }).eq("id", id);
  if (error) return failed(error);
  if (before.data.path) await removeFiles(db, [{ bucket: "public-media", path: before.data.path }]);
  refresh();
  return {};
}

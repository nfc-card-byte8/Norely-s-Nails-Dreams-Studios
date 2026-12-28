import Link from "next/link";
import { cache, type ReactNode } from "react";
import { requireSupabaseEnv } from "@/lib/env";
import { ActionForm, CheckField, ConfirmButton, TextField } from "../form";
import { adminClient, must } from "../server";
import { priceInput } from "../parse";
import { LINK, ROWS, Visibility } from "../ui";
import { createContent, deleteContent, moveContent, removeImage } from "./actions";
import { KINDS, type ContentKind } from "./kinds";
import { UploadForm } from "./upload-form";

export function PriceFields({ once, monthly }: { once: number | null; monthly: number | null }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField label="Precio en euros" name="price_cents" inputMode="decimal" defaultValue={priceInput(once)} hint="Se paga una sola vez. Con los dos vacíos se muestra «A consultar»." />
      <TextField label="Precio al mes en euros" name="monthly_price_cents" inputMode="decimal" defaultValue={priceInput(monthly)} hint="Cuota mensual. Cambiarlo no afecta a quien ya paga una." />
    </div>
  );
}

/** Lo que se pierde al eliminar u ocultar; una sola consulta por página. */
const getImpact = cache(async (kind: ContentKind, id: string) => {
  const { db } = await adminClient();
  return must(await db.rpc("content_impact", { p_kind: kind, p_id: id }))[0];
});

export async function PublishedField({ kind, id, value, hiddenBy }: { kind: ContentKind; id: string; value: boolean; hiddenBy?: string }) {
  const { outer_students } = await getImpact(kind, id);
  const affected = outer_students > 0 ? ` (ahora, ${count(outer_students, "alumna", "alumnas")})` : "";
  const hint: Partial<Record<ContentKind, string>> = {
    course: "Si lo desmarcas, deja de venderse. Quien ya lo ha comprado lo conserva.",
    level: `Si lo desmarcas, deja de venderse. Quien lo compró suelto lo conserva, pero deja de verlo quien compró el curso completo${affected}.`,
    module: `Si lo desmarcas, deja de venderse. Quien lo compró suelto lo conserva, pero deja de verlo quien compró el nivel o el curso${affected}.`,
    lesson: `Si la desmarcas, deja de verla todo el mundo, también quien ya ha pagado${affected}. No se borra nada.`,
    practice: `Si la desmarcas, deja de verla todo el mundo, también quien ya ha pagado${affected}. No se borra nada.`,
    product: "Si lo desmarcas, deja de verse en la tienda. No se borra nada.",
  };
  return (
    <CheckField
      label="Publicado"
      name="published"
      defaultChecked={value}
      hint={`${hiddenBy ? `Ahora no sale en la web aunque lo publiques, porque ${hiddenBy} está oculto. ` : ""}${hint[kind]}`}
    />
  );
}

/** El primer contenedor oculto, si lo hay: esconde todo lo que tiene dentro. */
export function hiddenBy(...parents: { title: string; published: boolean }[]) {
  const hidden = parents.find((p) => !p.published);
  return hidden && `«${hidden.title}»`;
}

const NEW: Partial<Record<ContentKind, string>> = {
  course: "Título del curso nuevo",
  level: "Título del nivel nuevo",
  module: "Título del módulo nuevo",
  lesson: "Título de la clase nueva",
  practice: "Título de la práctica nueva",
  product: "Nombre del artículo nuevo",
};

export function AddForm({ kind, parentId = null, label }: { kind: ContentKind; parentId?: string | null; label: string }) {
  return (
    <ActionForm action={createContent.bind(null, kind, parentId)} submit={label} pending="Creando…" variant="linea" className="mt-6 max-w-xl space-y-4">
      <TextField label={NEW[kind] ?? label} name="title" />
    </ActionForm>
  );
}

type Item = { id: string; title: string; published?: boolean; detail?: ReactNode };

/** Lista ordenable. Sin `linked`, el título no lleva a ninguna página. */
export function ItemList({ kind, items, linked = true, children }: { kind: ContentKind; items: Item[]; linked?: boolean; children?: (item: Item) => ReactNode }) {
  if (items.length === 0) return <p className="text-tinta-suave">Todavía no hay nada aquí.</p>;
  return (
    <ul className={ROWS}>
      {items.map((item, i) => (
        <li key={item.id} className="py-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <div className="flex">
              <Move kind={kind} item={item} step={-1} disabled={i === 0} />
              <Move kind={kind} item={item} step={1} disabled={i === items.length - 1} />
            </div>
            <div className="min-w-32 flex-1">
              {linked ? <Link href={`${KINDS[kind].path}/${item.id}`} className={LINK}>{item.title}</Link> : <span className="font-semibold">{item.title}</span>}
              {item.detail && <div className="text-sm text-tinta-suave">{item.detail}</div>}
            </div>
            {item.published !== undefined && <Visibility published={item.published} />}
          </div>
          {children?.(item)}
        </li>
      ))}
    </ul>
  );
}

function Move({ kind, item, step, disabled }: { kind: ContentKind; item: Item; step: -1 | 1; disabled: boolean }) {
  return (
    <form action={moveContent.bind(null, kind, item.id, step)}>
      <button disabled={disabled} aria-label={`${step < 0 ? "Subir" : "Bajar"} ${item.title}`} className="size-11 rounded-md hover:bg-oro/15 disabled:opacity-25">
        <svg viewBox="0 0 24 24" className={`mx-auto size-5 ${step > 0 ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 14l6-6 6 6" />
        </svg>
      </button>
    </form>
  );
}

function count(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Eliminar, avisando antes de lo que se pierde con ello. */
export async function DeleteSection({ kind, id, title, parentPath }: { kind: ContentKind; id: string; title: string; parentPath: string }) {
  const impact = await getImpact(kind, id);
  const container = kind === "course" || kind === "level" || kind === "module";
  return (
    <div className="mt-14 border-t border-hueso-hondo pt-5">
      <ConfirmButton
        action={deleteContent.bind(null, kind, id, parentPath)}
        trigger={`Eliminar ${KINDS[kind].label.toLowerCase()}`}
        title={`¿Eliminar «${title}»?`}
        confirm="Eliminar"
        pending="Eliminando…"
      >
        <p>No se puede deshacer.{container && ` Se elimina también todo lo que contiene: ${count(impact.lessons, "clase", "clases")} con sus vídeos y guías.`}</p>
        {impact.students > 0 && (
          <p className="font-semibold text-lacre">{count(impact.students, "alumna con acceso vigente lo perderá.", "alumnas con acceso vigente lo perderán.")}</p>
        )}
        {impact.submissions > 0 && (
          <p className="font-semibold text-lacre">Se borran {count(impact.submissions, "práctica entregada", "prácticas entregadas")}, con su valoración.</p>
        )}
        {impact.outer_students > 0 && (
          <p className="font-semibold text-lacre">{count(impact.outer_students, "alumna que ya ha pagado dejará de verlo.", "alumnas que ya han pagado dejarán de verlo.")}</p>
        )}
        <p>Si quieres poder recuperarlo, desmarca «Publicado» y guarda.</p>
      </ConfirmButton>
    </div>
  );
}

export function DeleteItem({ kind, item }: { kind: "video" | "guide"; item: { id: string; title: string } }) {
  return (
    <ConfirmButton action={deleteContent.bind(null, kind, item.id, null)} trigger="Eliminar" triggerLabel={`Eliminar ${item.title}`} title={`¿Eliminar «${item.title}»?`} confirm="Eliminar" pending="Eliminando…">
      <p>No se puede deshacer. Las alumnas dejarán de verlo.</p>
    </ConfirmButton>
  );
}

export function mediaUrl(path: string) {
  return `${requireSupabaseEnv().url}/storage/v1/object/public/public-media/${path}`;
}

/** Portada de un curso o foto de un artículo. */
export function ImageEditor({ target, id, path, title }: { target: "cover" | "photo"; id: string; path: string | null; title: string }) {
  return (
    <div className="grid gap-6 sm:grid-cols-[14rem_1fr]">
      {path ? (
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element -- vista previa del archivo tal como se subió */}
          <img src={mediaUrl(path)} alt={`Imagen de ${title}`} className="aspect-[4/3] w-full rounded-md bg-hueso-hondo object-cover" />
          <ConfirmButton action={removeImage.bind(null, target, id)} trigger="Quitar imagen" title="¿Quitar la imagen?" confirm="Quitar">
            <p>Se borra el archivo. Puedes subir otra después.</p>
          </ConfirmButton>
        </div>
      ) : (
        <p className="flex aspect-[4/3] items-center justify-center rounded-md border border-dashed border-campo text-tinta-suave">Sin imagen</p>
      )}
      <UploadForm target={target} parentId={id} label={path ? "Cambiar la imagen" : "Subir una imagen"} submit="Subir imagen" />
    </div>
  );
}

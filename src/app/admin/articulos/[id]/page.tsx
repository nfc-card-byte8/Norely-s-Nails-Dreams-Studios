import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { saveContent } from "@/features/admin/contenido/actions";
import { DeleteSection, ImageEditor, PublishedField } from "@/features/admin/contenido/parts";
import { ActionForm, TextArea, TextField } from "@/features/admin/form";
import { priceInput } from "@/features/admin/parse";
import { adminClient, must, uuidOr404 } from "@/features/admin/server";
import { Section, Trail } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Editar artículo" };

export default async function ProductPage({ params }: PageProps<"/admin/articulos/[id]">) {
  const { db } = await adminClient();
  const id = uuidOr404((await params).id);
  const product = must(await db.from("products").select("*").eq("id", id).maybeSingle());
  if (!product) notFound();
  return (
    <>
      <Trail items={[{ href: "/admin/articulos", label: "Artículos" }]} />
      <PageHeader title={product.name} />
      <div className="max-w-2xl">
        <ActionForm action={saveContent.bind(null, "product", id)} submit="Guardar cambios">
          <TextField label="Nombre" name="name" defaultValue={product.name} />
          <TextArea label="Descripción" name="description" rows={6} defaultValue={product.description} />
          <TextField label="Precio en euros" name="price_cents" inputMode="decimal" defaultValue={priceInput(product.price_cents)} hint="Déjalo vacío para mostrar «A consultar»." />
          <input type="hidden" name="previous_stock" value={product.stock} />
          <TextField label="Unidades disponibles" name="stock" inputMode="numeric" defaultValue={product.stock} hint="Las compras las descuentan solas." />
          <PublishedField kind="product" id={id} value={product.published} />
        </ActionForm>
      </div>
      <Section title="Foto">
        <div className="max-w-2xl"><ImageEditor target="photo" id={id} path={product.image_path} title={product.name} /></div>
      </Section>
      <DeleteSection kind="product" id={id} title={product.name} parentPath="/admin/articulos" />
    </>
  );
}

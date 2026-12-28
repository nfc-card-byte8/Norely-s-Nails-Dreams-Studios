import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AddForm, ItemList } from "@/features/admin/contenido/parts";
import { adminClient, must } from "@/features/admin/server";
import { SearchForm } from "@/features/admin/ui";
import { formatPrices } from "@/lib/format";

export const metadata: Metadata = { title: "Cursos" };

export default async function CoursesPage() {
  const { db } = await adminClient();
  const courses = must(await db.from("courses").select("id, title, published, price_cents, monthly_price_cents, currency, levels(count)").order("position").order("created_at"));
  return (
    <>
      <PageHeader title="Cursos">
        <p>Cada curso tiene niveles, cada nivel tiene módulos y prácticas, y cada módulo tiene clases.</p>
      </PageHeader>
      <SearchForm action="/admin/buscar" query="" label="Buscar cursos, clases, vídeos o guías" />
      <ItemList
        kind="course"
        items={courses.map((c) => ({
          ...c,
          detail: `${c.levels[0].count} ${c.levels[0].count === 1 ? "nivel" : "niveles"}. ${formatPrices(c.price_cents, c.monthly_price_cents, c.currency)}`,
        }))}
      />
      <AddForm kind="course" label="Añadir curso" />
    </>
  );
}

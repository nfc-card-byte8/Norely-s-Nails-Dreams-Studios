import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { STATUS } from "@/features/admin/entregas/labels";
import { formatDate } from "@/features/admin/parse";
import { adminClient, pageRange, param } from "@/features/admin/server";
import { Badge, LINK, Pager, ROWS, SearchForm } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Prácticas entregadas" };

const VIEWS: [string, string][] = [["", "Por valorar"], ["aprobadas", "Aprobadas"], ["no-aprobadas", "No aprobadas"], ["todas", "Todas"]];

export default async function SubmissionsPage({ searchParams }: PageProps<"/admin/entregas">) {
  const { db } = await adminClient();
  const params = await searchParams;
  const query = param(params, "q");
  const show = param(params, "ver");
  const { page, from, to } = pageRange(params);

  // Por valorar, la que más espera va primero; en el resto, la más reciente.
  const pending = !["aprobadas", "no-aprobadas", "todas"].includes(show);
  const request = db.rpc("search_submissions", { p_query: query }, { count: "exact" })
    .select("id, status, score, created_at, profiles!practice_submissions_user_id_fkey(full_name, email), practices(title, levels(title, courses(title)))")
    .order("created_at", { ascending: pending }).order("id").range(from, to);
  if (show !== "todas") request.eq("status", show === "aprobadas" ? "approved" : show === "no-aprobadas" ? "rejected" : "submitted");
  const { data, count, error } = await request;
  if (error && error.code !== "PGRST103") throw error;
  const submissions = data ?? [];

  return (
    <>
      <PageHeader title="Prácticas entregadas" />
      <SearchForm action="/admin/entregas" query={query} label="Buscar por alumna o práctica" filters={[{ name: "ver", label: "Ver", value: show, options: VIEWS }]} />
      {submissions.length === 0 ? <p>{pending && !query ? "No hay prácticas pendientes de valorar." : "Ninguna práctica coincide."}</p> : (
        <ul className={ROWS}>
          {submissions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <div className="min-w-52 flex-1">
                <Link href={`/admin/entregas/${s.id}`} className={LINK}>{s.profiles.full_name || s.profiles.email}: {s.practices.title}</Link>
                <p className="text-sm text-tinta-suave">{s.practices.levels.courses.title}, {s.practices.levels.title}. {formatDate(s.created_at)}</p>
              </div>
              {s.score !== null && <span>{s.score} de 100</span>}
              <Badge tone={STATUS[s.status].tone}>{STATUS[s.status].label}</Badge>
            </li>
          ))}
        </ul>
      )}
      <Pager path="/admin/entregas" params={{ q: query, ver: show }} page={page} total={count ?? 0} />
    </>
  );
}

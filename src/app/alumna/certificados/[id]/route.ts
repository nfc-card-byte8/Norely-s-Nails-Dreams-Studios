import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** Lleva a un enlace de un minuto para descargar el certificado propio. */
export async function GET(_: Request, { params }: RouteContext<"/alumna/certificados/[id]">) {
  const user = await requireRole(["client", "admin"], "/alumna/certificados");
  const { id } = await params;
  const missing = new Response("Ese certificado no está disponible.", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
  if (!z.uuid().safeParse(id).success) return missing;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("certificates")
    .select("code, storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .maybeSingle();
  if (error) throw error;
  if (!data?.storage_path) return missing;

  const signed = await supabase.storage
    .from("certificates")
    .createSignedUrl(data.storage_path, 60, { download: `certificado-${data.code}.pdf` });
  if (signed.error) return missing;
  return NextResponse.redirect(signed.data.signedUrl, { headers: { "Cache-Control": "no-store" } });
}

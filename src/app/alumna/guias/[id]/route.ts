import { z } from "zod";
import { protectPdf } from "@/features/alumna/protect-pdf";
import { requireRole } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function message(text: string, status: number) {
  return new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

/** Descarga de una guía, protegida contra cambios. La base de datos solo la entrega con el pago al día. */
export async function GET(_: Request, { params }: RouteContext<"/alumna/guias/[id]">) {
  await requireRole(["client", "admin"], "/alumna");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return message("Esa guía no existe.", 404);

  const supabase = await createClient();
  const guide = await supabase.from("lesson_guides").select("title, storage_path").eq("id", id).maybeSingle();
  if (guide.error) throw guide.error;
  if (!guide.data) return message("Esta guía no está disponible. Comprueba que tu pago está al día.", 404);

  // El original no se puede leer con la sesión de la alumna: lo lee el servidor, una vez comprobado el acceso.
  const file = await createAdminClient().storage.from("lesson-guides").download(guide.data.storage_path);
  if (file.error) return message("No se encuentra el archivo de esta guía. Avisa a la academia.", 404);

  let pdf;
  try {
    pdf = await protectPdf(new Uint8Array(await file.data.arrayBuffer()));
  } catch (error) {
    console.error("Guía que no se puede proteger", guide.data.storage_path, error);
    return message("Esta guía no se puede preparar para descargar. Avisa a la academia.", 500);
  }

  const name = encodeURIComponent(`${guide.data.title.replace(/[\\/:*?"<>|\s]+/g, " ")}.pdf`).replace(/['()*]/g, escape);
  // En flujo, porque Vercel limita a 4,5 MB las respuestas que se envían de una vez.
  return new Response(new Blob([pdf]).stream(), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="guia.pdf"; filename*=UTF-8''${name}`,
      "Cache-Control": "private, no-store",
    },
  });
}

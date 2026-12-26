import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/redirect";
import { supabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["email", "recovery", "email_change", "invite"];

/** Destino de los enlaces de los correos (supabase/templates). */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const token_hash = params.get("token_hash");
  const type = TYPES.find((t) => t === params.get("type"));

  if (supabaseEnv && token_hash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) redirect(safeNext(params.get("next")) ?? "/alumna");
  }
  redirect("/entrar?enlace=caducado");
}

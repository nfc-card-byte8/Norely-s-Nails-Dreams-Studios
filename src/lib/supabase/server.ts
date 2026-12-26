import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requireSupabaseEnv } from "@/lib/env";
import type { Database } from "./database.types";

/** Cliente con la sesión de quien visita: la base de datos aplica sus permisos. */
export async function createClient() {
  const { url, key } = requireSupabaseEnv();
  const store = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Un componente de servidor no puede escribir cookies; lo hace src/proxy.ts.
        }
      },
    },
  });
}

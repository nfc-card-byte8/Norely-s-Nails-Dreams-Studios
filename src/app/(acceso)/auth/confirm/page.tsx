import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/submit-button";
import { PageHeader } from "@/components/ui";
import { confirmLink } from "@/features/cuenta/actions";

export const metadata: Metadata = { title: "Continuar" };

const TEXT: Record<string, { title: string; button: string }> = {
  email: { title: "Activa tu cuenta", button: "Activar mi cuenta" },
  recovery: { title: "Cambia tu contraseña", button: "Continuar" },
  invite: { title: "Te damos la bienvenida", button: "Continuar" },
  email_change: { title: "Confirma tu correo nuevo", button: "Confirmar" },
};

/**
 * Destino de los enlaces de los correos (supabase/templates). El enlace se gasta al pulsar el
 * botón y no al abrir la página, porque algunos antivirus de correo abren los enlaces antes.
 */
export default async function ConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  const { token_hash, type, next } = await searchParams;
  const text = typeof type === "string" && Object.hasOwn(TEXT, type) ? TEXT[type] : undefined;
  if (typeof token_hash !== "string" || !token_hash || !text) redirect("/entrar?enlace=caducado");
  return (
    <>
      <PageHeader title={text.title}>
        <p>Pulsa el botón para seguir.</p>
      </PageHeader>
      <form action={confirmLink}>
        <input type="hidden" name="token_hash" value={token_hash} />
        <input type="hidden" name="type" value={type} />
        {typeof next === "string" && <input type="hidden" name="next" value={next} />}
        <SubmitButton pending="Un momento…" className="w-full">{text.button}</SubmitButton>
      </form>
    </>
  );
}

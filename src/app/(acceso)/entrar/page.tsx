import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Notice, PageHeader } from "@/components/ui";
import { SignInForm } from "@/features/cuenta/forms";
import { areaHome, safeNext } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Entrar" };

export default async function SignInPage({ searchParams }: PageProps<"/entrar">) {
  const params = await searchParams;
  const next = safeNext(params.next) ?? undefined;
  const user = await getCurrentUser();
  if (user) redirect(next ?? areaHome[user.role]);
  return (
    <>
      <PageHeader title="Entra en tu cuenta" />
      {params.enlace === "caducado" && (
        <div className="mb-6">
          <Notice tone="error">Ese enlace ya se ha usado o ha caducado. Si tu cuenta está activa, entra con tu contraseña.</Notice>
        </div>
      )}
      <SignInForm next={next} />
    </>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { SignUpForm } from "@/features/cuenta/forms";
import { areaHome } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function SignUpPage() {
  const user = await getCurrentUser();
  if (user) redirect(areaHome[user.role]);
  return (
    <>
      <PageHeader title="Crea tu cuenta">
        <p>La cuenta es gratuita. Las clases se abren al pagar tu curso, nivel o módulo.</p>
      </PageHeader>
      <SignUpForm />
    </>
  );
}

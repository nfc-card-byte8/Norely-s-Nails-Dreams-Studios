import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { NewPasswordForm } from "@/features/cuenta/forms";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Contraseña nueva" };

export default async function NewPasswordPage() {
  await requireUser("/nueva-clave");
  return (
    <>
      <PageHeader title="Crea una contraseña nueva" />
      <NewPasswordForm />
    </>
  );
}

import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { ResetRequestForm } from "@/features/cuenta/forms";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ResetPage() {
  return (
    <>
      <PageHeader title="Recupera tu contraseña">
        <p>Te enviaremos un enlace para crear una nueva.</p>
      </PageHeader>
      <ResetRequestForm />
    </>
  );
}

import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { contactDetails } from "@/features/publico/academy";
import { ContactForm } from "@/features/publico/contact-form";
import { listCourses } from "@/features/publico/courses";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Pregunta por los precios, los niveles o cualquier duda sobre la formación.",
};

export default async function ContactPage({ searchParams }: PageProps<"/contacto">) {
  const { curso } = await searchParams;
  const courses = await listCourses();
  return (
    <div className="mx-auto grid max-w-6xl gap-x-16 px-5 py-12 sm:py-16 md:grid-cols-[1fr_1.2fr]">
      <div>
        <PageHeader title="Pregúntanos">
          <p>Dinos qué quieres aprender y desde dónde partes. Te contamos precios y por qué nivel empezar.</p>
        </PageHeader>
        {contactDetails.length > 0 && (
          <dl className="mb-10 space-y-4">
            {contactDetails.map(({ label, value, href }) => (
              <div key={label}>
                <dt className="font-semibold">{label}</dt>
                <dd>{href ? <a href={href} className="text-oro-hondo underline underline-offset-4">{value}</a> : value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <ContactForm courses={courses} course={typeof curso === "string" ? curso : undefined} />
    </div>
  );
}

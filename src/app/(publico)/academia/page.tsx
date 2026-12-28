import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";
import { faqs } from "@/features/publico/academy";

export const metadata: Metadata = {
  title: "La academia",
  description: "Cómo se organiza la formación en manicura y pedicura: niveles, módulos, prácticas y certificado.",
};

const STRUCTURE = [
  { term: "Curso", text: "Reúne todo el recorrido de una especialidad." },
  { term: "Nivel", text: "Cada paso del recorrido, del inicial al profesional. Termina con prácticas que valora la academia." },
  { term: "Módulo", text: "Una técnica o un tema dentro del nivel." },
  { term: "Clase", text: "Lo que ves cada día: vídeos y guías en PDF." },
];

export default function AcademyPage() {
  return (
    <>
      <section className="bg-hueso-claro">
        <div className="mx-auto max-w-2xl px-5 py-16 text-center md:py-24">
          <h1 className="text-titular-l">La academia</h1>
          <p className="mt-6 text-lg text-tinta-suave">
            Norely&apos;s Nails Dreams Studios forma a profesionales del cuidado personal. Nuestro centro es la manicura
            y la pedicura, desde cero hasta nivel profesional.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
        <h2 className="text-titular-m">Cómo se organiza la formación</h2>
        <p className="mt-3 max-w-prose text-lg text-tinta-suave">
          Puedes apuntarte al curso entero, a un nivel o a un solo módulo. Las prácticas y el certificado piden el nivel
          completo.
        </p>
        {/* Cada pieza está dentro de la anterior, y el dibujo lo dice. */}
        <dl className="mt-10 max-w-3xl">
          {STRUCTURE.map(({ term, text }, i) => (
            <div key={term} className="border-l border-oro py-4 pl-5" style={{ marginLeft: `${i * 6}%` }}>
              <dt className="font-titular text-titular-s">{term}</dt>
              <dd className="mt-1 text-tinta-suave">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-hueso-claro">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:py-24 md:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="text-titular-m">Preguntas frecuentes</h2>
            <p className="mt-3 text-tinta-suave">¿No está la tuya?</p>
            <ButtonLink href="/contacto" className="mt-4">Preguntar</ButtonLink>
          </div>
          <div className="divide-y divide-hueso-hondo border-y border-hueso-hondo">
            {faqs.map(({ question, answer }) => (
              <details key={question} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {question}
                  <span aria-hidden className="text-2xl leading-none text-oro-hondo group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-prose pb-5 text-tinta-suave">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

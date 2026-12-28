import Image from "next/image";
import Link from "next/link";

const LINKS = [
  { href: "/academia", label: "Academia" },
  { href: "/cursos", label: "Cursos" },
  { href: "/tienda", label: "Tienda" },
  { href: "/contacto", label: "Contacto" },
  { href: "/ayuda", label: "Ayuda" },
  { href: "/soporte", label: "Soporte técnico" },
];

export function SiteFooter() {
  return (
    <footer className="sobre-negro mt-auto bg-negro text-hueso">
      <div className="mx-auto flex max-w-6xl flex-col items-center px-5 py-14 text-center">
        <Image
          src="/marca/sello.webp"
          alt="Sello de lacre con las iniciales de la academia"
          width={122}
          height={120}
          className="-rotate-6"
        />
        <Image
          src="/marca/rotulo.webp"
          alt="Norely's Nails Dreams Studios. Academia profesional, formación de élite"
          width={293}
          height={134}
          className="mt-8"
        />
        <nav aria-label="Pie de página" className="mt-8 flex flex-wrap justify-center gap-x-7">
          {LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="py-2 underline-offset-8 decoration-oro hover:underline">{label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

import Image from "next/image";
import Link from "next/link";

const LINKS = [
  { href: "/academia", label: "Academia" },
  { href: "/cursos", label: "Cursos" },
  { href: "/tienda", label: "Tienda" },
  { href: "/contacto", label: "Contacto" },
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
        <p className="mt-7 font-titular text-titular-s">Norely&apos;s Nails Dreams Studios</p>
        <p className="mt-1 text-hueso-hondo">Academia de formación en manicura y pedicura</p>
        <nav aria-label="Pie de página" className="mt-6 flex flex-wrap justify-center gap-x-7">
          {LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="py-2 underline-offset-8 decoration-oro hover:underline">{label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

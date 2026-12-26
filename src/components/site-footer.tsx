import Image from "next/image";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="sobre-negro mt-auto bg-negro text-hueso">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-5 py-12 sm:flex-row sm:justify-between">
        <div className="text-center sm:text-left">
          <p className="font-titular text-titular-s text-oro-claro">Norely&apos;s Nails Dreams Studios</p>
          <p className="mt-1">Academia de formación en manicura y pedicura</p>
          <nav aria-label="Pie de página" className="mt-5 flex flex-wrap justify-center gap-x-6 sm:justify-start">
            <Link href="/academia" className="py-2 underline-offset-8 hover:underline">Academia</Link>
            <Link href="/cursos" className="py-2 underline-offset-8 hover:underline">Cursos</Link>
            <Link href="/tienda" className="py-2 underline-offset-8 hover:underline">Tienda</Link>
            <Link href="/contacto" className="py-2 underline-offset-8 hover:underline">Contacto</Link>
            <Link href="/soporte" className="py-2 underline-offset-8 hover:underline">Soporte técnico</Link>
          </nav>
        </div>
        <Image
          src="/marca/sello.webp"
          alt="Sello de lacre con las iniciales de la academia"
          width={152}
          height={150}
          className="-rotate-6"
        />
      </div>
    </footer>
  );
}

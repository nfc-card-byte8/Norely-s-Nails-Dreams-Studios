import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/features/cuenta/actions";
import { areaHome } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

const LINK = "inline-flex min-h-11 items-center underline-offset-8 hover:underline decoration-oro";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="border-b border-hueso-hondo">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-negro focus:p-3 focus:text-hueso-claro">
        Saltar al contenido
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-5 py-2 md:grid md:grid-cols-[1fr_auto_1fr] md:py-3">
        <Link href="/" className="flex items-center gap-3 md:order-2">
          <Image src="/marca/emblema.webp" alt="" width={70} height={64} loading="eager" className="brightness-80" />
          <span className="font-titular text-2xl leading-none">
            Norely&apos;s
            <span className="mt-1 block font-sans text-xs text-tinta-suave">Nails Dreams Studios</span>
          </span>
        </Link>
        <nav aria-label="Tu cuenta" className="flex items-center gap-x-6 md:order-3 md:justify-end">
          {user ? (
            <>
              <Link href={areaHome[user.role]} className={LINK}>Mi área</Link>
              <form action={signOut}>
                <button className={LINK}>Salir</button>
              </form>
            </>
          ) : (
            <Link href="/entrar" className={LINK}>Entrar</Link>
          )}
        </nav>
        <nav aria-label="Principal" className="flex w-full items-center justify-between gap-x-3 sm:gap-x-6 md:order-1 md:w-auto md:justify-start">
          <Link href="/academia" className={LINK}>Academia</Link>
          <Link href="/cursos" className={LINK}>Cursos</Link>
          <Link href="/tienda" className={LINK}>Tienda</Link>
          <Link href="/contacto" className={LINK}>Contacto</Link>
        </nav>
      </div>
    </header>
  );
}

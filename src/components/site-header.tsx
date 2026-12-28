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
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3.5 px-5 pt-5 pb-2 sm:gap-x-8 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-x-6 lg:py-6">
        <Link href="/" className="mb-2 flex w-full items-center justify-center gap-4 sm:gap-6 lg:order-2 lg:mb-0 lg:w-auto">
          <Image src="/marca/emblema.webp" alt="" width={196} height={180} loading="eager" className="h-32 w-auto brightness-80 sm:h-45" />
          <span className="font-titular text-5xl leading-none sm:text-7xl">
            Norely&apos;s
            <span className="mt-2 block font-sans text-base text-tinta-suave sm:text-xl">Nails Dreams Studios</span>
          </span>
        </Link>
        <nav aria-label="Tu cuenta" className="order-last flex items-center gap-x-3.5 sm:gap-x-8 lg:justify-end lg:gap-x-6">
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
        <nav aria-label="Principal" className="flex items-center gap-x-3.5 sm:gap-x-8 lg:order-1 lg:gap-x-6">
          <Link href="/academia" className={LINK}>Academia</Link>
          <Link href="/cursos" className={LINK}>Cursos</Link>
          <Link href="/tienda" className={LINK}>Tienda</Link>
          <Link href="/contacto" className={LINK}>Contacto</Link>
        </nav>
      </div>
    </header>
  );
}

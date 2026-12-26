import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/features/cuenta/actions";
import { areaHome } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

const LINK = "inline-flex min-h-11 items-center px-1 hover:text-oro-claro hover:underline underline-offset-8";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="sobre-negro bg-negro text-hueso">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-oro focus:p-3 focus:text-negro">
        Saltar al contenido
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-1 px-5 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/marca/emblema.webp" alt="" width={48} height={48} loading="eager" />
          <span className="font-titular text-xl leading-none text-oro-claro">
            Norely&apos;s
            <span className="mt-1 block font-sans text-xs text-hueso">Nails Dreams Studios</span>
          </span>
        </Link>
        <nav aria-label="Principal" className="flex flex-wrap items-center gap-x-5">
          <Link href="/cursos" className={LINK}>Cursos</Link>
          <Link href="/tienda" className={LINK}>Tienda</Link>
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
      </div>
    </header>
  );
}

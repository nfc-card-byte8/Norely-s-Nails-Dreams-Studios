import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function AccessLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="contenido" className="mx-auto w-full max-w-md px-5 py-14 sm:py-20">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

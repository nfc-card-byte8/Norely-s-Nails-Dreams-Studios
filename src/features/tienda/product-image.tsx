import { Nail } from "@/components/nail";

/** La foto del artículo o, si aún no tiene, una uña esmaltada. */
export function ProductImage({ url, className = "" }: { url: string | null; className?: string }) {
  return (
    <div className={`flex aspect-square items-center justify-center overflow-hidden rounded-md bg-hueso-hondo ${className}`}>
      {url ? (
        // La sirve el depósito público de Supabase, que ya la guarda en caché.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <Nail value={100} className="h-1/2" />
      )}
    </div>
  );
}

import Image from "next/image";
import { Nail } from "@/components/nail";

/** La foto del artículo o, si aún no tiene, una uña esmaltada. */
export function ProductImage({ url, sizes }: { url: string | null; sizes: string }) {
  return (
    <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-md bg-hueso-claro">
      {url ? <Image src={url} alt="" fill sizes={sizes} className="object-cover" /> : <Nail value={100} className="h-1/2" />}
    </div>
  );
}

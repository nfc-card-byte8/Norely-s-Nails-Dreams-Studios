import type { Metadata, Viewport } from "next";
import { Albert_Sans, Bellefair } from "next/font/google";
import "./globals.css";

const bellefair = Bellefair({ weight: "400", subsets: ["latin"], variable: "--font-bellefair" });
const albert = Albert_Sans({ subsets: ["latin"], variable: "--font-albert" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: { siteName: "Norely's Nails Dreams Studios", locale: "es_ES", type: "website" },
  title: {
    default: "Norely's Nails Dreams Studios",
    template: "%s | Norely's Nails Dreams Studios",
  },
  description:
    "Academia de formación en manicura y pedicura, desde cero hasta nivel profesional, por niveles y módulos.",
};

export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${bellefair.variable} ${albert.variable}`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}

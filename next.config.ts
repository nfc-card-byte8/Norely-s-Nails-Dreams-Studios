import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  // Letras y sellos con los que se crea el PDF de los certificados.
  outputFileTracingIncludes: { "/admin/**": ["./src/features/admin/certificados/assets/*"] },
  images: {
    remotePatterns: supabaseUrl ? [new URL("/storage/v1/object/public/public-media/**", supabaseUrl)] : [],
    // Next.js no optimiza imágenes de direcciones locales. Solo hace falta con Supabase en local.
    dangerouslyAllowLocalIP: supabaseUrl?.startsWith("http://127.0.0.1:"),
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;

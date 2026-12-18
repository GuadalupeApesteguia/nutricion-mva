import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Política de contenido (CSP) en modo "solo reportar": el navegador avisa en la consola qué bloquearía,
// pero no bloquea nada. Cuando no queden avisos en un tiempo, se cambia la clave a
// "Content-Security-Policy" para que se aplique. Ver docs/security.md.
// 'unsafe-inline' hace falta hoy por los estilos y scripts que genera Next.js; más adelante se puede
// pasar a nonces. En desarrollo Next necesita además 'unsafe-eval'.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://www.gstatic.com`,
  "style-src 'self' 'unsafe-inline'",
  // Imágenes propias, las de Google (foto de perfil de "Mi espacio") y las que ya usa la web
  "img-src 'self' data: blob: https://lh3.googleusercontent.com https://images.unsplash.com https://ugc.production.linktr.ee https://dcx13p9dsx90t.cloudfront.net",
  "font-src 'self' data:",
  // Supabase (datos y acceso con Google); el visor 3D del plato lee su modelo con blob:
  "connect-src 'self' blob: data: https://*.supabase.co wss://*.supabase.co https://www.gstatic.com",
  // Captcha y mapa del consultorio
  "frame-src https://challenges.cloudflare.com https://www.google.com https://maps.google.com",
  "worker-src 'self' blob:",
  "media-src 'self' blob: data:",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com https://*.supabase.co",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy-Report-Only", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "**.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "ugc.production.linktr.ee",
      },
      {
        protocol: "https",
        hostname: "dcx13p9dsx90t.cloudfront.net",
      },
    ],
  },
};

export default nextConfig;

import type { NextConfig } from "next";

/**
 * Cabeceras de protección para todo el panel. La CSP solo impide que otro sitio lo muestre dentro
 * de un iframe: una política completa de scripts necesita nonces y va aparte.
 */
const CABECERAS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: () => Promise.resolve([{ source: "/:path*", headers: CABECERAS }]),
};

export default nextConfig;

import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const cloudinaryWidget = "https://upload-widget.cloudinary.com";

const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${cloudinaryWidget}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://res.cloudinary.com",
  "font-src 'self'",
  /**
   * `connect-src 'self'` в Firefox не покрывает WebSocket-схемы, поэтому
   * HMR (`/_next/hmr`) и STOMP (`/api/ws`) соединения блокировались.
   */
  "connect-src 'self' ws: wss:",
  "object-src 'none'",
  "base-uri 'self'",
  `frame-src 'self' ${cloudinaryWidget}`,
  "form-action 'self'",
  "frame-ancestors 'none'",
  // В dev по http этот директив может ломать локальные запросы — только для продакшена.
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
          ? `/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/**`
          : "/**",
      },
    ],
  },

  // Production WebSocket gateway: src/app/api/ws/route.ts.
  // Для self-hosted deployment вместо него можно использовать deploy/nginx.

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: cspHeader,
          },
        ],
      },
    ];
  },
};

export default nextConfig;

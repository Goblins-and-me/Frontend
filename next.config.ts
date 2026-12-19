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
   * HMR (`/ _next/hmr`) и STOMP (`/ws`) соединения блокировались.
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

  // WebSocket `/ws` проксирует nginx на том же домене (см. deploy/nginx/sweet-story.conf).
  // Next.js rewrites не поддерживают Upgrade: websocket, поэтому здесь их нет.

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

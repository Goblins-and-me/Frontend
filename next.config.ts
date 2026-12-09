import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL?.replace(/\/+$/, "");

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

  /**
   * STOMP-эндпоинт бэкенда проксируем через тот же origin, что и фронтенд.
   * Иначе браузер не отправит httpOnly-cookie `access_token`, потому что она
   * выставлена на домене Next.js, а не на домене Spring.
   */
  async rewrites() {
    if (!backendUrl) return [];

    return [
      { source: "/ws", destination: `${backendUrl}/ws` },
      { source: "/ws/:path*", destination: `${backendUrl}/ws/:path*` },
    ];
  },
};

export default nextConfig;

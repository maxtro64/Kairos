import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";
const cloudinaryConnect = process.env.CLOUDINARY_CLOUD_NAME
  ? ` https://api.cloudinary.com https://res.cloudinary.com https://*.cloudinary.com`
  : "";
const hstsHeader = isProduction
  ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
  : [];
const scriptSrc = isProduction
  ? "script-src 'self' 'unsafe-inline';"
  : "script-src 'self' 'unsafe-inline' 'unsafe-eval';";
const csp = [
  "default-src 'self'",
  scriptSrc,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://*.cloudinary.com https://lh3.googleusercontent.com",
  "font-src 'self' data:",
  `connect-src 'self' https://generativelanguage.googleapis.com https://api.deepseek.com https://openrouter.ai https://api.openrouter.ai https://dashscope.aliyuncs.com https://dashscope-intl.aliyuncs.com${cloudinaryConnect}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  serverExternalPackages: [
    "three",
    "@react-three/fiber",
    "@react-three/drei",
    "@react-pdf/renderer",
    "@rive-app/react-canvas",
    "nodemailer",
  ],
  webpack: (config) => {
    // Disable persistent filesystem cache to avoid ArrayBuffer OOM
    config.cache = false;
    return config;
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: csp },
          ...hstsHeader,
        ],
      },
    ];
  },
};

export default nextConfig;

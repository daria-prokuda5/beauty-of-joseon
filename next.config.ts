import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1", "192.168.1.129"],
};
export default nextConfig;

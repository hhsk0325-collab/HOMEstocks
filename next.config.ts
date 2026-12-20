import type { NextConfig } from "next";

// GitHub Pages で公開するため静的書き出し（サーバー不要）。
// データの保護は Supabase の RLS が行うので、クライアントのみの構成でも安全。
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
};

export default nextConfig;

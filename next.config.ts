import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  transpilePackages: [
    "kokoro-js",
    "@huggingface/transformers",
    "onnxruntime-web",
    "onnxruntime-common",
  ],
};

export default nextConfig;

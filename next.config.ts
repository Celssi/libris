import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["@google-cloud/storage", "firebase-admin"],
  transpilePackages: [
    "kokoro-js",
    "@huggingface/transformers",
    "onnxruntime-web",
    "onnxruntime-common",
  ],
};

export default nextConfig;

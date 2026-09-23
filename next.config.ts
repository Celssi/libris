import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  serverExternalPackages: ["unzipper"],
  transpilePackages: [
    "kokoro-js",
    "@huggingface/transformers",
    "onnxruntime-web",
    "onnxruntime-common",
  ],
};

export default nextConfig;

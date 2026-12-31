import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  async rewrites() {
    return {
      beforeFiles: [{ source: '/sw.js', destination: '/api/pwa-sw' }],
    };
  },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        source: '/offline.html',
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
      },
    ];
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  serverExternalPackages: ['unzipper', 'pdfjs-dist', '@napi-rs/canvas'],
  outputFileTracingIncludes: {
    '/api/library/scan': ['./node_modules/@napi-rs/canvas/**/*', './node_modules/@napi-rs/canvas-*/**/*'],
    '/api/library/upload': ['./node_modules/@napi-rs/canvas/**/*', './node_modules/@napi-rs/canvas-*/**/*'],
    '/api/library/book/[id]/cover': ['./node_modules/@napi-rs/canvas/**/*', './node_modules/@napi-rs/canvas-*/**/*'],
  },
  transpilePackages: ['kokoro-js', '@huggingface/transformers', 'onnxruntime-web', 'onnxruntime-common'],
};

export default nextConfig;

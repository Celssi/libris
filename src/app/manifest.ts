import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kirjasto — Local EPUB library",
    short_name: "Kirjasto",
    description: "A cozy local library and reader for your EPUB books.",
    start_url: "/",
    display: "standalone",
    display_override: ["standalone", "browser"],
    background_color: "#F9F8E6",
    theme_color: "#F9F8E6",
    orientation: "any",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

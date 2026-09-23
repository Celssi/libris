import type { MetadataRoute } from "next";
import { copy } from "@/lib/copy";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: copy.meta.manifestName,
    short_name: copy.brand.name,
    description: copy.meta.manifestDescription,
    start_url: "/",
    display: "standalone",
    display_override: ["standalone", "browser"],
    background_color: "#f4efe7",
    theme_color: "#f4efe7",
    orientation: "any",
    lang: "fi",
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

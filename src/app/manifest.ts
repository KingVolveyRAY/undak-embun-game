import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Undak Embun — Simulasi Pedesaan Nusantara",
    short_name: "Undak Embun",
    description:
      "Game simulasi bertani sawah berundak, penjelajahan kampung warga, Gua Tambang bertingkat, memancing pesisir, dan kehidupan pedesaan Nusantara.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#1C140F",
    theme_color: "#2C1F17",
    lang: "id",
    categories: ["games", "entertainment"],
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

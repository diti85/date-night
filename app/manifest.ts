import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Date Night",
    short_name: "Date Night",
    description: "Keep your favorite spots and let AI settle what to eat tonight.",
    start_url: "/",
    display: "standalone",
    background_color: "#45101d",
    theme_color: "#45101d",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}

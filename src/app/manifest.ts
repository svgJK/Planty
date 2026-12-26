import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Planty",
    short_name: "Planty",
    description: "Plant care reminders, identification and health help.",
    start_url: "/",
    display: "standalone",
    background_color: "#f0ede3",
    theme_color: "#1f5a3a",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gossip AI: Yapay zekâ ilişki koçu",
    short_name: "Gossip AI",
    description: "Mesajı yapıştır, Gossip AI ne demek istediğini ve ne yazman gerektiğini söylesin.",
    start_url: "/",
    display: "standalone",
    background_color: "#0A0A0A",
    theme_color: "#0A0A0A",
    icons: [
      { src: "/AppIcons/Assets.xcassets/AppIcon.appiconset/196.png", sizes: "196x196", type: "image/png" },
      { src: "/AppIcons/Assets.xcassets/AppIcon.appiconset/512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}

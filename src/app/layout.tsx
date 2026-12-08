import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { publicAsset } from "@/lib/assets";
import { ShopProvider } from "@/components/shop-provider";
import "@fontsource/prata/latin-400.css";
import "@fontsource/prata/cyrillic-400.css";
import "@fontsource/prata/cyrillic-ext-400.css";
import "@fontsource-variable/noto-sans";
import "@fontsource-variable/noto-sans-display";
import "@fontsource-variable/inter";
import "./tokens.css";
import "./globals.css";
import "./shop.css";
import "./motion.css";
import "./ingredients.css";
import "./responsive.css";
import "./polish.css";
import "./desktop.css";
import "./responsive-video.css";
import "./hero-desktop.css";
import "./hero-mobile.css";
import "./hero-carousel.css";

export const metadata: Metadata = {
  title: "Ginseng Essence Water — Beauty of Joseon",
  description: "Корейські традиції. Сучасний догляд. Ginseng Essence Water — легка есенція з женьшенем для щоденного зволоження.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const style = {
    "--paper-image": `url("${publicAsset("figma/4cc96.png")}")`,
  } as CSSProperties;
  return <html lang="uk"><body style={style}><ShopProvider>{children}</ShopProvider></body></html>;
}

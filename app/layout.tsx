import "@fontsource-variable/inter";
import "@fontsource-variable/roboto-condensed";
import "@fontsource-variable/roboto-condensed/wght-italic.css";

import type { Metadata } from "next";
import "./globals.css";

const siteUrl = new URL("https://local-lens-orcin-delta.vercel.app");
const title = "Local Lens | See What Breaks Before You Commit";
const description = "Stress-test commercial strategy. Understand downstream consequences. Make smarter global expansion decisions.";
const sharingImage = {
  url: new URL("/local-lens-social-v2.png", siteUrl),
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "Local Lens branding featuring Lenny, the commercial intelligence mascot.",
};

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: "Local Lens",
    type: "website",
    url: siteUrl,
    images: [sharingImage],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [sharingImage],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

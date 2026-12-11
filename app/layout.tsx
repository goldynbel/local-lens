import "@fontsource-variable/inter";
import "@fontsource-variable/roboto-condensed";
import "@fontsource-variable/roboto-condensed/wght-italic.css";

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Local Lens | Sports Market Intelligence",
  description: "See what breaks before you commit. Simulate international expansion risks across global sports markets.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

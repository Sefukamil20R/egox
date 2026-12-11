import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { getServerEnv } from "@/server/env";
import "./globals.css";

// Self-hosted at build time by next/font: no runtime requests to Google.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  axes: ["opsz"],
});

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  weight: ["400", "500"],
});

const DESCRIPTION =
  "An open record of environmental work in Ethiopia: every project on the map, every tree with its own QR-tagged record, every monitoring visit dated.";

/** Site-wide metadata; absolute URLs (link previews, canonical) come from APP_BASE_URL. */
export function generateMetadata(): Metadata {
  const base = getServerEnv().appBaseUrl?.origin;
  return {
    ...(base ? { metadataBase: new URL(base) } : {}),
    title: {
      default: "E-GOX · Ethiopia Green Opportunity Exchange",
      template: "%s · E-GOX",
    },
    description: DESCRIPTION,
    applicationName: "E-GOX",
    openGraph: {
      type: "website",
      siteName: "E-GOX",
      locale: "en",
      title: "E-GOX · Restoration you can follow",
      description: DESCRIPTION,
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: "#03201a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${geist.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

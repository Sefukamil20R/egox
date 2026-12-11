import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { getServerEnv } from "@/server/env";
import "./globals.css";

// Self-hosted at build time by next/font: no runtime requests to Google.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  style: ["normal", "italic"],
  axes: ["opsz", "SOFT"],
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
      title: "E-GOX · Environmental progress, made visible",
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
      // The entrance script sets --intro-delay and a class here before hydration.
      suppressHydrationWarning
      className={`${fraunces.variable} ${geist.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

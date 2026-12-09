import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "E-GOX · Ethiopia Green Opportunity Exchange",
  description:
    "Discover environmental initiatives across Ethiopia, explore projects and follow illustrative tree records.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

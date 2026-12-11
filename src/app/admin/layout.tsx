import type { Metadata } from "next";

/** Management pages are never indexed or cached by shared caches (see also next.config headers). */
export const metadata: Metadata = {
  title: { default: "Management", template: "%s · E-GOX Management" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return children;
}

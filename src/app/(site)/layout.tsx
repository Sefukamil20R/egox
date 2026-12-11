import { AssistantLauncher } from "@/components/assistant/assistant-launcher";
import { ViewTransition } from "react";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import { SiteChrome } from "@/components/layout/site-chrome";
import { BrandIntro } from "@/components/brand/brand-intro";

/** The public website: header, footer and the assistant launcher around every page. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <BrandIntro />
      <ScrollToTop />
      <SiteChrome>
        <ViewTransition default="page-fade">{children}</ViewTransition>
      </SiteChrome>
      <AssistantLauncher />
    </>
  );
}

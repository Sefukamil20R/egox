import { AssistantLauncher } from "@/components/assistant/assistant-launcher";
import { SiteChrome } from "@/components/layout/site-chrome";

/** The public website: header, footer and the assistant launcher around every page. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteChrome>{children}</SiteChrome>
      <AssistantLauncher />
    </>
  );
}

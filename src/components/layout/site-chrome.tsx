import type { ReactNode } from "react";
import { AtlasDefs } from "@/components/geo/atlas-defs";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Header, main landmark and footer of the public website. Also used by the root 404 page. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <AtlasDefs />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col focus:outline-none">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

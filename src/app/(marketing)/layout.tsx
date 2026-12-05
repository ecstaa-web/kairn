import { SiteHeader } from "@/features/marketing/site-header";
import { SiteFooter } from "@/features/marketing/site-footer";
import { SmoothScroll } from "@/features/marketing/smooth-scroll";
import { AmbientCursor } from "@/features/marketing/cursor";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <AmbientCursor />
      <SiteHeader />
      <main id="contenu">{children}</main>
      <SiteFooter />
    </>
  );
}

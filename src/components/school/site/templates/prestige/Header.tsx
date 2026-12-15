import { MenuProvider } from "../../SiteMenu";
import { Brand, DesktopNav, HeaderActions, MobileNav } from "../parts";
import type { SiteInfo } from "../types";

/** Navy band with a gold rule; the phone menu opens inside the band. */
export default function Header({ site }: { site: SiteInfo }) {
  return (
    <MenuProvider>
      <section className="t-navy">
        <header className="t-wrap t-hin">
          <Brand school={site.school} />
          <DesktopNav site={site} gap={26} />
          <HeaderActions site={site} gap={10} />
        </header>
        <MobileNav site={site} />
      </section>
    </MenuProvider>
  );
}

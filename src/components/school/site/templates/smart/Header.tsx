import { MenuProvider } from "../../SiteMenu";
import { Brand, DesktopNav, HeaderActions, MobileNav } from "../parts";
import type { SiteInfo } from "../types";

export default function Header({ site }: { site: SiteInfo }) {
  return (
    <MenuProvider>
      <header className="t-header">
        <div className="t-wrap t-hin">
          <Brand school={site.school} />
          <DesktopNav site={site} gap={26} />
          <HeaderActions site={site} gap={8} />
        </div>
        <MobileNav site={site} />
      </header>
    </MenuProvider>
  );
}

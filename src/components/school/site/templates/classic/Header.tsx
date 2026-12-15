import { MenuProvider } from "../../SiteMenu";
import { Brand, DesktopNav, HeaderActions, MobileNav } from "../parts";
import type { SiteInfo } from "../types";

export default function Header({ site }: { site: SiteInfo }) {
  return (
    <MenuProvider>
      <div aria-hidden="true" className="t-topbar" />
      <header className="t-header">
        <div className="t-wrap t-hin">
          <Brand school={site.school} />
          <DesktopNav site={site} gap={28} />
          <HeaderActions site={site} gap={10} />
        </div>
        <MobileNav site={site} />
      </header>
    </MenuProvider>
  );
}

import { Copyright, FooterNav } from "../parts";
import type { SiteInfo } from "../types";

/** Yellow footer. */
export default function Footer({ site }: { site: SiteInfo }) {
  return (
    <footer className="t-foot">
      <div className="t-wrap t-footin">
        <span className="t-name">{site.school.name}</span>
        <FooterNav site={site} />
        <Copyright site={site} />
      </div>
    </footer>
  );
}

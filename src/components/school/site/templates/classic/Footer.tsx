import { Copyright, FooterNav } from "../parts";
import type { SiteInfo } from "../types";

/** Dark footer: name, links, and the copyright with the school's name. */
export default function Footer({ site }: { site: SiteInfo }) {
  return (
    <footer className="t-foot">
      <div className="t-wrap t-footin">
        <span className="t-name">{site.school.name}</span>
        <FooterNav site={site} />
        <Copyright site={site} withName className="t-copy" />
      </div>
    </footer>
  );
}

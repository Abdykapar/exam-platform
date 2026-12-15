import { Copyright, FooterNav } from "../parts";
import type { SiteInfo } from "../types";

export default function Footer({ site }: { site: SiteInfo }) {
  return (
    <footer className="t-foot">
      <div className="t-wrap t-footin">
        <span className="t-name" style={{ fontFamily: "var(--font-t-display), Georgia, serif", fontWeight: 700, fontSize: 19, color: "#F7F3EA" }}>
          {site.school.name}
        </span>
        <FooterNav site={site} />
        <Copyright site={site} />
      </div>
    </footer>
  );
}

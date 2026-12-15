import type { PageHeaderProps } from "../types";

/** A dark box with a faint grid, like the home page's main tile. */
export default function PageHeader({ title, lead }: PageHeaderProps) {
  return (
    <section className="t-wrap t-phead">
      <div className="t-pbox">
        <div aria-hidden="true" className="t-gridbg" />
        <div style={{ position: "relative" }}>
          <h1 className="t-h1">{title}</h1>
          {lead && <p style={{ margin: 0, fontSize: 18, color: "#B9C0D6" }}>{lead}</p>}
        </div>
      </div>
    </section>
  );
}

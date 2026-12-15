import type { PageHeaderProps } from "../types";

/** A smaller tinted blob with one circle. */
export default function PageHeader({ title, lead }: PageHeaderProps) {
  return (
    <section className="t-blob t-phead">
      <div aria-hidden="true" className="t-c1" />
      <div className="t-wrap t-heroin">
        <div>
          <h1 className="t-h1">{title}</h1>
          {lead && <p className="t-lead" style={{ margin: 0 }}>{lead}</p>}
        </div>
      </div>
    </section>
  );
}

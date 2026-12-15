import type { PageHeaderProps } from "../types";

export default function PageHeader({ title, lead }: PageHeaderProps) {
  return (
    <section className="t-phead">
      <div className="t-wrap" style={{ paddingTop: 48, paddingBottom: 44 }}>
        <h1 className="t-h1">{title}</h1>
        {lead && <p className="t-lead" style={{ margin: 0 }}>{lead}</p>}
      </div>
    </section>
  );
}

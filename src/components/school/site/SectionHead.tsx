import Link from "next/link";

/** A section's heading, with an "All … →" link when there is more to see. */
export default function SectionHead({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="t-sechead">
      <h2 className="t-h2">{title}</h2>
      {href && linkLabel && <Link className="t-link" href={href}>{linkLabel}&nbsp;<span aria-hidden="true">→</span></Link>}
    </div>
  );
}

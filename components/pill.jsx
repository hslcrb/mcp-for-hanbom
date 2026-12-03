import Link from "next/link";
export function PillLink({href,children,icons=[]}){return <Link className="pill-button pill-link" href={href}>{icons.map(icon=><img key={icon} className={"brand-icon pill-icon-"+icon} src={"/assets/logos/"+icon+".svg"} alt="" width="20" height="20" aria-hidden="true"/>)}<span>{children}</span></Link>;}

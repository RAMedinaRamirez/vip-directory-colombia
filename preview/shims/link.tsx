import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { aHash, navegar } from "../router";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export default function Link({ href, onClick, children, ...resto }: Props) {
  const interno = href.startsWith("/") || href.startsWith("#");
  if (!interno) return <a href={href} {...resto}>{children}</a>;
  const ruta = href.startsWith("#") ? href : href;
  const visible = href.startsWith("#") ? href : `#${aHash(new URL(href, "https://x.invalid").pathname)}`;
  function clic(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (ruta === "#") return;
    navegar(ruta);
  }
  return <a href={visible === "#" ? "#" : visible} onClick={clic} {...resto}>{children}</a>;
}

"use client";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

/** Ti spinner sou lyen ki fèk klike a, pandan paj la ap chaje. */
function Pending() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span
      aria-hidden="true"
      className="ml-2 inline-block size-3 animate-spin rounded-full border-2 border-current border-t-transparent align-middle"
    />
  ) : null;
}

/** Lyen meni: mete aksan sou paj aktif la (ak sou-paj li yo) + endikatè chajman. */
export default function NavLink({
  href,
  exact = false,
  className = "",
  children,
}: {
  href: string;
  /** Vre pou /dashboard: li aktif sèlman sou paj egzak la, pa sou tout sou-paj yo. */
  exact?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={
        "whitespace-nowrap rounded-md px-3 py-2 " +
        (active ? "bg-white font-medium " : "hover:bg-white ") +
        className
      }
    >
      {children}
      <Pending />
    </Link>
  );
}

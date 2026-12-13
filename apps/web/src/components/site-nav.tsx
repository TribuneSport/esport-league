"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Accueil" },
  { href: "/jeux", label: "Jeux" },
  { href: "/competitions", label: "Compétitions" },
  { href: "/equipes", label: "Équipes" },
  { href: "/organisations", label: "Organisations" },
];

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap items-center gap-1 text-sm">
      {links.map((l) => {
        const active =
          l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              active
                ? "bg-blue-500/20 text-blue-200"
                : "text-gray-300 hover:bg-blue-500/10 hover:text-white"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
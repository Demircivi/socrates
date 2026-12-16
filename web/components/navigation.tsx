"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SCREENS = [
  { path: "/chat", name: "Chat" },
  { path: "/answer", name: "Answer" },
  { path: "/search", name: "Search" },
];

export function Navigation() {
  const current = usePathname();
  return (
    <nav aria-label="Screens">
      {SCREENS.map(({ path, name }) => (
        <Link
          key={path}
          href={path}
          aria-current={path === current ? "page" : undefined}
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}

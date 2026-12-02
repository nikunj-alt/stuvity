"use client";

import { usePathname } from "next/navigation";

/**
 * Subtle top-edge navigation progress streak triggered on route changes.
 */
export function RouteProgress() {
  const pathname = usePathname();
  return (
    <div
      key={pathname}
      aria-hidden="true"
      className="sv-route-streak pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] bg-gradient-to-r from-leaf-deep via-tea to-sprout"
    />
  );
}

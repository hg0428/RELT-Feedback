"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

interface Props {
  active: boolean;
}

export function InterlinearToggle({ active }: Props) {
  const pathname = usePathname();
  const params = useSearchParams();
  const next = new URLSearchParams(params.toString());
  if (active) next.delete("interlinear");
  else next.set("interlinear", "1");
  const qs = next.toString();
  const href = qs ? `${pathname}?${qs}` : pathname;

  return (
    <Link
      href={href}
      className={`text-sm rounded-full border px-3 py-1 transition-colors ${
        active
          ? "border-transparent bg-[var(--foreground)] text-[var(--background)]"
          : "border-black/15 dark:border-white/20 text-[var(--muted)] hover:text-[var(--foreground)]"
      }`}
    >
      {active ? "Interlinear: on" : "Interlinear: off"}
    </Link>
  );
}

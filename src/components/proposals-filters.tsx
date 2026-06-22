"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback } from "react";

interface Props {
  current: { status?: string; kind?: string; book?: string };
  reviewer: boolean;
}

const STATUSES = ["open", "accepted", "rejected", "merged"];
const KINDS = ["edit", "alternate", "context", "note"];

export function ProposalsFilters({ current, reviewer }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const update = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname);
    },
    [params, pathname, router],
  );

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <FilterSelect
        label="Status"
        value={current.status ?? ""}
        options={reviewer ? STATUSES : ["open", "accepted", "rejected", "merged"]}
        onChange={(v) => update("status", v)}
      />
      <FilterSelect
        label="Kind"
        value={current.kind ?? ""}
        options={KINDS}
        onChange={(v) => update("kind", v)}
      />
      <label className="flex items-center gap-1.5">
        <span className="text-[var(--muted)] text-xs">Book</span>
        <input
          value={current.book ?? ""}
          onChange={(e) => update("book", e.target.value)}
          placeholder="abbr"
          className="w-20 rounded border border-black/15 dark:border-white/20 bg-transparent px-2 py-1 text-xs"
        />
      </label>
      {(current.status || current.kind || current.book) ? (
        <button
          type="button"
          onClick={() => router.push(pathname)}
          className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] underline"
        >
          clear
        </button>
      ) : null}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center gap-1.5">
      <span className="text-[var(--muted)] text-xs">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded border border-black/15 dark:border-white/20 bg-transparent px-2 py-1 text-xs"
      >
        <option value="">any</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

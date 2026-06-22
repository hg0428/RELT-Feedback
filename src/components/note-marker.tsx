"use client";

import { useState, useId, useRef, useEffect, useCallback } from "react";
import type { Note } from "@/lib/parse/types";
import { NOTE_TYPE_LABELS, NOTE_TYPE_COLORS, NOTE_TYPE_SYMBOLS } from "@/lib/notes";

interface Props {
  note: Note;
  /** Sequential marker number within the verse, for display. */
  number: number;
}

export function NoteMarker({ note, number }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const color = NOTE_TYPE_COLORS[note.type];
  const symbol = NOTE_TYPE_SYMBOLS[note.type];
  const btnRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLSpanElement>(null);

  const close = useCallback(() => setOpen(false), []);

  // Click-outside to close (important for touch).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  return (
    <span className="relative inline-block">
      <button
        ref={btnRef}
        type="button"
        aria-describedby={id}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="note-marker font-semibold"
        style={{ color }}
        title={`${NOTE_TYPE_LABELS[note.type]} note ${number}`}
      >
        {symbol}
        <sup className="text-[0.6em] -ml-0.5">{number}</sup>
      </button>
      {open && (
        <span
          ref={popoverRef}
          id={id}
          role="tooltip"
          // Position: try centered, but clamp to viewport edges on mobile.
          // Using fixed positioning with left/right clamping via CSS.
          className="fixed z-50 top-auto left-2 right-2 sm:absolute sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-72 sm:max-w-[80vw] mt-2 rounded-lg border border-black/10 dark:border-white/15 bg-[var(--background)] shadow-lg p-3 text-sm leading-relaxed text-[var(--foreground)] normal-case"
          style={
            typeof window !== "undefined" && btnRef.current
              ? {
                  top: btnRef.current.getBoundingClientRect().bottom + 6,
                }
              : undefined
          }
        >
          <span
            className="block text-[0.7rem] font-semibold uppercase tracking-wider mb-1"
            style={{ color }}
          >
            {NOTE_TYPE_LABELS[note.type]}
            {note.covers ? (
              <span className="text-[var(--muted)]"> · {note.covers}</span>
            ) : null}
          </span>
          <span className="block whitespace-normal">{note.body}</span>
        </span>
      )}
    </span>
  );
}

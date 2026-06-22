"use client";

import { useState, useId } from "react";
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

  return (
    <span className="relative inline-block">
      <button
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
          id={id}
          role="tooltip"
          className="absolute z-30 left-1/2 -translate-x-1/2 top-full mt-2 w-72 max-w-[80vw] rounded-lg border border-black/10 dark:border-white/15 bg-[var(--background)] shadow-lg p-3 text-sm leading-relaxed text-[var(--foreground)] normal-case"
        >
          <span
            className="block text-[0.7rem] font-semibold uppercase tracking-wider mb-1"
            style={{ color }}
          >
            {NOTE_TYPE_LABELS[note.type]}
            {note.covers ? <span className="text-[var(--muted)]"> · {note.covers}</span> : null}
          </span>
          <span className="block whitespace-normal">{note.body}</span>
        </span>
      )}
    </span>
  );
}

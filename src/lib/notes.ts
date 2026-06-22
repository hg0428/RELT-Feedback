import type { NoteType } from "@/lib/parse/types";

export const NOTE_TYPE_LABELS: Record<NoteType, string> = {
  lexical: "Lexical",
  variant: "Variant",
  crossref: "Cross-ref",
  cultural: "Cultural",
  idiom: "Idiom",
  literary: "Literary",
  theological: "Theological",
};

export const NOTE_TYPE_COLORS: Record<NoteType, string> = {
  lexical: "var(--note-lexical)",
  variant: "var(--note-variant)",
  crossref: "var(--note-crossref)",
  cultural: "var(--note-cultural)",
  idiom: "var(--note-idiom)",
  literary: "var(--note-literary)",
  theological: "var(--note-theological)",
};

export const NOTE_TYPE_SYMBOLS: Record<NoteType, string> = {
  lexical: "ℓ",
  variant: "v",
  crossref: "✝",
  cultural: "c",
  idiom: "i",
  literary: "l",
  theological: "†",
};

import { parseXml } from "./sax";
import type { Book, Note, NoteType, Token, Verse } from "./types";

const NOTE_TYPES = new Set<NoteType>([
	"lexical",
	"variant",
	"crossref",
	"cultural",
	"idiom",
	"literary",
	"theological",
]);

function parseIndices(attr?: string): number[] | undefined {
	if (!attr) return undefined;
	const out: number[] = [];
	for (const part of attr.split(",")) {
		const n = Number(part.trim());
		if (Number.isInteger(n) && n > 0) out.push(n);
	}
	return out.length ? out : undefined;
}

function parseVerseId(
	id: string,
): { book: string; chapter: number; verse: number } | null {
	const m = id.match(/^(\S+)\s+(\d+):(\d+)$/);
	if (!m) return null;
	return { book: m[1], chapter: Number(m[2]), verse: Number(m[3]) };
}

type Frame =
	| { kind: "divine" }
	| { kind: "w" | "pn"; attrs: Record<string, string> }
	| { kind: "note"; type: NoteType; covers?: string }
	| { kind: "h" };

/**
 * Parse a single RELT book XML string into a Book (verses in document order).
 * Source-word resolution (m/l/g -> actual words) is done separately by the
 * resolver so this function stays pure and testable.
 */
export function parseReltBook(xml: string, fallbackBookName?: string): Book {
	const verses: Verse[] = [];
	let bookName = fallbackBookName ?? "";
	let bookAbbr = "";

	let currentHeading: string | undefined;
	let pendingPara = false;
	let currentVerse: Verse | null = null;

	const stack: Frame[] = [];
	let divineDepth = 0;
	let textBuffer = "";
	let collecting = false;

	const startCollecting = () => {
		collecting = true;
		textBuffer = "";
	};
	const endCollecting = () => {
		collecting = false;
		const t = textBuffer;
		textBuffer = "";
		return t;
	};

	parseXml(xml, (e) => {
		switch (e.type) {
			case "open": {
				const { name, attrs, selfClosing } = e;
				switch (name) {
					case "book":
						bookName = attrs.name ?? bookName;
						bookAbbr = attrs.abbr ?? bookAbbr;
						break;
					case "h":
						stack.push({ kind: "h" });
						startCollecting();
						break;
					case "para":
						if (selfClosing) pendingPara = true;
						break;
					case "br":
						if (currentVerse && selfClosing) {
							currentVerse.tokens.push({
								i: currentVerse.tokens.length,
								kind: "w",
								text: "",
								break: true,
								divine: divineDepth > 0 || undefined,
							});
						}
						break;
					case "v": {
						const parsed = parseVerseId(attrs.id ?? "");
						if (!parsed) break;
						currentVerse = {
							id: attrs.id,
							book: parsed.book,
							chapter: parsed.chapter,
							verse: parsed.verse,
							headingBefore: currentHeading,
							paraBefore: pendingPara || undefined,
							tokens: [],
							notes: [],
						};
						verses.push(currentVerse);
						pendingPara = false;
						break;
					}
					case "divine":
						divineDepth++;
						stack.push({ kind: "divine" });
						break;
					case "w":
					case "pn":
						if (!currentVerse) break;
						stack.push({ kind: name, attrs });
						startCollecting();
						break;
					case "note": {
						const type = attrs.type as NoteType;
						if (!NOTE_TYPES.has(type)) {
							// Tolerate unknown types — record as lexical fallback.
						}
						stack.push({ kind: "note", type, covers: attrs.covers });
						startCollecting();
						break;
					}
					default:
						break;
				}
				break;
			}
			case "text": {
				if (collecting) textBuffer += e.text;
				break;
			}
			case "close": {
				const name = e.name;
				switch (name) {
					case "h": {
						currentHeading = endCollecting().trim();
						const idx = stack.findIndex((f) => f.kind === "h");
						if (idx >= 0) stack.splice(idx, 1);
						break;
					}
					case "w":
					case "pn": {
						const text = endCollecting();
						const fi = stack.findIndex((f) => f.kind === name);
						const frame =
							fi >= 0
								? (stack.splice(fi, 1)[0] as {
										kind: "w" | "pn";
										attrs: Record<string, string>;
									})
								: null;
						if (currentVerse && frame) {
							const attrs = frame.attrs;
							const token: Token = {
								i: currentVerse.tokens.length,
								kind: name,
								text,
								divine: divineDepth > 0 || undefined,
							};
							const m = parseIndices(attrs.m);
							const l = parseIndices(attrs.l);
							const g = parseIndices(attrs.g);
							if (m) token.m = m;
							if (l) token.l = l;
							if (g) token.g = g;
							if (name === "pn") {
								if (attrs.trans) token.trans = attrs.trans;
								if (attrs.hebrew) token.hebrew = attrs.hebrew;
							}
							currentVerse.tokens.push(token);
						}
						break;
					}
					case "note": {
						const body = endCollecting().trim();
						const fi = stack.findIndex((f) => f.kind === "note");
						const frame =
							fi >= 0
								? (stack.splice(fi, 1)[0] as {
										kind: "note";
										type: NoteType;
										covers?: string;
									})
								: null;
						if (currentVerse && frame) {
							const note: Note = {
								i: currentVerse.notes.length,
								type: frame.type,
								body,
								covers: frame.covers,
								anchorToken: currentVerse.tokens.length - 1,
							};
							currentVerse.notes.push(note);
						}
						break;
					}
					case "divine": {
						divineDepth = Math.max(0, divineDepth - 1);
						const di = stack.findIndex((f) => f.kind === "divine");
						if (di >= 0) stack.splice(di, 1);
						break;
					}
					case "v":
						currentVerse = null;
						break;
					case "book":
						break;
					default:
						break;
				}
				break;
			}
		}
	});

	const chapters = verses.reduce((max, v) => Math.max(max, v.chapter), 0);
	return { name: bookName, abbr: bookAbbr, chapters, verses };
}

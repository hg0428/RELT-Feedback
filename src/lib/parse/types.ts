// Shared types for the build-time RELT/source parser.
// Output shape consumed by the app at runtime.

export type NoteType =
	| "lexical"
	| "variant"
	| "crossref"
	| "cultural"
	| "idiom"
	| "literary"
	| "theological";

export type TokenKind = "w" | "pn";

export interface Token {
	/** Token index within the verse (0-based, in document order). */
	i: number;
	kind: TokenKind;
	/** Display text (the RELT rendering). */
	text: string;
	/** WLC Hebrew word indices (1-based, from `m` attr). */
	m?: number[];
	/** LXX Greek word indices (1-based, from `l` attr). */
	l?: number[];
	/** Greek NT word indices (1-based, from `g` attr). */
	g?: number[];
	/** Proper name only: Greek transliteration (`trans` attr). */
	trans?: string;
	/** Proper name only: Hebrew form (`hebrew` attr). */
	hebrew?: string;
	/** Token wrapped in <divine> (red-letter / words of God). */
	divine?: boolean;
	/** Line break marker (<br />). When true, text is empty and the token
	 *  is a render-time break. */
	break?: boolean;
	/** Resolved source words for m/l/g (filled by resolver). */
	src?: {
		m?: string[];
		l?: string[];
		g?: string[];
	};
}

export interface Note {
	/** Note index within the verse (0-based, in document order). */
	i: number;
	type: NoteType;
	body: string;
	/** Optional scope, e.g. "g=13" (raw attribute value). */
	covers?: string;
	/** Index of the token this note immediately follows (-1 if before any token). */
	anchorToken: number;
}

export interface Verse {
	id: string; // "Gen 1:1"
	book: string; // "Genesis"
	chapter: number;
	verse: number;
	/** Nearest preceding section heading, if any. */
	headingBefore?: string;
	/** True if a <para /> immediately precedes this verse. */
	paraBefore?: boolean;
	tokens: Token[];
	notes: Note[];
}

export interface Book {
	name: string;
	abbr: string;
	chapters: number;
	verses: Verse[];
}

export interface BookIndexEntry {
	name: string;
	abbr: string;
	chapters: number;
	verseCount: number;
}

export interface IndexFile {
	books: BookIndexEntry[];
}

/** A parsed source file: reference -> whitespace-split tokens. */
export type SourceMap = Record<string, string[]>;

export type SourceField = "m" | "l" | "g";

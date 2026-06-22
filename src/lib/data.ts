import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Book, IndexFile } from "@/lib/parse/types";

const JSON_DIR = path.join(process.cwd(), "src", "data", "json");
const BOOKS_DIR = path.join(JSON_DIR, "books");

/** Slugify a book name the same way build-data.ts does. */
export function slugifyBook(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

/** Load the book index (list of books with chapter/verse counts). */
export async function loadIndex(): Promise<IndexFile> {
	const raw = await fs.readFile(path.join(JSON_DIR, "index.json"), "utf8");
	return JSON.parse(raw) as IndexFile;
}

/** Find an index entry by case-insensitive name or abbreviation. */
export async function findBookEntry(query: string) {
	const idx = await loadIndex();
	const q = query.toLowerCase();
	return (
		idx.books.find((b) => b.name.toLowerCase() === q) ??
		idx.books.find((b) => b.abbr.toLowerCase() === q) ??
		idx.books.find((b) => slugifyBook(b.name) === q)
	);
}

/** Load a full book by slug, name, or abbreviation. */
export async function loadBook(query: string): Promise<Book | null> {
	const entry = await findBookEntry(query);
	if (!entry) return null;
	const slug = slugifyBook(entry.name);
	const raw = await fs.readFile(path.join(BOOKS_DIR, `${slug}.json`), "utf8");
	return JSON.parse(raw) as Book;
}

/** Group a book's verses by chapter. */
export function groupByChapter(book: Book): Record<number, typeof book.verses> {
	const out: Record<number, typeof book.verses> = {};
	for (const v of book.verses) {
		(out[v.chapter] ??= []).push(v);
	}
	return out;
}

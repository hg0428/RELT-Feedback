import { promises as fs } from "node:fs";
import path from "node:path";
import fg from "fast-glob";
import { parseReltBook } from "../src/lib/parse/relt-xml";
import { parseSourceFile } from "../src/lib/parse/sources";
import { resolveSources } from "../src/lib/parse/resolve";
import type { Book, IndexFile, SourceMap } from "../src/lib/parse/types";

const ROOT = path.resolve(process.cwd());
const DATA_DIR = path.join(ROOT, "data");
const RELT_DIR = path.join(DATA_DIR, "relt");
const SOURCES_DIR = path.join(DATA_DIR, "sources");
const OUT_DIR = path.join(ROOT, "src", "data", "json");

const SOURCE_FILES = {
  m: "wlc_WLC_he.txt",
  l: "lxx_LXX_grc.txt",
  g: "gnt_OpenGNT_grc.txt",
} as const;

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function readText(p: string): Promise<string> {
  return fs.readFile(p, "utf8");
}

async function loadSourceMaps(): Promise<{
  m?: SourceMap;
  l?: SourceMap;
  g?: SourceMap;
}> {
  const out: { m?: SourceMap; l?: SourceMap; g?: SourceMap } = {};
  for (const field of ["m", "l", "g"] as const) {
    const file = SOURCE_FILES[field];
    const p = path.join(SOURCES_DIR, file);
    try {
      const content = await readText(p);
      out[field] = parseSourceFile(content);
      const refCount = Object.keys(out[field]!).length;
      console.log(`  sources: ${file} -> ${refCount} verses`);
    } catch (err) {
      console.warn(`  sources: ${file} not found, skipping (${(err as Error).message})`);
    }
  }
  return out;
}

async function ensureOutDir(): Promise<void> {
  await fs.mkdir(path.join(OUT_DIR, "books"), { recursive: true });
}

async function build(): Promise<void> {
  console.log("build-data: parsing RELT XML from", RELT_DIR);
  const xmlFiles = await fg("*.xml", { cwd: RELT_DIR, absolute: true });
  xmlFiles.sort();

  if (xmlFiles.length === 0) {
    throw new Error(`No RELT XML files found in ${RELT_DIR}`);
  }

  console.log("build-data: loading source maps from", SOURCES_DIR);
  const sourceMaps = await loadSourceMaps();

  await ensureOutDir();

  const index: IndexFile = { books: [] };

  for (const xmlFile of xmlFiles) {
    const xml = await readText(xmlFile);
    const stem = path.basename(xmlFile, ".xml");
    const book = parseReltBook(xml, stem);
    resolveSources(book, sourceMaps.m, sourceMaps.l, sourceMaps.g);

    const slug = slugify(book.name || stem);
    const outPath = path.join(OUT_DIR, "books", `${slug}.json`);
    await fs.writeFile(outPath, JSON.stringify(book), "utf8");

    index.books.push({
      name: book.name,
      abbr: book.abbr,
      chapters: book.chapters,
      verseCount: book.verses.length,
    });

    console.log(
      `  book: ${book.name} (${book.abbr}) — ${book.verses.length} verses, ${book.chapters} chapters -> ${slug}.json`,
    );
  }

  // Stable order by book name.
  index.books.sort((a, b) => a.name.localeCompare(b.name));
  await fs.writeFile(path.join(OUT_DIR, "index.json"), JSON.stringify(index), "utf8");

  console.log(
    `build-data: done — ${index.books.length} books, ${index.books.reduce(
      (s, b) => s + b.verseCount,
      0,
    )} verses -> ${OUT_DIR}`,
  );
}

build().catch((err) => {
  console.error("build-data failed:", err);
  process.exit(1);
});

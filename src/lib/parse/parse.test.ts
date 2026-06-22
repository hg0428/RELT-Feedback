import { describe, it, expect } from "vitest";
import { parseReltBook } from "./relt-xml";
import { resolveVerseSources } from "./resolve";
import { parseSourceFile } from "./sources";
import type { Verse } from "./types";

describe("parseReltBook", () => {
	it("parses book metadata", () => {
		const xml = `<?xml version="1.0" encoding="UTF-8"?>
<book name="Genesis" abbr="Gen">
<h>The Creation</h>
<v id="Gen 1:1"><w m="1" l="1,2">In the beginning</w></v>
</book>`;
		const book = parseReltBook(xml);
		expect(book.name).toBe("Genesis");
		expect(book.abbr).toBe("Gen");
		expect(book.chapters).toBe(1);
		expect(book.verses).toHaveLength(1);
	});

	it("parses a verse with w tokens and m/l/g indices", () => {
		const xml = `<book name="Genesis" abbr="Gen">
<v id="Gen 1:1"><w m="1" l="1,2">In the beginning</w><pn trans="Elohim" m="3" l="4,5">God</pn></v>
</book>`;
		const book = parseReltBook(xml);
		const v = book.verses[0];
		expect(v.id).toBe("Gen 1:1");
		expect(v.chapter).toBe(1);
		expect(v.verse).toBe(1);
		expect(v.tokens).toHaveLength(2);
		expect(v.tokens[0]).toMatchObject({
			kind: "w",
			text: "In the beginning",
			m: [1],
			l: [1, 2],
		});
		expect(v.tokens[1]).toMatchObject({
			kind: "pn",
			text: "God",
			trans: "Elohim",
			m: [3],
			l: [4, 5],
		});
	});

	it("attaches a heading to the following verse only", () => {
		const xml = `<book name="Matthew" abbr="Matt">
<h>The Family Line</h>
<v id="Matt 1:1"><w g="1">The record</w></v>
<v id="Matt 1:2"><w g="2">Abraham</w></v>
</book>`;
		const book = parseReltBook(xml);
		expect(book.verses[0].headingBefore).toBe("The Family Line");
		expect(book.verses[1].headingBefore).toBe("The Family Line");
	});

	it("parses inline notes with type and anchor token", () => {
		const xml = `<book name="Matthew" abbr="Matt">
<v id="Matt 1:1"><w g="1,2">The record</w><note type="lexical">Greek: biblos</note><pn trans="Iēsous" g="3">Jesus</pn></v>
</book>`;
		const book = parseReltBook(xml);
		const v = book.verses[0];
		expect(v.notes).toHaveLength(1);
		expect(v.notes[0]).toMatchObject({
			type: "lexical",
			body: "Greek: biblos",
			anchorToken: 0,
		});
	});

	it("parses a note with covers attribute", () => {
		const xml = `<book name="Ephesians" abbr="Eph">
<v id="Eph 1:1"><pn trans="Ephesos" g="13">Ephesus</pn><note type="variant" covers="g=13">Some mss omit</note></v>
</book>`;
		const book = parseReltBook(xml);
		const note = book.verses[0].notes[0];
		expect(note.type).toBe("variant");
		expect(note.covers).toBe("g=13");
		expect(note.anchorToken).toBe(0);
	});

	it("marks tokens inside <divine> as divine", () => {
		const xml = `<book name="Genesis" abbr="Gen">
<v id="Gen 1:3"><w m="1" l="1">Then</w> “<divine><w m="3,4" l="5,6">Let there be light</w></divine>,” <w m="5,6" l="7,8,9">and there was light</w>.</v>
</book>`;
		const book = parseReltBook(xml);
		const tokens = book.verses[0].tokens;
		expect(tokens[0].divine).toBeFalsy();
		expect(tokens[1].divine).toBe(true);
		expect(tokens[2].divine).toBeFalsy();
	});

	it("handles <para /> before a verse", () => {
		const xml = `<book name="Genesis" abbr="Gen">
<v id="Gen 1:5"><w>day</w></v>
<para />
<v id="Gen 1:6"><w>vault</w></v>
</book>`;
		const book = parseReltBook(xml);
		expect(book.verses[0].paraBefore).toBeFalsy();
		expect(book.verses[1].paraBefore).toBe(true);
	});

	it("handles <br /> as a break token", () => {
		const xml = `<book name="Genesis" abbr="Gen">
<v id="Gen 1:27"><w>image</w>;<br /><w>created</w></v>
</book>`;
		const book = parseReltBook(xml);
		const tokens = book.verses[0].tokens;
		expect(tokens).toHaveLength(3);
		expect(tokens[1].break).toBe(true);
		expect(tokens[1].text).toBe("");
	});

	it("decodes XML entities in text and attributes", () => {
		const xml = `<book name="Genesis" abbr="Gen">
<v id="Gen 1:1"><w m="1">Q &amp; A &lt;test&gt;</w></v>
</book>`;
		const book = parseReltBook(xml);
		expect(book.verses[0].tokens[0].text).toBe("Q & A <test>");
	});

	it("computes chapter count from verses", () => {
		const xml = `<book name="Galatians" abbr="Gal">
<v id="Gal 1:1"><w>a</w></v>
<v id="Gal 5:1"><w>b</w></v>
</book>`;
		const book = parseReltBook(xml);
		expect(book.chapters).toBe(5);
	});
});

describe("parseSourceFile", () => {
	it("parses tab-separated reference and tokens", () => {
		const content = `# comment
Gen 1:1\tבְּרֵאשִׁ֖ית בָּרָ֣א אֱלֹהִ֑ים
Gen 1:2\tוְהָאָ֥רֶץ`;
		const map = parseSourceFile(content);
		expect(map["Gen 1:1"]).toEqual(["בְּרֵאשִׁ֖ית", "בָּרָ֣א", "אֱלֹהִ֑ים"]);
		expect(map["Gen 1:2"]).toEqual(["וְהָאָ֥רֶץ"]);
	});

	it("skips blank lines and comments", () => {
		const content = `# header

Gen 1:1\tone two
`;
		const map = parseSourceFile(content);
		expect(Object.keys(map)).toEqual(["Gen 1:1"]);
	});
});

describe("resolveSources", () => {
	it("resolves m/l/g indices to source words", () => {
		const xml = `<book name="Genesis" abbr="Gen">
<v id="Gen 1:1"><w m="1" l="1,2">In the beginning</w><pn trans="Elohim" m="3" l="4,5">God</pn></v>
</book>`;
		const book = parseReltBook(xml);
		const wlc = parseSourceFile(
			"Gen 1:1\tבְּרֵאשִׁ֖ית בָּרָ֣א אֱלֹהִ֑ים אֵ֥ת הַשָּׁמַ֖יִם וְאֵ֥ת הָאָֽרֶץ׃",
		);
		const lxx = parseSourceFile(
			"Gen 1:1\tἐν ἀρχῇ ἐποίησεν ὁ θεὸς τὸν οὐρανὸν καὶ τὴν γῆν",
		);
		for (const v of book.verses) resolveVerseSources(v, wlc, lxx);

		const t0 = book.verses[0].tokens[0];
		expect(t0.src?.m).toEqual(["בְּרֵאשִׁ֖ית"]);
		expect(t0.src?.l).toEqual(["ἐν", "ἀρχῇ"]);

		const t1 = book.verses[0].tokens[1];
		expect(t1.src?.m).toEqual(["אֱלֹהִ֑ים"]);
		expect(t1.src?.l).toEqual(["ὁ", "θεὸς"]);
	});

	it("skips missing source maps without error", () => {
		const xml = `<book name="Genesis" abbr="Gen">
<v id="Gen 1:1"><w m="1">word</w></v>
</book>`;
		const book = parseReltBook(xml);
		for (const v of book.verses) resolveVerseSources(v);
		expect(book.verses[0].tokens[0].src).toBeUndefined();
	});

	it("skips out-of-range indices", () => {
		const xml = `<book name="Genesis" abbr="Gen">
<v id="Gen 1:1"><w m="1,99">word</w></v>
</book>`;
		const book = parseReltBook(xml);
		const wlc = parseSourceFile("Gen 1:1\tone two");
		for (const v of book.verses) resolveVerseSources(v, wlc);
		expect(book.verses[0].tokens[0].src?.m).toEqual(["one"]);
	});
});

describe("real RELT data", () => {
	it("parses all 5 books without error", async () => {
		const { promises: fs } = await import("node:fs");
		const path = await import("node:path");
		const fg = (await import("fast-glob")).default;
		const RELT_DIR = path.join(process.cwd(), "data", "relt");
		const files = await fg("*.xml", { cwd: RELT_DIR, absolute: true });
		expect(files.length).toBe(5);
		for (const f of files) {
			const xml = await fs.readFile(f, "utf8");
			const book = parseReltBook(xml);
			expect(book.verses.length).toBeGreaterThan(0);
			// Every verse has a valid id and at least one token or note.
			for (const v of book.verses) {
				expect(v.id).toMatch(/^\S+\s+\d+:\d+$/);
				expect(v.tokens.length + v.notes.length).toBeGreaterThan(0);
			}
		}
	});

	it("Genesis 1:1 resolves to expected Hebrew and Greek", async () => {
		const { promises: fs } = await import("node:fs");
		const path = await import("node:path");
		const xml = await fs.readFile(
			path.join(process.cwd(), "data", "relt", "Genesis.xml"),
			"utf8",
		);
		const book = parseReltBook(xml);
		const v: Verse | undefined = book.verses.find((x) => x.id === "Gen 1:1");
		expect(v).toBeDefined();
		expect(v!.tokens).toHaveLength(6);
		expect(v!.tokens[0].text).toBe("In the beginning");
		expect(v!.tokens[0].m).toEqual([1]);
		expect(v!.tokens[0].l).toEqual([1, 2]);
		expect(v!.headingBefore).toBe("The Creation");
		// First note is the crossref about John 1:1.
		expect(v!.notes[0].type).toBe("crossref");
		expect(v!.notes[0].body).toContain("John 1:1");
	});

	it("Matthew 1:1 has proper-name tokens with transliteration", async () => {
		const { promises: fs } = await import("node:fs");
		const path = await import("node:path");
		const xml = await fs.readFile(
			path.join(process.cwd(), "data", "relt", "Matthew.xml"),
			"utf8",
		);
		const book = parseReltBook(xml);
		const v = book.verses.find((x) => x.id === "Matt 1:1");
		expect(v).toBeDefined();
		const jesus = v!.tokens.find((t) => t.text === "of Jesus");
		expect(jesus?.kind).toBe("pn");
		expect(jesus?.trans).toBe("Iēsous");
		expect(jesus?.hebrew).toBe("Yeshua");
	});
});

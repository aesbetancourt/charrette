import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  addSvgNamespace,
  bookHref,
  buildEpub,
  diagramFile,
  escapeXml,
  GLOSSARY_CHAPTER,
  toPage,
  type Book,
} from "@/lib/epub/book";

const chapters = new Set(["caching", GLOSSARY_CHAPTER]);
const diagram =
  '<svg viewBox="0 0 300 200" role="img"><line marker-end="url(#arrow)"></line></svg>';

describe("bookHref", () => {
  it("sends a lesson link to its chapter, with the anchor", () => {
    expect(bookHref("/learn/caching", chapters)).toBe("caching.xhtml");
    expect(bookHref("/learn/caching#eviction", chapters)).toBe("caching.xhtml#eviction");
  });

  it("sends a glossary link to the glossary chapter", () => {
    expect(bookHref("/glossary#cursor", chapters)).toBe("glossary.xhtml#cursor");
  });

  it("keeps external links and anchors on the same page", () => {
    expect(bookHref("https://example.com/a", chapters)).toBe("https://example.com/a");
    expect(bookHref("#top", chapters)).toBe("#top");
  });

  it("has no address for a page that is not in the book", () => {
    expect(bookHref("/kata/lunch-rush", chapters)).toBeUndefined();
    expect(bookHref("/learn/unknown", chapters)).toBeUndefined();
    expect(bookHref("/learn/examples/lunch-rush", chapters)).toBeUndefined();
  });
});

describe("addSvgNamespace", () => {
  it("adds the namespace only where it is missing", () => {
    const markup = '<svg viewBox="0 0 1 1"></svg><svg xmlns="http://www.w3.org/2000/svg"></svg>';
    expect(addSvgNamespace(markup)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg><svg xmlns="http://www.w3.org/2000/svg"></svg>',
    );
  });
});

describe("diagramFile", () => {
  it("makes a standalone SVG with a size, its styles, and a background", () => {
    const file = diagramFile(diagram, ".a{fill:red}");
    expect(file).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<svg /);
    expect(file).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(file).toContain('width="300" height="200">');
    expect(file).toContain("<style>.a{fill:red}</style><rect ");
    expect(file).toContain('<line marker-end="url(#arrow)"></line></svg>');
  });
});

describe("toPage", () => {
  it("moves each diagram to an image file and keeps small icons inline", () => {
    const icon = '<svg class="icon"><path d="M0 0"></path></svg>';
    const page = toPage(
      { id: "caching", title: "Caching", markup: `<figure>${diagram}${icon}</figure>${diagram}` },
      "",
    );
    expect(page.images.map((image) => image.path)).toEqual([
      "images/caching-1.svg",
      "images/caching-2.svg",
    ]);
    expect(page.markup).toBe(
      '<figure><img src="images/caching-1.svg" alt="Architecture diagram"/><svg xmlns="http://www.w3.org/2000/svg" class="icon"><path d="M0 0"></path></svg></figure><img src="images/caching-2.svg" alt="Architecture diagram"/>',
    );
  });
});

describe("escapeXml", () => {
  it("escapes the XML special characters", () => {
    expect(escapeXml('Q&A <"draft">')).toBe("Q&amp;A &lt;&quot;draft&quot;&gt;");
  });
});

describe("buildEpub", () => {
  const book: Book = {
    title: "Charrette",
    css: "body{}",
    diagramCss: "",
    fonts: [{ path: "fonts/Literata-Regular.ttf", data: new Uint8Array([1, 2, 3]) }],
    cover: new Uint8Array([4, 5, 6]),
    modified: new Date("2026-12-19T10:20:30.456Z"),
    sections: [
      {
        title: "Data",
        chapters: [{ id: "caching", title: "Caching & more", markup: `<p>Text</p>${diagram}` }],
      },
    ],
  };
  const bytes = buildEpub(book);
  const files = unzipSync(bytes);

  it("starts with the mimetype file, with no compression", () => {
    // A zip entry starts with a 30-byte header, then the file name, then the data.
    const header = 30;
    const name = "mimetype";
    expect(strFromU8(bytes.slice(header, header + name.length))).toBe(name);
    expect(strFromU8(files.mimetype)).toBe("application/epub+zip");
    const compressionMethod = bytes[8];
    expect(compressionMethod).toBe(0);
  });

  it("lists each page and image in the package, in reading order", () => {
    const opf = strFromU8(files["OEBPS/content.opf"]);
    expect(opf).toContain('<item id="caching" href="caching.xhtml"');
    expect(opf).toContain('href="images/caching-1.svg" media-type="image/svg+xml"');
    expect(opf).toContain(
      '<itemref idref="cover"/>\n<itemref idref="nav"/>\n<itemref idref="caching"/>',
    );
    expect(opf).toContain('<meta property="dcterms:modified">2026-12-19T10:20:30Z</meta>');
  });

  it("adds the cover image and a cover page", () => {
    expect(files["OEBPS/cover.jpg"]).toEqual(new Uint8Array([4, 5, 6]));
    expect(strFromU8(files["OEBPS/content.opf"])).toContain(
      '<item id="cover-image" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>',
    );
    expect(strFromU8(files["OEBPS/cover.xhtml"])).toContain(
      '<img src="cover.jpg" alt="Charrette"/>',
    );
  });

  it("adds the fonts, and asks Apple Books to use them", () => {
    expect(files["OEBPS/fonts/Literata-Regular.ttf"]).toEqual(new Uint8Array([1, 2, 3]));
    expect(strFromU8(files["OEBPS/content.opf"])).toContain(
      '<item id="font-1" href="fonts/Literata-Regular.ttf" media-type="font/ttf"/>',
    );
    expect(strFromU8(files["META-INF/com.apple.ibooks.display-options.xml"])).toContain(
      '<option name="specified-fonts">true</option>',
    );
  });

  it("writes the chapter, its image, the contents, the styles, and the fonts", () => {
    expect(Object.keys(files).sort()).toEqual([
      "META-INF/com.apple.ibooks.display-options.xml",
      "META-INF/container.xml",
      "OEBPS/caching.xhtml",
      "OEBPS/content.opf",
      "OEBPS/cover.jpg",
      "OEBPS/cover.xhtml",
      "OEBPS/fonts/Literata-Regular.ttf",
      "OEBPS/images/caching-1.svg",
      "OEBPS/nav.xhtml",
      "OEBPS/style.css",
      "mimetype",
    ]);
    expect(strFromU8(files["OEBPS/caching.xhtml"])).toContain("<title>Caching &amp; more</title>");
    expect(strFromU8(files["OEBPS/nav.xhtml"])).toContain(
      '<li><a href="caching.xhtml">Caching &amp; more</a></li>',
    );
  });
});
